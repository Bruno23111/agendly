package domain

import (
	"github.com/google/uuid"
)

type DayOfWeek int // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

type WorkingHours struct {
	ID         uuid.UUID `json:"id"`
	UserID     uuid.UUID `json:"userId"`
	DayOfWeek  DayOfWeek `json:"dayOfWeek"`
	StartTime  string    `json:"startTime"`  // Format "08:00"
	EndTime    string    `json:"endTime"`    // Format "18:00"
	LunchStart *string   `json:"lunchStart"` // Format "12:00"
	LunchEnd   *string   `json:"lunchEnd"`   // Format "13:00"
	IsActive   bool      `json:"isActive"`
}
