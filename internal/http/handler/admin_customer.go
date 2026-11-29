package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"agendapro/internal/domain"
	"agendapro/internal/repository"
	"agendapro/internal/service"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

type AdminCustomerHandler struct {
	customerService    *service.CustomerService
	appointmentService *service.AppointmentService
}

func NewAdminCustomerHandler(
	customerService *service.CustomerService,
	appointmentService *service.AppointmentService,
) *AdminCustomerHandler {
	return &AdminCustomerHandler{
		customerService:    customerService,
		appointmentService: appointmentService,
	}
}

func (h *AdminCustomerHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	search := q.Get("search")
	page, _ := strconv.Atoi(q.Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 {
		limit = 20
	}

	result, err := h.customerService.List(r.Context(), search, page, limit)
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list customers.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, result)
}

type CustomerDetailResponse struct {
	Customer        *domain.Customer      `json:"customer"`
	Appointments    []*domain.Appointment `json:"appointments"`
	TotalSpentCents int                   `json:"totalSpentCents"`
}

func (h *AdminCustomerHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid customer ID.", "BAD_REQUEST")
		return
	}

	cust, err := h.customerService.GetByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, domain.ErrCustomerNotFound) {
			Error(w, http.StatusNotFound, "Customer not found.", "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to get customer.", "INTERNAL_ERROR")
		return
	}

	// Fetch customer's appointment history
	appts, err := h.appointmentService.List(r.Context(), repository.AppointmentFilter{
		CustomerID: &cust.ID,
	})
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to get customer appointments.", "INTERNAL_ERROR")
		return
	}

	var totalSpent int
	for _, a := range appts {
		if a.Status == domain.StatusCompleted {
			totalSpent += a.TotalPriceCents
		}
	}

	JSON(w, http.StatusOK, CustomerDetailResponse{
		Customer:        cust,
		Appointments:    appts,
		TotalSpentCents: totalSpent,
	})
}

type UpdateCustomerRequest struct {
	Name  string  `json:"name"`
	Phone string  `json:"phone"`
	Email *string `json:"email,omitempty"`
}

func (h *AdminCustomerHandler) Update(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid customer ID.", "BAD_REQUEST")
		return
	}

	var req UpdateCustomerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	cust, err := h.customerService.Update(r.Context(), id, req.Name, req.Phone, req.Email)
	if err != nil {
		if errors.Is(err, domain.ErrCustomerNotFound) {
			Error(w, http.StatusNotFound, "Customer not found.", "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to update customer.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, cust)
}
