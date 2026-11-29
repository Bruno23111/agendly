package postgres

import (
	"context"
	"errors"
	"fmt"

	"agendapro/internal/domain"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ServiceRepo struct {
	pool *pgxpool.Pool
}

func NewServiceRepo(pool *pgxpool.Pool) *ServiceRepo {
	return &ServiceRepo{pool: pool}
}

func (r *ServiceRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Service, error) {
	query := `
		SELECT id, name, description, price_cents, duration_minutes, buffer_minutes, allow_public_booking, is_active, created_at, updated_at
		FROM services
		WHERE id = $1
	`
	s := &domain.Service{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&s.ID, &s.Name, &s.Description, &s.PriceCents, &s.DurationMinutes, &s.BufferMinutes, &s.AllowPublicBooking, &s.IsActive, &s.CreatedAt, &s.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrServiceNotFound
		}
		return nil, fmt.Errorf("failed to get service by id: %w", err)
	}
	return s, nil
}

func (r *ServiceRepo) List(ctx context.Context, onlyPublic bool, onlyActive bool) ([]*domain.Service, error) {
	query := `
		SELECT id, name, description, price_cents, duration_minutes, buffer_minutes, allow_public_booking, is_active, created_at, updated_at
		FROM services
		WHERE (NOT $1 OR allow_public_booking = true)
		  AND (NOT $2 OR is_active = true)
		ORDER BY name ASC
	`
	rows, err := r.pool.Query(ctx, query, onlyPublic, onlyActive)
	if err != nil {
		return nil, fmt.Errorf("failed to list services: %w", err)
	}
	defer rows.Close()

	var list []*domain.Service
	for rows.Next() {
		s := &domain.Service{}
		err := rows.Scan(
			&s.ID, &s.Name, &s.Description, &s.PriceCents, &s.DurationMinutes, &s.BufferMinutes, &s.AllowPublicBooking, &s.IsActive, &s.CreatedAt, &s.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan service: %w", err)
		}
		list = append(list, s)
	}
	return list, nil
}

func (r *ServiceRepo) Create(ctx context.Context, s *domain.Service) error {
	query := `
		INSERT INTO services (id, name, description, price_cents, duration_minutes, buffer_minutes, allow_public_booking, is_active, created_at, updated_at)
		VALUES (COALESCE(NULLIF($1, '00000000-0000-0000-0000-000000000000'::uuid), gen_random_uuid()), $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
		RETURNING id, created_at, updated_at
	`
	return r.pool.QueryRow(ctx, query,
		s.ID, s.Name, s.Description, s.PriceCents, s.DurationMinutes, s.BufferMinutes, s.AllowPublicBooking, s.IsActive,
	).Scan(&s.ID, &s.CreatedAt, &s.UpdatedAt)
}

func (r *ServiceRepo) Update(ctx context.Context, s *domain.Service) error {
	query := `
		UPDATE services
		SET name = $2, description = $3, price_cents = $4, duration_minutes = $5, buffer_minutes = $6, allow_public_booking = $7, is_active = $8, updated_at = NOW()
		WHERE id = $1
		RETURNING updated_at
	`
	err := r.pool.QueryRow(ctx, query,
		s.ID, s.Name, s.Description, s.PriceCents, s.DurationMinutes, s.BufferMinutes, s.AllowPublicBooking, s.IsActive,
	).Scan(&s.UpdatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return domain.ErrServiceNotFound
		}
		return fmt.Errorf("failed to update service: %w", err)
	}
	return nil
}

func (r *ServiceRepo) Delete(ctx context.Context, id uuid.UUID) error {
	query := `UPDATE services SET is_active = false, updated_at = NOW() WHERE id = $1`
	tag, err := r.pool.Exec(ctx, query, id)
	if err != nil {
		return fmt.Errorf("failed to soft delete service: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrServiceNotFound
	}
	return nil
}
