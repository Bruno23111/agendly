package repository

import (
	"context"
	"time"

	"agendapro/internal/domain"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type TxManager interface {
	WithTx(ctx context.Context, fn func(tx pgx.Tx) error) error
}

type UserRepository interface {
	GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error)
	GetByEmail(ctx context.Context, email string) (*domain.User, error)
	ListProfessionals(ctx context.Context, serviceID *uuid.UUID) ([]*domain.User, error)
	Create(ctx context.Context, user *domain.User) error
	Update(ctx context.Context, user *domain.User) error
}

type ServiceRepository interface {
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Service, error)
	List(ctx context.Context, onlyPublic bool, onlyActive bool) ([]*domain.Service, error)
	Create(ctx context.Context, service *domain.Service) error
	Update(ctx context.Context, service *domain.Service) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type WorkingHoursRepository interface {
	GetByUserAndDay(ctx context.Context, userID uuid.UUID, dayOfWeek domain.DayOfWeek) (*domain.WorkingHours, error)
	ListByUser(ctx context.Context, userID uuid.UUID) ([]*domain.WorkingHours, error)
	Upsert(ctx context.Context, wh *domain.WorkingHours) error
}

type CustomerListResult struct {
	Customers  []*CustomerSummary `json:"customers"`
	TotalCount int                `json:"totalCount"`
}

type CustomerSummary struct {
	Customer           *domain.Customer `json:"customer"`
	TotalAppointments int              `json:"totalAppointments"`
	TotalSpentCents    int              `json:"totalSpentCents"`
}

type CustomerRepository interface {
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Customer, error)
	GetByPhone(ctx context.Context, phone string) (*domain.Customer, error)
	Upsert(ctx context.Context, customer *domain.Customer) error
	UpsertTx(ctx context.Context, tx pgx.Tx, customer *domain.Customer) error
	List(ctx context.Context, search string, page, limit int) (*CustomerListResult, error)
	Update(ctx context.Context, customer *domain.Customer) error
}

type AppointmentFilter struct {
	StartDate      *time.Time
	EndDate        *time.Time
	Status         *domain.AppointmentStatus
	ProfessionalID *uuid.UUID
	CustomerID     *uuid.UUID
}

type DashboardMetrics struct {
	RealizedRevenueCents int                 `json:"realizedRevenueCents"`
	ExpectedRevenueCents int                 `json:"expectedRevenueCents"`
	CancellationRate     float64             `json:"cancellationRate"`
	TotalAppointments    int                 `json:"totalAppointments"`
	CompletedCount       int                 `json:"completedCount"`
	ConfirmedCount       int                 `json:"confirmedCount"`
	PendingCount         int                 `json:"pendingCount"`
	CanceledCount        int                 `json:"canceledCount"`
	AppointmentsByDay    []AppointmentsByDay `json:"appointmentsByDay"`
}

type AppointmentsByDay struct {
	Date         string `json:"date"`
	Count        int    `json:"count"`
	RevenueCents int    `json:"revenueCents"`
}

type AppointmentRepository interface {
	CreateTx(ctx context.Context, tx pgx.Tx, appt *domain.Appointment) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Appointment, error)
	List(ctx context.Context, filter AppointmentFilter) ([]*domain.Appointment, error)
	CheckCollisionTx(ctx context.Context, tx pgx.Tx, professionalID uuid.UUID, startTime, endTime time.Time) (bool, error)
	UpdateStatus(ctx context.Context, id uuid.UUID, status domain.AppointmentStatus) (*domain.Appointment, error)
	GetByProfessionalAndDateRange(ctx context.Context, professionalID uuid.UUID, start, end time.Time) ([]*domain.Appointment, error)
	GetDashboardMetrics(ctx context.Context, start, end time.Time) (*DashboardMetrics, error)
	AcquireProfessionalLock(ctx context.Context, tx pgx.Tx, professionalID uuid.UUID) error
}
