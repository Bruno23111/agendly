package service

import (
	"context"
	"strings"

	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/google/uuid"
)

type ServiceService struct {
	serviceRepo repository.ServiceRepository
}

func NewServiceService(serviceRepo repository.ServiceRepository) *ServiceService {
	return &ServiceService{serviceRepo: serviceRepo}
}

type CreateServiceRequest struct {
	Name               string `json:"name"`
	Description        string `json:"description"`
	PriceCents         int    `json:"priceCents"`
	DurationMinutes    int    `json:"durationMinutes"`
	BufferMinutes      int    `json:"bufferMinutes"`
	AllowPublicBooking bool   `json:"allowPublicBooking"`
}

type UpdateServiceRequest struct {
	Name               string `json:"name"`
	Description        string `json:"description"`
	PriceCents         int    `json:"priceCents"`
	DurationMinutes    int    `json:"durationMinutes"`
	BufferMinutes      int    `json:"bufferMinutes"`
	AllowPublicBooking bool   `json:"allowPublicBooking"`
	IsActive           bool   `json:"isActive"`
}

func (s *ServiceService) GetByID(ctx context.Context, id uuid.UUID) (*domain.Service, error) {
	return s.serviceRepo.GetByID(ctx, id)
}

func (s *ServiceService) List(ctx context.Context, onlyPublic, onlyActive bool) ([]*domain.Service, error) {
	return s.serviceRepo.List(ctx, onlyPublic, onlyActive)
}

func (s *ServiceService) Create(ctx context.Context, req *CreateServiceRequest) (*domain.Service, error) {
	if strings.TrimSpace(req.Name) == "" || req.DurationMinutes <= 0 || req.PriceCents < 0 {
		return nil, domain.ErrBadRequest
	}

	svc := &domain.Service{
		Name:               strings.TrimSpace(req.Name),
		Description:        strings.TrimSpace(req.Description),
		PriceCents:         req.PriceCents,
		DurationMinutes:    req.DurationMinutes,
		BufferMinutes:      req.BufferMinutes,
		AllowPublicBooking: req.AllowPublicBooking,
		IsActive:           true,
	}

	if err := s.serviceRepo.Create(ctx, svc); err != nil {
		return nil, err
	}
	return svc, nil
}

func (s *ServiceService) Update(ctx context.Context, id uuid.UUID, req *UpdateServiceRequest) (*domain.Service, error) {
	if strings.TrimSpace(req.Name) == "" || req.DurationMinutes <= 0 || req.PriceCents < 0 {
		return nil, domain.ErrBadRequest
	}

	svc, err := s.serviceRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	svc.Name = strings.TrimSpace(req.Name)
	svc.Description = strings.TrimSpace(req.Description)
	svc.PriceCents = req.PriceCents
	svc.DurationMinutes = req.DurationMinutes
	svc.BufferMinutes = req.BufferMinutes
	svc.AllowPublicBooking = req.AllowPublicBooking
	svc.IsActive = req.IsActive

	if err := s.serviceRepo.Update(ctx, svc); err != nil {
		return nil, err
	}
	return svc, nil
}

func (s *ServiceService) Delete(ctx context.Context, id uuid.UUID) error {
	return s.serviceRepo.Delete(ctx, id)
}
