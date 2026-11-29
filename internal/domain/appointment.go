package domain

import (
	"time"

	"github.com/google/uuid"
)

type AppointmentStatus string

const (
	StatusPending   AppointmentStatus = "PENDING"
	StatusConfirmed AppointmentStatus = "CONFIRMED"
	StatusCompleted AppointmentStatus = "COMPLETED"
	StatusCanceled  AppointmentStatus = "CANCELED"
)

type Appointment struct {
	ID              uuid.UUID         `json:"id"`
	CustomerID      uuid.UUID         `json:"customerId"`
	UserID          uuid.UUID         `json:"userId"` // Professional ID
	ServiceID       uuid.UUID         `json:"serviceId"`
	StartTime       time.Time         `json:"startTime"` // UTC
	EndTime         time.Time         `json:"endTime"`   // UTC (StartTime + Service.DurationMinutes)
	Status          AppointmentStatus `json:"status"`
	TotalPriceCents int               `json:"totalPriceCents"`
	Notes           *string           `json:"notes,omitempty"`
	CreatedAt       time.Time         `json:"createdAt"`
	UpdatedAt       time.Time         `json:"updatedAt"`

	// Joined relations for presentation
	Customer *Customer `json:"customer,omitempty"`
	User     *User     `json:"user,omitempty"`
	Service  *Service  `json:"service,omitempty"`
}
