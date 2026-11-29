package service

import (
	"context"
	"math"
	"time"

	"agendapro/internal/config"
	"agendapro/internal/domain"
	"agendapro/internal/repository"
)

type DashboardService struct {
	appointmentRepo repository.AppointmentRepository
	cfg             *config.Config
}

func NewDashboardService(appointmentRepo repository.AppointmentRepository, cfg *config.Config) *DashboardService {
	return &DashboardService{
		appointmentRepo: appointmentRepo,
		cfg:             cfg,
	}
}

// CalculateMetrics computes the KPIs in-memory from a slice of appointments (used for unit testing UT-08)
func CalculateMetrics(appointments []*domain.Appointment) *repository.DashboardMetrics {
	var realized, expected int
	var completed, confirmed, pending, canceled int

	for _, a := range appointments {
		switch a.Status {
		case domain.StatusCompleted:
			completed++
			realized += a.TotalPriceCents
			expected += a.TotalPriceCents
		case domain.StatusConfirmed:
			confirmed++
			expected += a.TotalPriceCents
		case domain.StatusPending:
			pending++
			expected += a.TotalPriceCents
		case domain.StatusCanceled:
			canceled++
		}
	}

	total := completed + confirmed + pending + canceled
	var cancelRate float64
	if total > 0 {
		cancelRate = (float64(canceled) / float64(total)) * 100.0
		// Round to 2 decimal places
		cancelRate = math.Round(cancelRate*100) / 100
	}

	return &repository.DashboardMetrics{
		RealizedRevenueCents: realized,
		ExpectedRevenueCents: expected,
		CancellationRate:     cancelRate,
		TotalAppointments:    total,
		CompletedCount:       completed,
		ConfirmedCount:       confirmed,
		PendingCount:         pending,
		CanceledCount:        canceled,
		AppointmentsByDay:    []repository.AppointmentsByDay{},
	}
}

func (s *DashboardService) GetSummary(ctx context.Context, startDateStr, endDateStr string) (*repository.DashboardMetrics, error) {
	loc := s.cfg.Location

	var startUTC, endUTC time.Time
	if startDateStr != "" {
		st, err := time.ParseInLocation("2006-01-02", startDateStr, loc)
		if err != nil {
			return nil, domain.ErrInvalidDate
		}
		startUTC = time.Date(st.Year(), st.Month(), st.Day(), 0, 0, 0, 0, loc).UTC()
	} else {
		// Default to start of current month
		now := time.Now().In(loc)
		startUTC = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, loc).UTC()
	}

	if endDateStr != "" {
		et, err := time.ParseInLocation("2006-01-02", endDateStr, loc)
		if err != nil {
			return nil, domain.ErrInvalidDate
		}
		endUTC = time.Date(et.Year(), et.Month(), et.Day(), 23, 59, 59, 999999999, loc).UTC()
	} else {
		// Default to end of current month
		now := time.Now().In(loc)
		firstOfNextMonth := time.Date(now.Year(), now.Month()+1, 1, 0, 0, 0, 0, loc)
		endUTC = firstOfNextMonth.Add(-time.Nanosecond).UTC()
	}

	return s.appointmentRepo.GetDashboardMetrics(ctx, startUTC, endUTC)
}
