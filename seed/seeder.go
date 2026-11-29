package seed

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

func Seed(ctx context.Context, pool *pgxpool.Pool, loc *time.Location) error {
	log.Println("Checking database seed status...")

	// 1. Check if admin exists
	var adminCount int
	err := pool.QueryRow(ctx, "SELECT COUNT(*) FROM users WHERE email = 'admin@demo.com'").Scan(&adminCount)
	if err != nil {
		return fmt.Errorf("failed to check existing admin: %w", err)
	}

	// Password hash for Demo@123
	hashBytes, err := bcrypt.GenerateFromPassword([]byte("Demo@123"), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to generate bcrypt hash: %w", err)
	}
	adminPasswordHash := string(hashBytes)

	// Fixed known UUIDs for seeding
	adminID := uuid.MustParse("e4b2d6a7-0e24-4f2a-89a3-5c07b4618e7d")
	camilaID := uuid.MustParse("6a3f1245-c1e5-48b2-b16a-93f9de272b10")
	lucasID := uuid.MustParse("8c4f9812-d2f6-49a3-a27b-04e8ef383c21")

	// Users seed
	usersQuery := `
		INSERT INTO users (id, name, email, password_hash, role, phone, avatar_url, is_active)
		VALUES
			($1, 'Administrador AgendaPro', 'admin@demo.com', $2, 'ADMIN', '+5511999990000', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb', true),
			($3, 'Dra. Camila Rocha', 'camila.rocha@demo.com', $2, 'PROFESSIONAL', '+5511999990001', 'https://images.unsplash.com/photo-1594824813515-e2db5e26b1c9', true),
			($4, 'Dr. Lucas Mendes', 'lucas.mendes@demo.com', $2, 'PROFESSIONAL', '+5511999990002', 'https://images.unsplash.com/photo-1622253692010-333f2da6031d', true)
		ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
	`
	if _, err := pool.Exec(ctx, usersQuery, adminID, adminPasswordHash, camilaID, lucasID); err != nil {
		return fmt.Errorf("failed to seed users: %w", err)
	}

	// Working Hours Seed
	// Camila: Monday to Friday (1..5), 08:00 to 18:00, lunch 12:00 to 13:00
	for d := 1; d <= 5; d++ {
		whQuery := `
			INSERT INTO working_hours (user_id, day_of_week, start_time, end_time, lunch_start, lunch_end, is_active)
			VALUES ($1, $2, '08:00'::time, '18:00'::time, '12:00'::time, '13:00'::time, true)
			ON CONFLICT (user_id, day_of_week) DO NOTHING
		`
		if _, err := pool.Exec(ctx, whQuery, camilaID, d); err != nil {
			return fmt.Errorf("failed to seed Camila working hours day %d: %w", d, err)
		}
	}

	// Lucas: Tuesday to Saturday (2..6), 09:00 to 19:00, lunch 13:00 to 14:00
	for d := 2; d <= 6; d++ {
		whQuery := `
			INSERT INTO working_hours (user_id, day_of_week, start_time, end_time, lunch_start, lunch_end, is_active)
			VALUES ($1, $2, '09:00'::time, '19:00'::time, '13:00'::time, '14:00'::time, true)
			ON CONFLICT (user_id, day_of_week) DO NOTHING
		`
		if _, err := pool.Exec(ctx, whQuery, lucasID, d); err != nil {
			return fmt.Errorf("failed to seed Lucas working hours day %d: %w", d, err)
		}
	}

	// Services Seed
	srv1ID := uuid.MustParse("7b5888d3-5246-4cb2-a7d5-827fc7a33bf2")
	srv2ID := uuid.MustParse("9d37bb12-6157-4f9e-b3f4-71d5ba894ac3")
	srv3ID := uuid.MustParse("4f12cc89-8268-4a1e-94d5-82e6cb905bd4")
	srv4ID := uuid.MustParse("2a98dd34-9379-4b2f-85e6-93f7da016ce5")

	servicesQuery := `
		INSERT INTO services (id, name, description, price_cents, duration_minutes, buffer_minutes, allow_public_booking, is_active)
		VALUES
			($1, 'Consulta Geral / Diagnóstico', 'Avaliação clínica inicial completa e plano de tratamento personalizado.', 18000, 45, 15, true, true),
			($2, 'Procedimento Avançado', 'Tratamento especializado completo de alta precisão.', 35000, 60, 30, true, true),
			($3, 'Retorno & Acompanhamento', 'Sessão de reavaliação periódica e ajuste pós-atendimento.', 10000, 30, 10, true, true),
			($4, 'Avaliação Especial Exclusiva', 'Atendimento vip personalizado para procedimentos cirúrgicos.', 50000, 60, 15, false, true)
		ON CONFLICT (id) DO NOTHING
	`
	if _, err := pool.Exec(ctx, servicesQuery, srv1ID, srv2ID, srv3ID, srv4ID); err != nil {
		return fmt.Errorf("failed to seed services: %w", err)
	}

	// Customers Seed
	customers := []struct {
		ID    string
		Name  string
		Phone string
		Email string
	}{
		{"3bb8c09a-4c28-4444-a957-e68d0bb12613", "Mariana Silva", "+5511981234567", "mariana.silva@gmail.com"},
		{"a1111111-4c28-4444-a957-e68d0bb12614", "Rodrigo Albuquerque", "+5511982345678", "rodrigo.alb@uol.com.br"},
		{"a2222222-4c28-4444-a957-e68d0bb12615", "Beatriz Costa", "+5511983456789", "beatriz.costa@hotmail.com"},
		{"a3333333-4c28-4444-a957-e68d0bb12616", "Gabriel Martins", "+5511984567890", "gabriel.martins@outlook.com"},
		{"a4444444-4c28-4444-a957-e68d0bb12617", "Juliana Ferreira", "+5511985678901", "ju.ferreira@yahoo.com.br"},
		{"a5555555-4c28-4444-a957-e68d0bb12618", "Felipe Oliveira", "+5511986789012", "felipe.oliveira@gmail.com"},
		{"a6666666-4c28-4444-a957-e68d0bb12619", "Larissa Souza", "+5511987890123", "larissa.souza@gmail.com"},
		{"a7777777-4c28-4444-a957-e68d0bb12620", "Thiago Santos", "+5511988901234", "thiago.santos@gmail.com"},
		{"a8888888-4c28-4444-a957-e68d0bb12621", "Fernanda Lima", "+5511989012345", "fernanda.lima@uol.com.br"},
		{"a9999999-4c28-4444-a957-e68d0bb12622", "Marcelo Pereira", "+5511980123456", "marcelo.pereira@empresa.com.br"},
	}

	for _, c := range customers {
		custQuery := `
			INSERT INTO customers (id, name, phone, email)
			VALUES ($1, $2, $3, $4)
			ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email
		`
		if _, err := pool.Exec(ctx, custQuery, uuid.MustParse(c.ID), c.Name, c.Phone, c.Email); err != nil {
			return fmt.Errorf("failed to seed customer %s: %w", c.Name, err)
		}
	}

	// Check if appointments already seeded
	var apptCount int
	if err := pool.QueryRow(ctx, "SELECT COUNT(*) FROM appointments").Scan(&apptCount); err != nil {
		return fmt.Errorf("failed to count appointments: %w", err)
	}

	if apptCount == 0 {
		log.Println("Seeding realistic sample appointments for the current week...")
		nowInTz := time.Now().In(loc)
		// Start of current week (Monday)
		weekday := int(nowInTz.Weekday())
		daysSinceMonday := (weekday + 6) % 7 // Monday = 0
		monday := nowInTz.AddDate(0, 0, -daysSinceMonday)
		mondayDate := time.Date(monday.Year(), monday.Month(), monday.Day(), 0, 0, 0, 0, loc)

		sampleAppointments := []struct {
			DayOffset int
			Hour      int
			Minute    int
			UserID    uuid.UUID
			ServiceID uuid.UUID
			CustIdx   int
			Status    string
			Price     int
			Notes     string
		}{
			// Monday (Past/Start of week)
			{0, 8, 0, camilaID, srv1ID, 0, "COMPLETED", 18000, "Retorno sem intercorrências"},
			{0, 10, 0, camilaID, srv2ID, 1, "COMPLETED", 35000, "Primeira sessão realizada"},
			{0, 14, 0, lucasID, srv3ID, 2, "COMPLETED", 10000, "Acompanhamento geral"},
			// Tuesday
			{1, 9, 0, lucasID, srv1ID, 3, "COMPLETED", 18000, "Exames avaliados"},
			{1, 14, 0, camilaID, srv1ID, 4, "COMPLETED", 18000, "Consulta de rotina"},
			{1, 16, 0, camilaID, srv3ID, 5, "CANCELED", 10000, "Cliente desmarcou por imprevisto"},
			// Wednesday
			{2, 10, 0, camilaID, srv2ID, 6, "COMPLETED", 35000, "Procedimento finalizado"},
			{2, 15, 0, lucasID, srv1ID, 7, "CONFIRMED", 18000, "Confirmado via WhatsApp"},
			// Thursday
			{3, 8, 30, camilaID, srv1ID, 8, "CONFIRMED", 18000, "Paciente aguardando"},
			{3, 11, 0, lucasID, srv2ID, 9, "PENDING", 35000, "Aguardando confirmação de pagamento"},
			{3, 14, 0, camilaID, srv3ID, 0, "CONFIRMED", 10000, "Confirmado"},
			// Friday
			{4, 9, 0, camilaID, srv1ID, 1, "CONFIRMED", 18000, "Horário confirmado"},
			{4, 11, 0, lucasID, srv3ID, 2, "CONFIRMED", 10000, "Consulta de acompanhamento"},
			{4, 15, 0, camilaID, srv2ID, 3, "CANCELED", 35000, "Cancelado com antecedência"},
			// Saturday
			{5, 9, 30, lucasID, srv1ID, 4, "CONFIRMED", 18000, "Plantão de sábado"},
		}

		for _, item := range sampleAppointments {
			targetDay := mondayDate.AddDate(0, 0, item.DayOffset)
			slotStart := time.Date(targetDay.Year(), targetDay.Month(), targetDay.Day(), item.Hour, item.Minute, 0, 0, loc).UTC()
			slotEnd := slotStart.Add(45 * time.Minute)
			custID := uuid.MustParse(customers[item.CustIdx].ID)

			insertApptQuery := `
				INSERT INTO appointments (id, customer_id, user_id, service_id, start_time, end_time, status, total_price_cents, notes, created_at, updated_at)
				VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
			`
			_, err := pool.Exec(ctx, insertApptQuery, custID, item.UserID, item.ServiceID, slotStart, slotEnd, item.Status, item.Price, item.Notes)
			if err != nil {
				return fmt.Errorf("failed to insert sample appointment: %w", err)
			}
		}
		log.Println("Sample appointments successfully seeded.")
	}

	log.Println("Database seed completed successfully.")
	return nil
}
