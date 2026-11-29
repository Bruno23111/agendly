package service

import (
	"context"
	"fmt"
	"time"

	"agendapro/internal/config"
	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/google/uuid"
)

type Slot struct {
	StartTime string `json:"startTime"` // ISO 8601 UTC string
	EndTime   string `json:"endTime"`   // ISO 8601 UTC string
	LocalTime string `json:"localTime"` // "08:00"
}

type AvailabilityResult struct {
	Date     string `json:"date"`
	Timezone string `json:"timezone"`
	Slots    []Slot `json:"slots"`
}

type AvailabilityService struct {
	userRepo         repository.UserRepository
	serviceRepo      repository.ServiceRepository
	workingHoursRepo repository.WorkingHoursRepository
	appointmentRepo  repository.AppointmentRepository
	cfg              *config.Config
	nowFunc          func() time.Time
}

func NewAvailabilityService(
	userRepo repository.UserRepository,
	serviceRepo repository.ServiceRepository,
	workingHoursRepo repository.WorkingHoursRepository,
	appointmentRepo repository.AppointmentRepository,
	cfg *config.Config,
) *AvailabilityService {
	return &AvailabilityService{
		userRepo:         userRepo,
		serviceRepo:      serviceRepo,
		workingHoursRepo: workingHoursRepo,
		appointmentRepo:  appointmentRepo,
		cfg:              cfg,
		nowFunc:          time.Now,
	}
}

func (s *AvailabilityService) SetNowFunc(fn func() time.Time) {
	s.nowFunc = fn
}

func (s *AvailabilityService) GetAvailability(ctx context.Context, professionalID, serviceID uuid.UUID, targetDateStr string) (*AvailabilityResult, error) {
	loc := s.cfg.Location

	targetDate, err := time.ParseInLocation("2006-01-02", targetDateStr, loc)
	if err != nil {
		return nil, domain.ErrInvalidDate
	}

	targetDate = time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), 0, 0, 0, 0, loc)

	svc, err := s.serviceRepo.GetByID(ctx, serviceID)
	if err != nil {
		return nil, err
	}

	dayOfWeek := domain.DayOfWeek(targetDate.Weekday())
	wh, err := s.workingHoursRepo.GetByUserAndDay(ctx, professionalID, dayOfWeek)
	if err != nil {
		return nil, err
	}

	res := &AvailabilityResult{
		Date:     targetDateStr,
		Timezone: s.cfg.BusinessTimezone,
		Slots:    []Slot{},
	}

	if wh == nil || !wh.IsActive {
		return res, nil
	}

	// Parse shift boundaries in business timezone
	shiftStart, err := parseTimeOfDay(targetDate, wh.StartTime, loc)
	if err != nil {
		return nil, fmt.Errorf("invalid shift start time: %w", err)
	}
	shiftEnd, err := parseTimeOfDay(targetDate, wh.EndTime, loc)
	if err != nil {
		return nil, fmt.Errorf("invalid shift end time: %w", err)
	}

	var lunchStart, lunchEnd *time.Time
	if wh.LunchStart != nil && wh.LunchEnd != nil && *wh.LunchStart != "" && *wh.LunchEnd != "" {
		ls, err1 := parseTimeOfDay(targetDate, *wh.LunchStart, loc)
		le, err2 := parseTimeOfDay(targetDate, *wh.LunchEnd, loc)
		if err1 == nil && err2 == nil {
			lunchStart = &ls
			lunchEnd = &le
		}
	}

	// Fetch existing appointments for the day
	dayStartUTC := targetDate.UTC()
	dayEndUTC := targetDate.Add(24 * time.Hour).UTC()
	existingAppointments, err := s.appointmentRepo.GetByProfessionalAndDateRange(ctx, professionalID, dayStartUTC, dayEndUTC)
	if err != nil {
		return nil, fmt.Errorf("failed to get existing appointments: %w", err)
	}

	nowInBizTz := s.nowFunc().In(loc)
	isToday := targetDate.Year() == nowInBizTz.Year() &&
		targetDate.Month() == nowInBizTz.Month() &&
		targetDate.Day() == nowInBizTz.Day()
	minNoticeTime := nowInBizTz.Add(30 * time.Minute)

	slotDuration := time.Duration(svc.DurationMinutes) * time.Minute
	stepInterval := time.Duration(svc.DurationMinutes+svc.BufferMinutes) * time.Minute

	current := shiftStart
	for !current.Add(slotDuration).After(shiftEnd) {
		slotStartTime := current
		slotEndTime := current.Add(slotDuration)

		// Condition A: Lunch break collision
		if lunchStart != nil && lunchEnd != nil {
			// Overlap if slotStartTime < *lunchEnd && slotEndTime > *lunchStart
			if slotStartTime.Before(*lunchEnd) && slotEndTime.After(*lunchStart) {
				current = current.Add(stepInterval)
				continue
			}
		}

		// Condition B: Existing booking overlap
		hasCollision := false
		for _, appt := range existingAppointments {
			if appt.Status == domain.StatusCanceled {
				continue
			}
			apptBuffer := 0
			if appt.Service != nil {
				apptBuffer = appt.Service.BufferMinutes
			}
			// Appt occupation window in local time
			apptOccupiedEnd := appt.EndTime.In(loc).Add(time.Duration(apptBuffer) * time.Minute)
			apptOccupiedStart := appt.StartTime.In(loc)

			// Slot occupation window
			if slotStartTime.Before(apptOccupiedEnd) && slotEndTime.After(apptOccupiedStart) {
				hasCollision = true
				break
			}
		}
		if hasCollision {
			current = current.Add(stepInterval)
			continue
		}

		// Condition C: Minimum notice 30 min
		if isToday && slotStartTime.Before(minNoticeTime) {
			current = current.Add(stepInterval)
			continue
		}

		res.Slots = append(res.Slots, Slot{
			StartTime: slotStartTime.UTC().Format(time.RFC3339),
			EndTime:   slotEndTime.UTC().Format(time.RFC3339),
			LocalTime: slotStartTime.Format("15:04"),
		})

		current = current.Add(stepInterval)
	}

	return res, nil
}

func parseTimeOfDay(baseDate time.Time, timeStr string, loc *time.Location) (time.Time, error) {
	t, err := time.Parse("15:04", timeStr)
	if err != nil {
		return time.Time{}, err
	}
	return time.Date(baseDate.Year(), baseDate.Month(), baseDate.Day(), t.Hour(), t.Minute(), 0, 0, loc), nil
}
