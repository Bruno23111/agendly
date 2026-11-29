package domain

import (
	"time"

	"github.com/google/uuid"
)

type Service struct {
	ID                 uuid.UUID `json:"id"`
	Name               string    `json:"name"`
	Description        string    `json:"description"`
	PriceCents         int       `json:"priceCents"`         // Stored in cents (e.g. 15000 = R$ 150,00)
	DurationMinutes    int       `json:"durationMinutes"`    // Active execution time
	BufferMinutes      int       `json:"bufferMinutes"`      // Rest / cleanup interval after service
	AllowPublicBooking bool      `json:"allowPublicBooking"` // Visible in public booking flow
	IsActive           bool      `json:"isActive"`
	CreatedAt          time.Time `json:"createdAt"`
	UpdatedAt          time.Time `json:"updatedAt"`
}

func (s *Service) TotalSlotMinutes() int {
	return s.DurationMinutes + s.BufferMinutes
}
