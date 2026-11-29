package handler

import (
	"errors"
	"net/http"

	"agendapro/internal/domain"
	"agendapro/internal/service"
)

type AdminDashboardHandler struct {
	dashboardService *service.DashboardService
}

func NewAdminDashboardHandler(dashboardService *service.DashboardService) *AdminDashboardHandler {
	return &AdminDashboardHandler{dashboardService: dashboardService}
}

func (h *AdminDashboardHandler) GetSummary(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	startDate := q.Get("startDate")
	endDate := q.Get("endDate")

	metrics, err := h.dashboardService.GetSummary(r.Context(), startDate, endDate)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidDate) {
			Error(w, http.StatusBadRequest, "Invalid date format. Expected YYYY-MM-DD.", "INVALID_DATE")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to compute dashboard metrics.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, metrics)
}
