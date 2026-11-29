package postgres

import (
	"context"
	"errors"
	"fmt"
	"time"

	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AppointmentRepo struct {
	pool *pgxpool.Pool
}

func NewAppointmentRepo(pool *pgxpool.Pool) *AppointmentRepo {
	return &AppointmentRepo{pool: pool}
}

func (r *AppointmentRepo) AcquireProfessionalLock(ctx context.Context, tx pgx.Tx, professionalID uuid.UUID) error {
	query := `SELECT pg_advisory_xact_lock(hashtext('booking_lock_' || $1::text));`
	_, err := tx.Exec(ctx, query, professionalID)
	return err
}

func (r *AppointmentRepo) CheckCollisionTx(ctx context.Context, tx pgx.Tx, professionalID uuid.UUID, startTime, endTime time.Time) (bool, error) {
	query := `
		SELECT COUNT(*) FROM appointments
		WHERE user_id = $1
		  AND status != 'CANCELED'
		  AND start_time < $3
		  AND end_time > $2
	`
	var count int
	err := tx.QueryRow(ctx, query, professionalID, startTime, endTime).Scan(&count)
	if err != nil {
		return false, fmt.Errorf("failed to check appointment collision: %w", err)
	}
	return count > 0, nil
}

func (r *AppointmentRepo) CreateTx(ctx context.Context, tx pgx.Tx, appt *domain.Appointment) error {
	query := `
		INSERT INTO appointments (id, customer_id, user_id, service_id, start_time, end_time, status, total_price_cents, notes, created_at, updated_at)
		VALUES (COALESCE(NULLIF($1, '00000000-0000-0000-0000-000000000000'::uuid), gen_random_uuid()), $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
		RETURNING id, created_at, updated_at
	`
	return tx.QueryRow(ctx, query,
		appt.ID, appt.CustomerID, appt.UserID, appt.ServiceID, appt.StartTime, appt.EndTime, appt.Status, appt.TotalPriceCents, appt.Notes,
	).Scan(&appt.ID, &appt.CreatedAt, &appt.UpdatedAt)
}

func (r *AppointmentRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Appointment, error) {
	query := `
		SELECT a.id, a.customer_id, a.user_id, a.service_id, a.start_time, a.end_time, a.status, a.total_price_cents, a.notes, a.created_at, a.updated_at,
		       c.id, c.name, c.phone, c.email,
		       u.id, u.name, u.email, u.role, u.avatar_url,
		       s.id, s.name, s.description, s.price_cents, s.duration_minutes, s.buffer_minutes
		FROM appointments a
		JOIN customers c ON c.id = a.customer_id
		JOIN users u ON u.id = a.user_id
		JOIN services s ON s.id = a.service_id
		WHERE a.id = $1
	`
	a := &domain.Appointment{
		Customer: &domain.Customer{},
		User:     &domain.User{},
		Service:  &domain.Service{},
	}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&a.ID, &a.CustomerID, &a.UserID, &a.ServiceID, &a.StartTime, &a.EndTime, &a.Status, &a.TotalPriceCents, &a.Notes, &a.CreatedAt, &a.UpdatedAt,
		&a.Customer.ID, &a.Customer.Name, &a.Customer.Phone, &a.Customer.Email,
		&a.User.ID, &a.User.Name, &a.User.Email, &a.User.Role, &a.User.AvatarURL,
		&a.Service.ID, &a.Service.Name, &a.Service.Description, &a.Service.PriceCents, &a.Service.DurationMinutes, &a.Service.BufferMinutes,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrAppointmentNotFound
		}
		return nil, fmt.Errorf("failed to get appointment: %w", err)
	}
	return a, nil
}

func (r *AppointmentRepo) List(ctx context.Context, filter repository.AppointmentFilter) ([]*domain.Appointment, error) {
	query := `
		SELECT a.id, a.customer_id, a.user_id, a.service_id, a.start_time, a.end_time, a.status, a.total_price_cents, a.notes, a.created_at, a.updated_at,
		       c.id, c.name, c.phone, c.email,
		       u.id, u.name, u.email, u.role, u.avatar_url,
		       s.id, s.name, s.description, s.price_cents, s.duration_minutes, s.buffer_minutes
		FROM appointments a
		JOIN customers c ON c.id = a.customer_id
		JOIN users u ON u.id = a.user_id
		JOIN services s ON s.id = a.service_id
		WHERE ($1::timestamptz IS NULL OR a.start_time >= $1)
		  AND ($2::timestamptz IS NULL OR a.start_time <= $2)
		  AND ($3::varchar IS NULL OR a.status = $3)
		  AND ($4::uuid IS NULL OR a.user_id = $4)
		  AND ($5::uuid IS NULL OR a.customer_id = $5)
		ORDER BY a.start_time ASC
	`
	var statusStr *string
	if filter.Status != nil {
		s := string(*filter.Status)
		statusStr = &s
	}

	rows, err := r.pool.Query(ctx, query, filter.StartDate, filter.EndDate, statusStr, filter.ProfessionalID, filter.CustomerID)
	if err != nil {
		return nil, fmt.Errorf("failed to list appointments: %w", err)
	}
	defer rows.Close()

	var list []*domain.Appointment
	for rows.Next() {
		a := &domain.Appointment{
			Customer: &domain.Customer{},
			User:     &domain.User{},
			Service:  &domain.Service{},
		}
		err := rows.Scan(
			&a.ID, &a.CustomerID, &a.UserID, &a.ServiceID, &a.StartTime, &a.EndTime, &a.Status, &a.TotalPriceCents, &a.Notes, &a.CreatedAt, &a.UpdatedAt,
			&a.Customer.ID, &a.Customer.Name, &a.Customer.Phone, &a.Customer.Email,
			&a.User.ID, &a.User.Name, &a.User.Email, &a.User.Role, &a.User.AvatarURL,
			&a.Service.ID, &a.Service.Name, &a.Service.Description, &a.Service.PriceCents, &a.Service.DurationMinutes, &a.Service.BufferMinutes,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan appointment: %w", err)
		}
		list = append(list, a)
	}
	return list, nil
}

