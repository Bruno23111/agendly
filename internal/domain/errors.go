package domain

import "errors"

var (
	ErrSlotAlreadyBooked   = errors.New("The selected time slot is no longer available. Please select another slot.")
	ErrInvalidCredentials  = errors.New("Invalid email or password.")
	ErrUserNotFound        = errors.New("User not found.")
	ErrServiceNotFound     = errors.New("Service not found.")
	ErrCustomerNotFound    = errors.New("Customer not found.")
	ErrAppointmentNotFound = errors.New("Appointment not found.")
	ErrInvalidStatus       = errors.New("Invalid appointment status transition.")
	ErrInvalidDate         = errors.New("Invalid date format. Expected YYYY-MM-DD.")
	ErrInvalidPhone        = errors.New("Invalid phone number format.")
	ErrBadRequest          = errors.New("Invalid request payload.")
)

type AppError struct {
	Code    string   `json:"code"`
	Error   string   `json:"error"`
	Details []string `json:"details,omitempty"`
}
