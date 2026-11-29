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

type WorkingHoursRepo struct {
	pool *pgxpool.Pool
}

func NewWorkingHoursRepo(pool *pgxpool.Pool) *WorkingHoursRepo {
	return &WorkingHoursRepo{pool: pool}
}

func (r *WorkingHoursRepo) GetByUserAndDay(ctx context.Context, userID uuid.UUID, dayOfWeek domain.DayOfWeek) (*domain.WorkingHours, error) {
	query := `
		SELECT id, user_id, day_of_week, TO_CHAR(start_time, 'HH24:MI'), TO_CHAR(end_time, 'HH24:MI'),
		       TO_CHAR(lunch_start, 'HH24:MI'), TO_CHAR(lunch_end, 'HH24:MI'), is_active
		FROM working_hours
		WHERE user_id = $1 AND day_of_week = $2
	`
	wh := &domain.WorkingHours{}
	err := r.pool.QueryRow(ctx, query, userID, dayOfWeek).Scan(
		&wh.ID, &wh.UserID, &wh.DayOfWeek, &wh.StartTime, &wh.EndTime, &wh.LunchStart, &wh.LunchEnd, &wh.IsActive,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil // Return nil when no hours defined for that day
		}
		return nil, fmt.Errorf("failed to get working hours: %w", err)
	}
	return wh, nil
}

func (r *WorkingHoursRepo) ListByUser(ctx context.Context, userID uuid.UUID) ([]*domain.WorkingHours, error) {
	query := `
		SELECT id, user_id, day_of_week, TO_CHAR(start_time, 'HH24:MI'), TO_CHAR(end_time, 'HH24:MI'),
		       TO_CHAR(lunch_start, 'HH24:MI'), TO_CHAR(lunch_end, 'HH24:MI'), is_active
		FROM working_hours
		WHERE user_id = $1
		ORDER BY day_of_week ASC
	`
	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to list working hours: %w", err)
	}
	defer rows.Close()

	var list []*domain.WorkingHours
	for rows.Next() {
		wh := &domain.WorkingHours{}
		err := rows.Scan(
			&wh.ID, &wh.UserID, &wh.DayOfWeek, &wh.StartTime, &wh.EndTime, &wh.LunchStart, &wh.LunchEnd, &wh.IsActive,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan working hours: %w", err)
		}
		list = append(list, wh)
	}
	return list, nil
}

func (r *WorkingHoursRepo) Upsert(ctx context.Context, wh *domain.WorkingHours) error {
	query := `
		INSERT INTO working_hours (id, user_id, day_of_week, start_time, end_time, lunch_start, lunch_end, is_active, created_at)
		VALUES (COALESCE(NULLIF($1, '00000000-0000-0000-0000-000000000000'::uuid), gen_random_uuid()), $2, $3, $4::time, $5::time, $6::time, $7::time, $8, NOW())
		ON CONFLICT (user_id, day_of_week) DO UPDATE
		SET start_time = EXCLUDED.start_time,
		    end_time = EXCLUDED.end_time,
		    lunch_start = EXCLUDED.lunch_start,
		    lunch_end = EXCLUDED.lunch_end,
		    is_active = EXCLUDED.is_active
		RETURNING id
	`
	return r.pool.QueryRow(ctx, query,
		wh.ID, wh.UserID, wh.DayOfWeek, wh.StartTime, wh.EndTime, wh.LunchStart, wh.LunchEnd, wh.IsActive,
	).Scan(&wh.ID)
}
