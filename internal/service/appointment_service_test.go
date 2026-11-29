package service_test

import (
	"context"
	"sync"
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

// Mock TxManager with serializing mutex simulating transaction isolation
type mockAtomicTxManager struct {
	mu sync.Mutex
}

func (m *mockAtomicTxManager) WithTx(ctx context.Context, fn func(tx pgx.Tx) error) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	return fn(nil)
}

// Mock UserRepo
type mockUserRepo struct {
	user *domain.User
}

func (m *mockUserRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	return m.user, nil
}
func (m *mockUserRepo) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
	return m.user, nil
}
func (m *mockUserRepo) ListProfessionals(ctx context.Context, serviceID *uuid.UUID) ([]*domain.User, error) {
	return []*domain.User{m.user}, nil
}
func (m *mockUserRepo) Create(ctx context.Context, u *domain.User) error { return nil }
func (m *mockUserRepo) Update(ctx context.Context, u *domain.User) error { return nil }

// Mock CustomerRepo
type mockCustomerRepo struct {
	mu        sync.Mutex
	customers map[string]*domain.Customer
}

func newMockCustomerRepo() *mockCustomerRepo {
	return &mockCustomerRepo{
		customers: make(map[string]*domain.Customer),
	}
}

func (m *mockCustomerRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Customer, error) {
	return nil, nil
}
func (m *mockCustomerRepo) GetByPhone(ctx context.Context, phone string) (*domain.Customer, error) {
	return nil, nil
}
func (m *mockCustomerRepo) Upsert(ctx context.Context, c *domain.Customer) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	c.ID = uuid.New()
	m.customers[c.Phone] = c
	return nil
}
func (m *mockCustomerRepo) UpsertTx(ctx context.Context, tx pgx.Tx, c *domain.Customer) error {
	return m.Upsert(ctx, c)
}
func (m *mockCustomerRepo) List(ctx context.Context, search string, page, limit int) (*repository.CustomerListResult, error) {
	return &repository.CustomerListResult{}, nil
}
func (m *mockCustomerRepo) Update(ctx context.Context, c *domain.Customer) error { return nil }

// Thread-safe Appointment Repo
type mockConcurrentAppointmentRepo struct {
	mu    sync.Mutex
	appts []*domain.Appointment
}

func (m *mockConcurrentAppointmentRepo) CreateTx(ctx context.Context, tx pgx.Tx, appt *domain.Appointment) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	appt.ID = uuid.New()
	m.appts = append(m.appts, appt)
	return nil
}

func (m *mockConcurrentAppointmentRepo) CheckCollisionTx(ctx context.Context, tx pgx.Tx, profID uuid.UUID, start, end time.Time) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, a := range m.appts {
		if a.UserID == profID && a.Status != domain.StatusCanceled {
			if start.Before(a.EndTime) && end.After(a.StartTime) {
				return true, nil
			}
		}
	}
	return false, nil
}

func (m *mockConcurrentAppointmentRepo) AcquireProfessionalLock(ctx context.Context, tx pgx.Tx, profID uuid.UUID) error {
	return nil
}
func (m *mockConcurrentAppointmentRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Appointment, error) {
	return nil, nil
}
func (m *mockConcurrentAppointmentRepo) List(ctx context.Context, filter repository.AppointmentFilter) ([]*domain.Appointment, error) {
	return nil, nil
}
func (m *mockConcurrentAppointmentRepo) UpdateStatus(ctx context.Context, id uuid.UUID, status domain.AppointmentStatus) (*domain.Appointment, error) {
	return nil, nil
}
func (m *mockConcurrentAppointmentRepo) GetByProfessionalAndDateRange(ctx context.Context, profID uuid.UUID, start, end time.Time) ([]*domain.Appointment, error) {
	return nil, nil
}
func (m *mockConcurrentAppointmentRepo) GetDashboardMetrics(ctx context.Context, start, end time.Time) (*repository.DashboardMetrics, error) {
	return nil, nil
}

// UT-07: TestAtomicBooking_SimulatedLockConflict
// Two concurrent booking routines attempting to book the exact same slot.
// Exactly 1 routine succeeds, 2nd routine fails with ErrSlotAlreadyBooked.
func TestAtomicBooking_SimulatedLockConflict(t *testing.T) {
	loc := time.FixedZone("America/Sao_Paulo", -3*60*60)
	cfg := &config.Config{
		BusinessTimezone: "America/Sao_Paulo",
		Location:         loc,
	}

	profID := uuid.New()
	svcID := uuid.New()

	prof := &domain.User{
		ID:       profID,
		Name:     "Dra. Camila",
		Role:     domain.RoleProfessional,
		IsActive: true,
	}

	svc := &domain.Service{
		ID:                 svcID,
		Name:               "Consulta Geral",
		PriceCents:         18000,
		DurationMinutes:    45,
		BufferMinutes:      15,
		AllowPublicBooking: true,
		IsActive:           true,
	}

	txManager := &mockAtomicTxManager{}
	apptRepo := &mockConcurrentAppointmentRepo{}
	custRepo := newMockCustomerRepo()
	userRepo := &mockUserRepo{user: prof}
	svcRepo := &mockServiceRepo{svc: svc}

	bookingService := service.NewAppointmentService(apptRepo, custRepo, svcRepo, userRepo, txManager, cfg)

	slotTime := time.Date(2026, 11, 30, 14, 0, 0, 0, time.UTC)

	req1 := &service.PublicBookingRequest{
		ServiceID:      svcID,
		ProfessionalID: profID,
		StartTime:      slotTime,
		Customer: service.CustomerBookingInput{
			Name:  "Cliente 1",
			Phone: "+5511999990001",
		},
	}

	req2 := &service.PublicBookingRequest{
		ServiceID:      svcID,
		ProfessionalID: profID,
		StartTime:      slotTime,
		Customer: service.CustomerBookingInput{
			Name:  "Cliente 2",
			Phone: "+5511999990002",
		},
	}

	var wg sync.WaitGroup
	var resp1, resp2 *service.PublicBookingResponse
	var err1, err2 error

	wg.Add(2)
	go func() {
		defer wg.Done()
		resp1, err1 = bookingService.CreatePublicBooking(context.Background(), req1)
	}()

	go func() {
		defer wg.Done()
		resp2, err2 = bookingService.CreatePublicBooking(context.Background(), req2)
	}()

	wg.Wait()

	// Exactly one must succeed and one must return ErrSlotAlreadyBooked
	successCount := 0
	conflictCount := 0

	if err1 == nil && resp1 != nil {
		successCount++
	} else if assert.ErrorIs(t, err1, domain.ErrSlotAlreadyBooked) {
		conflictCount++
	}

	if err2 == nil && resp2 != nil {
		successCount++
	} else if assert.ErrorIs(t, err2, domain.ErrSlotAlreadyBooked) {
		conflictCount++
	}

	assert.Equal(t, 1, successCount, "Exactly one booking must succeed")
	assert.Equal(t, 1, conflictCount, "Exactly one booking must encounter ErrSlotAlreadyBooked (409)")
	require.Len(t, apptRepo.appts, 1, "Only 1 appointment record should be written")
}
