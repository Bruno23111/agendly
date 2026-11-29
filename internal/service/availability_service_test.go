package service_test

import (
	"context"
	"testing"
	"time"

	"agendapro/internal/config"
	"agendapro/internal/domain"
	"agendapro/internal/repository"
	"agendapro/internal/service"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Mock WorkingHoursRepo
type mockWorkingHoursRepo struct {
	wh *domain.WorkingHours
}

func (m *mockWorkingHoursRepo) GetByUserAndDay(ctx context.Context, userID uuid.UUID, dayOfWeek domain.DayOfWeek) (*domain.WorkingHours, error) {
	return m.wh, nil
}
func (m *mockWorkingHoursRepo) ListByUser(ctx context.Context, userID uuid.UUID) ([]*domain.WorkingHours, error) {
	return []*domain.WorkingHours{m.wh}, nil
}
func (m *mockWorkingHoursRepo) Upsert(ctx context.Context, wh *domain.WorkingHours) error {
	m.wh = wh
	return nil
}

// Mock ServiceRepo
type mockServiceRepo struct {
	svc *domain.Service
}

func (m *mockServiceRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Service, error) {
	return m.svc, nil
}
func (m *mockServiceRepo) List(ctx context.Context, onlyPublic, onlyActive bool) ([]*domain.Service, error) {
	return []*domain.Service{m.svc}, nil
}
func (m *mockServiceRepo) Create(ctx context.Context, s *domain.Service) error { return nil }
func (m *mockServiceRepo) Update(ctx context.Context, s *domain.Service) error { return nil }
func (m *mockServiceRepo) Delete(ctx context.Context, id uuid.UUID) error       { return nil }

// Mock AppointmentRepo
type mockAppointmentRepo struct {
	appts []*domain.Appointment
}

func (m *mockAppointmentRepo) CreateTx(ctx context.Context, tx pgx.Tx, appt *domain.Appointment) error {
	m.appts = append(m.appts, appt)
	return nil
}
func (m *mockAppointmentRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Appointment, error) {
	for _, a := range m.appts {
		if a.ID == id {
			return a, nil
		}
	}
	return nil, domain.ErrAppointmentNotFound
}
func (m *mockAppointmentRepo) List(ctx context.Context, filter repository.AppointmentFilter) ([]*domain.Appointment, error) {
	return m.appts, nil
}
func (m *mockAppointmentRepo) CheckCollisionTx(ctx context.Context, tx pgx.Tx, profID uuid.UUID, start, end time.Time) (bool, error) {
	for _, a := range m.appts {
		if a.UserID == profID && a.Status != domain.StatusCanceled {
			if start.Before(a.EndTime) && end.After(a.StartTime) {
				return true, nil
			}
		}
	}
	return false, nil
}
func (m *mockAppointmentRepo) UpdateStatus(ctx context.Context, id uuid.UUID, status domain.AppointmentStatus) (*domain.Appointment, error) {
	for _, a := range m.appts {
		if a.ID == id {
			a.Status = status
			return a, nil
		}
	}
	return nil, domain.ErrAppointmentNotFound
}
func (m *mockAppointmentRepo) GetByProfessionalAndDateRange(ctx context.Context, profID uuid.UUID, start, end time.Time) ([]*domain.Appointment, error) {
	var res []*domain.Appointment
	for _, a := range m.appts {
		if a.UserID == profID && (a.StartTime.Equal(start) || a.StartTime.After(start)) && a.StartTime.Before(end) {
			res = append(res, a)
		}
	}
	return res, nil
}
func (m *mockAppointmentRepo) GetDashboardMetrics(ctx context.Context, start, end time.Time) (*repository.DashboardMetrics, error) {
	return service.CalculateMetrics(m.appts), nil
}
func (m *mockAppointmentRepo) AcquireProfessionalLock(ctx context.Context, tx pgx.Tx, profID uuid.UUID) error {
	return nil
}

// UT-01: 08:00 to 18:00 shift, 45m duration + 15m buffer (60m step), lunch 12:00-13:00.
// Generates exactly 9 slots: 08:00, 09:00, 10:00, 11:00, 13:00, 14:00, 15:00, 16:00, 17:00.
func TestComputeSlots_EmptyDay_FullSchedule(t *testing.T) {
	loc := time.FixedZone("America/Sao_Paulo", -3*60*60)
	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	lunchStart := "12:00"
	lunchEnd := "13:00"
	wh := &domain.WorkingHours{
		UserID:     profID,
		DayOfWeek:  1, // Monday
		StartTime:  "08:00",
		EndTime:    "18:00",
		LunchStart: &lunchStart,
		LunchEnd:   &lunchEnd,
		IsActive:   true,
	}

	svc := &domain.Service{
		ID:              svcID,
		DurationMinutes: 45,
		BufferMinutes:   15,
		IsActive:        true,
	}

	whRepo := &mockWorkingHoursRepo{wh: wh}
	svcRepo := &mockServiceRepo{svc: svc}
	apptRepo := &mockAppointmentRepo{}

	availService := service.NewAvailabilityService(nil, svcRepo, whRepo, apptRepo, cfg)
	// Simulated far future date so notice doesn't filter
	availService.SetNowFunc(func() time.Time {
		return time.Date(2026, 1, 1, 0, 0, 0, 0, loc)
	})

	result, err := availService.GetAvailability(context.Background(), profID, svcID, "2026-11-30")
	require.NoError(t, err)

	expectedTimes := []string{"08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"}
	require.Len(t, result.Slots, len(expectedTimes), "Should generate exactly 9 slots")

	for i, expected := range expectedTimes {
		assert.Equal(t, expected, result.Slots[i].LocalTime)
	}
}

// UT-02: Service slot starting at 11:30 with 45m duration (ends 12:15).
// Overlaps with lunch (12:00-13:00) and is discarded.
func TestComputeSlots_LunchIntervalCollision(t *testing.T) {
	loc := time.FixedZone("America/Sao_Paulo", -3*60*60)
	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	lunchStart := "12:00"
	lunchEnd := "13:00"
	wh := &domain.WorkingHours{
		UserID:     profID,
		DayOfWeek:  1,
		StartTime:  "11:30",
		EndTime:    "14:00",
		LunchStart: &lunchStart,
		LunchEnd:   &lunchEnd,
		IsActive:   true,
	}

	// 45 min duration means 11:30 to 12:15, which overlaps lunch 12:00 to 13:00
	svc := &domain.Service{
		ID:              svcID,
		DurationMinutes: 45,
		BufferMinutes:   15,
		IsActive:        true,
	}

	whRepo := &mockWorkingHoursRepo{wh: wh}
	svcRepo := &mockServiceRepo{svc: svc}
	apptRepo := &mockAppointmentRepo{}

	availService := service.NewAvailabilityService(nil, svcRepo, whRepo, apptRepo, cfg)
	availService.SetNowFunc(func() time.Time {
		return time.Date(2026, 1, 1, 0, 0, 0, 0, loc)
	})

	result, err := availService.GetAvailability(context.Background(), profID, svcID, "2026-11-30")
	require.NoError(t, err)

	for _, slot := range result.Slots {
		assert.NotEqual(t, "11:30", slot.LocalTime, "Slot at 11:30 should be rejected due to lunch overlap")
	}
}

// UT-03: Confirmed appointment existing at 14:00-14:45. Slot at 14:00 is omitted.
func TestComputeSlots_ExistingConfirmedAppointment(t *testing.T) {
	loc := time.FixedZone("America/Sao_Paulo", -3*60*60)
	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	wh := &domain.WorkingHours{
		UserID:    profID,
		DayOfWeek: 1,
		StartTime: "08:00",
		EndTime:   "18:00",
		IsActive:  true,
	}

	svc := &domain.Service{
		ID:              svcID,
		DurationMinutes: 45,
		BufferMinutes:   15,
		IsActive:        true,
	}

	apptStart := time.Date(2026, 11, 30, 14, 0, 0, 0, loc).UTC()
	apptEnd := time.Date(2026, 11, 30, 14, 45, 0, 0, loc).UTC()

	existingAppt := &domain.Appointment{
		ID:        uuid.New(),
		UserID:    profID,
		ServiceID: svcID,
		StartTime: apptStart,
		EndTime:   apptEnd,
		Status:    domain.StatusConfirmed,
		Service:   svc,
	}

	whRepo := &mockWorkingHoursRepo{wh: wh}
	svcRepo := &mockServiceRepo{svc: svc}
	apptRepo := &mockAppointmentRepo{appts: []*domain.Appointment{existingAppt}}

	availService := service.NewAvailabilityService(nil, svcRepo, whRepo, apptRepo, cfg)
	availService.SetNowFunc(func() time.Time {
		return time.Date(2026, 1, 1, 0, 0, 0, 0, loc)
	})

	result, err := availService.GetAvailability(context.Background(), profID, svcID, "2026-11-30")
	require.NoError(t, err)

	for _, slot := range result.Slots {
		assert.NotEqual(t, "14:00", slot.LocalTime, "Slot at 14:00 must be omitted because of confirmed appointment")
	}
}

// UT-04: Canceled appointment existing at 10:00-10:45. Slot at 10:00 remains available.
func TestComputeSlots_CanceledAppointmentIgnored(t *testing.T) {
	loc := time.FixedZone("America/Sao_Paulo", -3*60*60)
	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	wh := &domain.WorkingHours{
		UserID:    profID,
		DayOfWeek: 1,
		StartTime: "08:00",
		EndTime:   "18:00",
		IsActive:  true,
	}

	svc := &domain.Service{
		ID:              svcID,
		DurationMinutes: 45,
		BufferMinutes:   15,
		IsActive:        true,
	}

	apptStart := time.Date(2026, 11, 30, 10, 0, 0, 0, loc).UTC()
	apptEnd := time.Date(2026, 11, 30, 10, 45, 0, 0, loc).UTC()

	canceledAppt := &domain.Appointment{
		ID:        uuid.New(),
		UserID:    profID,
		ServiceID: svcID,
		StartTime: apptStart,
		EndTime:   apptEnd,
		Status:    domain.StatusCanceled,
		Service:   svc,
	}

	whRepo := &mockWorkingHoursRepo{wh: wh}
	svcRepo := &mockServiceRepo{svc: svc}
	apptRepo := &mockAppointmentRepo{appts: []*domain.Appointment{canceledAppt}}

	availService := service.NewAvailabilityService(nil, svcRepo, whRepo, apptRepo, cfg)
	availService.SetNowFunc(func() time.Time {
		return time.Date(2026, 1, 1, 0, 0, 0, 0, loc)
	})

	result, err := availService.GetAvailability(context.Background(), profID, svcID, "2026-11-30")
	require.NoError(t, err)

	found10 := false
	for _, slot := range result.Slots {
		if slot.LocalTime == "10:00" {
			found10 = true
			break
		}
	}
	assert.True(t, found10, "Slot at 10:00 should remain available when appointment is canceled")
}

// UT-05: Target date is today; current simulated time is 10:15.
// Slots at 08:00, 09:00, 10:00 are rejected; earliest allowed slot is >= 10:45 (11:00).
func TestComputeSlots_MinNoticeThirtyMinutes(t *testing.T) {
	loc := time.FixedZone("America/Sao_Paulo", -3*60*60)
	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	wh := &domain.WorkingHours{
		UserID:    profID,
		DayOfWeek: 1, // Monday
		StartTime: "08:00",
		EndTime:   "18:00",
		IsActive:  true,
	}

	svc := &domain.Service{
		ID:              svcID,
		DurationMinutes: 45,
		BufferMinutes:   15,
		IsActive:        true,
	}

	whRepo := &mockWorkingHoursRepo{wh: wh}
	svcRepo := &mockServiceRepo{svc: svc}
	apptRepo := &mockAppointmentRepo{}

	availService := service.NewAvailabilityService(nil, svcRepo, whRepo, apptRepo, cfg)
	// Simulate now as 10:15 on the same target date (2026-11-30)
	simulatedNow := time.Date(2026, 11, 30, 10, 15, 0, 0, loc)
	availService.SetNowFunc(func() time.Time {
		return simulatedNow
	})

	result, err := availService.GetAvailability(context.Background(), profID, svcID, "2026-11-30")
	require.NoError(t, err)

	for _, slot := range result.Slots {
		assert.NotEqual(t, "08:00", slot.LocalTime)
		assert.NotEqual(t, "09:00", slot.LocalTime)
		assert.NotEqual(t, "10:00", slot.LocalTime)
	}

	require.NotEmpty(t, result.Slots)
	assert.Equal(t, "11:00", result.Slots[0].LocalTime, "Earliest slot should be 11:00")
}

// UT-06: Query date in America/Sao_Paulo converted to UTC storage boundary.
// Local 08:00 correctly outputs UTC 11:00Z without daylight saving drift.
func TestComputeSlots_TimezoneConversion(t *testing.T) {
	loc, err := time.LoadLocation("America/Sao_Paulo")
	if err != nil {
		loc = time.FixedZone("America/Sao_Paulo", -3*60*60)
	}

	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	wh := &domain.WorkingHours{
		UserID:    profID,
		DayOfWeek: 1,
		StartTime: "08:00",
		EndTime:   "10:00",
		IsActive:  true,
	}

	svc := &domain.Service{
		ID:              svcID,
		DurationMinutes: 45,
		BufferMinutes:   15,
		IsActive:        true,
	}

	whRepo := &mockWorkingHoursRepo{wh: wh}
	svcRepo := &mockServiceRepo{svc: svc}
	apptRepo := &mockAppointmentRepo{}

	availService := service.NewAvailabilityService(nil, svcRepo, whRepo, apptRepo, cfg)
	availService.SetNowFunc(func() time.Time {
		return time.Date(2026, 1, 1, 0, 0, 0, 0, loc)
	})

	result, err := availService.GetAvailability(context.Background(), profID, svcID, "2026-11-30")
	require.NoError(t, err)
	require.NotEmpty(t, result.Slots)

	firstSlot := result.Slots[0]
	assert.Equal(t, "08:00", firstSlot.LocalTime)
	assert.Equal(t, "2026-11-30T11:00:00Z", firstSlot.StartTime, "Local 08:00 in America/Sao_Paulo (UTC-3) should be 11:00:00Z")
}
