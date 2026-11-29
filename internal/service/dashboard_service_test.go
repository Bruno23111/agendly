package service_test

import (
	"testing"

	"agendapro/internal/domain"
	"agendapro/internal/service"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

// UT-08: TestDashboardMetrics_Calculations
// Dataset:
// - 5 completed (10000 cents each = 50000 cents / R$ 500)
// - 3 confirmed (10000 cents each = 30000 cents / R$ 300)
// - 2 pending (10000 cents each = 20000 cents / R$ 200)
// - 2 canceled
// Expected:
// - Realized = 50000 cents (R$ 500)
// - Expected = 100000 cents (R$ 1.000)
// - Total = 12
// - Cancellation Rate = (2 / 12) * 100 = 16.67%
func TestDashboardMetrics_Calculations(t *testing.T) {
	var appointments []*domain.Appointment

	// 5 Completed @ R$ 100 (10000 cents)
	for i := 0; i < 5; i++ {
		appointments = append(appointments, &domain.Appointment{
			ID:              uuid.New(),
			Status:          domain.StatusCompleted,
			TotalPriceCents: 10000,
		})
	}

	// 3 Confirmed @ R$ 100 (10000 cents)
	for i := 0; i < 3; i++ {
		appointments = append(appointments, &domain.Appointment{
			ID:              uuid.New(),
			Status:          domain.StatusConfirmed,
			TotalPriceCents: 10000,
		})
	}

	// 2 Pending @ R$ 100 (10000 cents)
	for i := 0; i < 2; i++ {
		appointments = append(appointments, &domain.Appointment{
			ID:              uuid.New(),
			Status:          domain.StatusPending,
			TotalPriceCents: 10000,
		})
	}

	// 2 Canceled
	for i := 0; i < 2; i++ {
		appointments = append(appointments, &domain.Appointment{
			ID:              uuid.New(),
			Status:          domain.StatusCanceled,
			TotalPriceCents: 10000,
		})
	}

	metrics := service.CalculateMetrics(appointments)

	assert.Equal(t, 12, metrics.TotalAppointments, "Total appointments should be 12")
	assert.Equal(t, 5, metrics.CompletedCount, "Completed count should be 5")
	assert.Equal(t, 3, metrics.ConfirmedCount, "Confirmed count should be 3")
	assert.Equal(t, 2, metrics.PendingCount, "Pending count should be 2")
	assert.Equal(t, 2, metrics.CanceledCount, "Canceled count should be 2")

	assert.Equal(t, 50000, metrics.RealizedRevenueCents, "Realized revenue should be 50000 cents (R$ 500)")
	assert.Equal(t, 100000, metrics.ExpectedRevenueCents, "Expected revenue should be 100000 cents (R$ 1000)")
	assert.InDelta(t, 16.67, metrics.CancellationRate, 0.01, "Cancellation rate should be 16.67%")
}
