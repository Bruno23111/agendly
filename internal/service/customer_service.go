package service

import (
	"context"
	"strings"

	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/google/uuid"
)

type CustomerService struct {
	customerRepo repository.CustomerRepository
}

func NewCustomerService(customerRepo repository.CustomerRepository) *CustomerService {
	return &CustomerService{customerRepo: customerRepo}
}

func (s *CustomerService) GetByID(ctx context.Context, id uuid.UUID) (*domain.Customer, error) {
	return s.customerRepo.GetByID(ctx, id)
}

func (s *CustomerService) List(ctx context.Context, search string, page, limit int) (*repository.CustomerListResult, error) {
	return s.customerRepo.List(ctx, search, page, limit)
}

func (s *CustomerService) Update(ctx context.Context, id uuid.UUID, name, phone string, email *string) (*domain.Customer, error) {
	cust, err := s.customerRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	cust.Name = strings.TrimSpace(name)
	cust.Phone = NormalizePhone(phone)
	cust.Email = email

	if err := s.customerRepo.Update(ctx, cust); err != nil {
		return nil, err
	}
	return cust, nil
}
