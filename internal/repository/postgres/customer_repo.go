package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type CustomerRepo struct {
	pool *pgxpool.Pool
}

func NewCustomerRepo(pool *pgxpool.Pool) *CustomerRepo {
	return &CustomerRepo{pool: pool}
}

func (r *CustomerRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Customer, error) {
	query := `
		SELECT id, name, phone, email, created_at, updated_at
		FROM customers
		WHERE id = $1
	`
	c := &domain.Customer{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&c.ID, &c.Name, &c.Phone, &c.Email, &c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrCustomerNotFound
		}
		return nil, fmt.Errorf("failed to get customer by id: %w", err)
	}
	return c, nil
}

func (r *CustomerRepo) GetByPhone(ctx context.Context, phone string) (*domain.Customer, error) {
	query := `
		SELECT id, name, phone, email, created_at, updated_at
		FROM customers
		WHERE phone = $1
	`
	c := &domain.Customer{}
	err := r.pool.QueryRow(ctx, query, phone).Scan(
		&c.ID, &c.Name, &c.Phone, &c.Email, &c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrCustomerNotFound
		}
		return nil, fmt.Errorf("failed to get customer by phone: %w", err)
	}
	return c, nil
}

func (r *CustomerRepo) Upsert(ctx context.Context, c *domain.Customer) error {
	query := `
		INSERT INTO customers (id, name, phone, email, created_at, updated_at)
		VALUES (COALESCE(NULLIF($1, '00000000-0000-0000-0000-000000000000'::uuid), gen_random_uuid()), $2, $3, $4, NOW(), NOW())
		ON CONFLICT (phone) DO UPDATE
		SET name = EXCLUDED.name,
		    email = COALESCE(EXCLUDED.email, customers.email),
		    updated_at = NOW()
		RETURNING id, created_at, updated_at
	`
	return r.pool.QueryRow(ctx, query,
		c.ID, c.Name, c.Phone, c.Email,
	).Scan(&c.ID, &c.CreatedAt, &c.UpdatedAt)
}

func (r *CustomerRepo) UpsertTx(ctx context.Context, tx pgx.Tx, c *domain.Customer) error {
	query := `
		INSERT INTO customers (id, name, phone, email, created_at, updated_at)
		VALUES (COALESCE(NULLIF($1, '00000000-0000-0000-0000-000000000000'::uuid), gen_random_uuid()), $2, $3, $4, NOW(), NOW())
		ON CONFLICT (phone) DO UPDATE
		SET name = EXCLUDED.name,
		    email = COALESCE(EXCLUDED.email, customers.email),
		    updated_at = NOW()
		RETURNING id, created_at, updated_at
	`
	return tx.QueryRow(ctx, query,
		c.ID, c.Name, c.Phone, c.Email,
	).Scan(&c.ID, &c.CreatedAt, &c.UpdatedAt)
}

func (r *CustomerRepo) List(ctx context.Context, search string, page, limit int) (*repository.CustomerListResult, error) {
	if page < 1 {
		page = 1
	}
	if limit <= 0 {
		limit = 20
	}
	offset := (page - 1) * limit

	var whereClause string
	var args []interface{}
	if strings.TrimSpace(search) != "" {
		searchTerm := "%" + strings.TrimSpace(search) + "%"
		whereClause = "WHERE c.name ILIKE $1 OR c.phone ILIKE $1 OR c.email ILIKE $1"
		args = append(args, searchTerm)
	}

	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM customers c %s", whereClause)
	var total int
	err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total)
	if err != nil {
		return nil, fmt.Errorf("failed to count customers: %w", err)
	}

	dataQuery := fmt.Sprintf(`
		SELECT c.id, c.name, c.phone, c.email, c.created_at, c.updated_at,
		       COUNT(a.id) FILTER (WHERE a.status != 'CANCELED') as total_appointments,
		       COALESCE(SUM(a.total_price_cents) FILTER (WHERE a.status = 'COMPLETED'), 0) as total_spent_cents
		FROM customers c
		LEFT JOIN appointments a ON a.customer_id = c.id
		%s
		GROUP BY c.id
		ORDER BY c.created_at DESC
		LIMIT $%d OFFSET $%d
	`, whereClause, len(args)+1, len(args)+2)

	args = append(args, limit, offset)
	rows, err := r.pool.Query(ctx, dataQuery, args...)
	if err != nil {
		return nil, fmt.Errorf("failed to list customers: %w", err)
	}
	defer rows.Close()

	var list []*repository.CustomerSummary
	for rows.Next() {
		c := &domain.Customer{}
		summary := &repository.CustomerSummary{Customer: c}
		err := rows.Scan(
			&c.ID, &c.Name, &c.Phone, &c.Email, &c.CreatedAt, &c.UpdatedAt,
			&summary.TotalAppointments, &summary.TotalSpentCents,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan customer: %w", err)
		}
		list = append(list, summary)
	}

	return &repository.CustomerListResult{
		Customers:  list,
		TotalCount: total,
	}, nil
}

func (r *CustomerRepo) Update(ctx context.Context, c *domain.Customer) error {
	query := `
		UPDATE customers
		SET name = $2, phone = $3, email = $4, updated_at = NOW()
		WHERE id = $1
		RETURNING updated_at
	`
	err := r.pool.QueryRow(ctx, query, c.ID, c.Name, c.Phone, c.Email).Scan(&c.UpdatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return domain.ErrCustomerNotFound
		}
		return fmt.Errorf("failed to update customer: %w", err)
	}
	return nil
}