func (r *AppointmentRepo) UpdateStatus(ctx context.Context, id uuid.UUID, status domain.AppointmentStatus) (*domain.Appointment, error) {
	query := `
		UPDATE appointments
		SET status = $2, updated_at = NOW()
		WHERE id = $1
		RETURNING id
	`
	var apptID uuid.UUID
	err := r.pool.QueryRow(ctx, query, id, status).Scan(&apptID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrAppointmentNotFound
		}
		return nil, fmt.Errorf("failed to update appointment status: %w", err)
	}
	return r.GetByID(ctx, apptID)
}

func (r *AppointmentRepo) GetByProfessionalAndDateRange(ctx context.Context, professionalID uuid.UUID, start, end time.Time) ([]*domain.Appointment, error) {
	query := `
		SELECT a.id, a.customer_id, a.user_id, a.service_id, a.start_time, a.end_time, a.status, a.total_price_cents, a.notes, a.created_at, a.updated_at,
		       s.id, s.name, s.description, s.price_cents, s.duration_minutes, s.buffer_minutes
		FROM appointments a
		JOIN services s ON s.id = a.service_id
		WHERE a.user_id = $1
		  AND a.status != 'CANCELED'
		  AND a.start_time >= $2
		  AND a.start_time <= $3
		ORDER BY a.start_time ASC
	`
	rows, err := r.pool.Query(ctx, query, professionalID, start, end)
	if err != nil {
		return nil, fmt.Errorf("failed to get appointments by date range: %w", err)
	}
	defer rows.Close()

	var list []*domain.Appointment
	for rows.Next() {
		a := &domain.Appointment{
			Service: &domain.Service{},
		}
		err := rows.Scan(
			&a.ID, &a.CustomerID, &a.UserID, &a.ServiceID, &a.StartTime, &a.EndTime, &a.Status, &a.TotalPriceCents, &a.Notes, &a.CreatedAt, &a.UpdatedAt,
			&a.Service.ID, &a.Service.Name, &a.Service.Description, &a.Service.PriceCents, &a.Service.DurationMinutes, &a.Service.BufferMinutes,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan appointment: %w", err)
		}
		list = append(list, a)
	}
	return list, nil
}

func (r *AppointmentRepo) GetDashboardMetrics(ctx context.Context, start, end time.Time) (*repository.DashboardMetrics, error) {
	var startArg, endArg any
	if !start.IsZero() {
		startArg = start
	}
	if !end.IsZero() {
		endArg = end
	}

	query := `
		SELECT
			COALESCE(SUM(total_price_cents) FILTER (WHERE status = 'COMPLETED'), 0) AS realized_rev,
			COALESCE(SUM(total_price_cents) FILTER (WHERE status IN ('COMPLETED', 'CONFIRMED', 'PENDING')), 0) AS expected_rev,
			COUNT(*) AS total_appts,
			COUNT(*) FILTER (WHERE status = 'COMPLETED') AS completed_cnt,
			COUNT(*) FILTER (WHERE status = 'CONFIRMED') AS confirmed_cnt,
			COUNT(*) FILTER (WHERE status = 'PENDING') AS pending_cnt,
			COUNT(*) FILTER (WHERE status = 'CANCELED') AS canceled_cnt
		FROM appointments
		WHERE ($1::timestamptz IS NULL OR start_time >= $1)
		  AND ($2::timestamptz IS NULL OR start_time <= $2)
	`
	m := &repository.DashboardMetrics{}
	err := r.pool.QueryRow(ctx, query, startArg, endArg).Scan(
		&m.RealizedRevenueCents,
		&m.ExpectedRevenueCents,
		&m.TotalAppointments,
		&m.CompletedCount,
		&m.ConfirmedCount,
		&m.PendingCount,
		&m.CanceledCount,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to compute dashboard metrics: %w", err)
	}

	if m.TotalAppointments > 0 {
		m.CancellationRate = (float64(m.CanceledCount) / float64(m.TotalAppointments)) * 100.0
	} else {
		m.CancellationRate = 0.0
	}

	// Appointments grouped by day (in America/Sao_Paulo timezone presentation)
	byDayQuery := `
		SELECT
			TO_CHAR(timezone('America/Sao_Paulo', start_time), 'YYYY-MM-DD') AS day_date,
			COUNT(*) AS day_count,
			COALESCE(SUM(total_price_cents) FILTER (WHERE status IN ('COMPLETED', 'CONFIRMED')), 0) AS day_rev
		FROM appointments
		WHERE ($1::timestamptz IS NULL OR start_time >= $1)
		  AND ($2::timestamptz IS NULL OR start_time <= $2)
		GROUP BY day_date
		ORDER BY day_date ASC
	`
	rows, err := r.pool.Query(ctx, byDayQuery, startArg, endArg)
	if err != nil {
		return nil, fmt.Errorf("failed to query appointments by day: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var d repository.AppointmentsByDay
		if err := rows.Scan(&d.Date, &d.Count, &d.RevenueCents); err != nil {
			return nil, fmt.Errorf("failed to scan appointments by day: %w", err)
		}
		m.AppointmentsByDay = append(m.AppointmentsByDay, d)
	}

	if m.AppointmentsByDay == nil {
		m.AppointmentsByDay = []repository.AppointmentsByDay{}
	}

	return m, nil
}
