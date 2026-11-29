package service

import (
	"context"
	"fmt"
	"net/url"
	"regexp"
	"strings"
	"time"

	"agendapro/internal/config"
	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type PublicBookingRequest struct {
	ServiceID      uuid.UUID             `json:"serviceId"`
	ProfessionalID uuid.UUID             `json:"professionalId"`
	StartTime      time.Time             `json:"startTime"`
	Customer       CustomerBookingInput  `json:"customer"`
	Notes          *string               `json:"notes,omitempty"`
}

type CustomerBookingInput struct {
	Name  string  `json:"name"`
	Phone string  `json:"phone"`
	Email *string `json:"email,omitempty"`
}

type PublicBookingResponse struct {
	ID                       uuid.UUID                  `json:"id"`
	Status                   domain.AppointmentStatus   `json:"status"`
	StartTime                time.Time                  `json:"startTime"`
	EndTime                  time.Time                  `json:"endTime"`
	TotalPriceCents          int                        `json:"totalPriceCents"`
	Service                  *BookingServiceResponse    `json:"service"`
	Professional             *BookingUserResponse       `json:"professional"`
	Customer                 *BookingCustomerResponse   `json:"customer"`
	WhatsAppConfirmationLink string                     `json:"whatsappConfirmationLink"`
}

type BookingServiceResponse struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type BookingUserResponse struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type BookingCustomerResponse struct {
	ID    uuid.UUID `json:"id"`
	Name  string    `json:"name"`
	Phone string    `json:"phone"`
}

type AppointmentService struct {
	appointmentRepo repository.AppointmentRepository
	customerRepo    repository.CustomerRepository
	serviceRepo     repository.ServiceRepository
	userRepo        repository.UserRepository
	txManager       repository.TxManager
	cfg             *config.Config
}

func NewAppointmentService(
	appointmentRepo repository.AppointmentRepository,
	customerRepo repository.CustomerRepository,
	serviceRepo repository.ServiceRepository,
	userRepo repository.UserRepository,
	txManager repository.TxManager,
	cfg *config.Config,
) *AppointmentService {
	return &AppointmentService{
		appointmentRepo: appointmentRepo,
		customerRepo:    customerRepo,
		serviceRepo:     serviceRepo,
		userRepo:        userRepo,
		txManager:       txManager,
		cfg:             cfg,
	}
}

var nonDigitRegex = regexp.MustCompile(`\D`)

func NormalizePhone(phone string) string {
	digits := nonDigitRegex.ReplaceAllString(phone, "")
	if strings.HasPrefix(digits, "55") {
		return "+" + digits
	}
	if len(digits) >= 10 && len(digits) <= 11 {
		return "+55" + digits
	}
	return "+" + digits
}

func (s *AppointmentService) CreatePublicBooking(ctx context.Context, req *PublicBookingRequest) (*PublicBookingResponse, error) {
	if req.Customer.Name == "" || req.Customer.Phone == "" {
		return nil, domain.ErrBadRequest
	}

	normalizedPhone := NormalizePhone(req.Customer.Phone)
	if len(normalizedPhone) < 12 { // +5511... minimum 12 chars
		return nil, domain.ErrInvalidPhone
	}

	svc, err := s.serviceRepo.GetByID(ctx, req.ServiceID)
	if err != nil {
		return nil, err
	}
	if !svc.IsActive || !svc.AllowPublicBooking {
		return nil, domain.ErrServiceNotFound
	}

	prof, err := s.userRepo.GetByID(ctx, req.ProfessionalID)
	if err != nil {
		return nil, err
	}
	if !prof.IsActive || prof.Role != domain.RoleProfessional {
		return nil, domain.ErrUserNotFound
	}

	startTimeUTC := req.StartTime.UTC()
	endTimeUTC := startTimeUTC.Add(time.Duration(svc.DurationMinutes) * time.Minute)

	customer := &domain.Customer{
		Name:  strings.TrimSpace(req.Customer.Name),
		Phone: normalizedPhone,
		Email: req.Customer.Email,
	}

	appointment := &domain.Appointment{
		UserID:          prof.ID,
		ServiceID:       svc.ID,
		StartTime:       startTimeUTC,
		EndTime:         endTimeUTC,
		Status:          domain.StatusConfirmed,
		TotalPriceCents: svc.PriceCents,
		Notes:           req.Notes,
	}

	// Atomic transaction with advisory lock
	err = s.txManager.WithTx(ctx, func(tx pgx.Tx) error {
		// 1. Acquire transaction advisory lock on professional ID
		if err := s.appointmentRepo.AcquireProfessionalLock(ctx, tx, prof.ID); err != nil {
			return fmt.Errorf("failed to acquire advisory lock: %w", err)
		}

		// 2. Collision check
		hasCollision, err := s.appointmentRepo.CheckCollisionTx(ctx, tx, prof.ID, startTimeUTC, endTimeUTC)
		if err != nil {
			return err
		}
		if hasCollision {
			return domain.ErrSlotAlreadyBooked
		}

		// 3. Upsert customer
		if err := s.customerRepo.UpsertTx(ctx, tx, customer); err != nil {
			return fmt.Errorf("failed to upsert customer: %w", err)
		}

		// 4. Create appointment
		appointment.CustomerID = customer.ID
		if err := s.appointmentRepo.CreateTx(ctx, tx, appointment); err != nil {
			return fmt.Errorf("failed to insert appointment: %w", err)
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	// Generate WhatsApp confirmation link
	loc := s.cfg.Location
	localStart := startTimeUTC.In(loc)
	dateFormatted := localStart.Format("02/01")
	timeFormatted := localStart.Format("15:04")

	phoneDigits := nonDigitRegex.ReplaceAllString(normalizedPhone, "")
	if prof.Phone != nil && *prof.Phone != "" {
		phoneDigits = nonDigitRegex.ReplaceAllString(*prof.Phone, "")
	}

	waText := fmt.Sprintf("Olá, agendei %s para %s às %s no Agendly!", svc.Name, dateFormatted, timeFormatted)
	waLink := fmt.Sprintf("https://wa.me/%s?text=%s", phoneDigits, url.QueryEscape(waText))

	return &PublicBookingResponse{
		ID:              appointment.ID,
		Status:          appointment.Status,
		StartTime:       appointment.StartTime,
		EndTime:         appointment.EndTime,
		TotalPriceCents: appointment.TotalPriceCents,
		Service: &BookingServiceResponse{
			ID:   svc.ID,
			Name: svc.Name,
		},
		Professional: &BookingUserResponse{
			ID:   prof.ID,
			Name: prof.Name,
		},
		Customer: &BookingCustomerResponse{
			ID:    customer.ID,
			Name:  customer.Name,
			Phone: customer.Phone,
		},
		WhatsAppConfirmationLink: waLink,
	}, nil
}

func (s *AppointmentService) List(ctx context.Context, filter repository.AppointmentFilter) ([]*domain.Appointment, error) {
	return s.appointmentRepo.List(ctx, filter)
}

func (s *AppointmentService) GetByID(ctx context.Context, id uuid.UUID) (*domain.Appointment, error) {
	return s.appointmentRepo.GetByID(ctx, id)
}

func (s *AppointmentService) UpdateStatus(ctx context.Context, id uuid.UUID, status domain.AppointmentStatus) (*domain.Appointment, error) {
	switch status {
	case domain.StatusConfirmed, domain.StatusCompleted, domain.StatusCanceled, domain.StatusPending:
		return s.appointmentRepo.UpdateStatus(ctx, id, status)
	default:
		return nil, domain.ErrInvalidStatus
	}
}

type AdminCreateAppointmentRequest struct {
	CustomerID      uuid.UUID `json:"customerId"`
	ProfessionalID  uuid.UUID `json:"professionalId"`
	ServiceID       uuid.UUID `json:"serviceId"`
	StartTime       time.Time `json:"startTime"`
	Notes           *string   `json:"notes,omitempty"`
}

func (s *AppointmentService) CreateAdminAppointment(ctx context.Context, req *AdminCreateAppointmentRequest) (*domain.Appointment, error) {
	svc, err := s.serviceRepo.GetByID(ctx, req.ServiceID)
	if err != nil {
		return nil, err
	}

	cust, err := s.customerRepo.GetByID(ctx, req.CustomerID)
	if err != nil {
		return nil, err
	}

	prof, err := s.userRepo.GetByID(ctx, req.ProfessionalID)
	if err != nil {
		return nil, err
	}

	startTimeUTC := req.StartTime.UTC()
	endTimeUTC := startTimeUTC.Add(time.Duration(svc.DurationMinutes) * time.Minute)

	appt := &domain.Appointment{
		CustomerID:      cust.ID,
		UserID:          prof.ID,
		ServiceID:       svc.ID,
		StartTime:       startTimeUTC,
		EndTime:         endTimeUTC,
		Status:          domain.StatusConfirmed,
		TotalPriceCents: svc.PriceCents,
		Notes:           req.Notes,
	}

	err = s.txManager.WithTx(ctx, func(tx pgx.Tx) error {
		if err := s.appointmentRepo.AcquireProfessionalLock(ctx, tx, prof.ID); err != nil {
			return err
		}
		collision, err := s.appointmentRepo.CheckCollisionTx(ctx, tx, prof.ID, startTimeUTC, endTimeUTC)
		if err != nil {
			return err
		}
		if collision {
			return domain.ErrSlotAlreadyBooked
		}
		return s.appointmentRepo.CreateTx(ctx, tx, appt)
	})
	if err != nil {
		return nil, err
	}

	return s.appointmentRepo.GetByID(ctx, appt.ID)
}
