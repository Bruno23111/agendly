package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"agendapro/internal/config"
	"agendapro/internal/domain"
	"agendapro/internal/repository"
	"agendapro/internal/service"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

type AdminAppointmentHandler struct {
	appointmentService *service.AppointmentService
	cfg                *config.Config
}

func NewAdminAppointmentHandler(appointmentService *service.AppointmentService, cfg *config.Config) *AdminAppointmentHandler {
	return &AdminAppointmentHandler{
		appointmentService: appointmentService,
		cfg:                cfg,
	}
}

func (h *AdminAppointmentHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	loc := h.cfg.Location

	var filter repository.AppointmentFilter

	if s := q.Get("startDate"); s != "" {
		st, err := time.ParseInLocation("2006-01-02", s, loc)
		if err == nil {
			t := time.Date(st.Year(), st.Month(), st.Day(), 0, 0, 0, 0, loc).UTC()
			filter.StartDate = &t
		}
	}

	if e := q.Get("endDate"); e != "" {
		et, err := time.ParseInLocation("2006-01-02", e, loc)
		if err == nil {
			t := time.Date(et.Year(), et.Month(), et.Day(), 23, 59, 59, 999999999, loc).UTC()
			filter.EndDate = &t
		}
	}

	if st := q.Get("status"); st != "" {
		s := domain.AppointmentStatus(st)
		filter.Status = &s
	}

	if p := q.Get("professionalId"); p != "" {
		id, err := uuid.Parse(p)
		if err == nil {
			filter.ProfessionalID = &id
		}
	}

	if c := q.Get("customerId"); c != "" {
		id, err := uuid.Parse(c)
		if err == nil {
			filter.CustomerID = &id
		}
	}

	appts, err := h.appointmentService.List(r.Context(), filter)
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list appointments.", "INTERNAL_ERROR")
		return
	}

	if appts == nil {
		appts = []*domain.Appointment{}
	}

	JSON(w, http.StatusOK, appts)
}

func (h *AdminAppointmentHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req service.AdminCreateAppointmentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	appt, err := h.appointmentService.CreateAdminAppointment(r.Context(), &req)
	if err != nil {
		if errors.Is(err, domain.ErrSlotAlreadyBooked) {
			Error(w, http.StatusConflict, "The selected time slot is no longer available.", "SLOT_ALREADY_BOOKED")
			return
		}
		if errors.Is(err, domain.ErrCustomerNotFound) || errors.Is(err, domain.ErrServiceNotFound) || errors.Is(err, domain.ErrUserNotFound) {
			Error(w, http.StatusNotFound, err.Error(), "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to create appointment.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusCreated, appt)
}

type UpdateStatusRequest struct {
	Status domain.AppointmentStatus `json:"status"`
}

func (h *AdminAppointmentHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid appointment ID.", "BAD_REQUEST")
		return
	}

	var req UpdateStatusRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	appt, err := h.appointmentService.UpdateStatus(r.Context(), id, req.Status)
	if err != nil {
		if errors.Is(err, domain.ErrAppointmentNotFound) {
			Error(w, http.StatusNotFound, "Appointment not found.", "NOT_FOUND")
			return
		}
		if errors.Is(err, domain.ErrInvalidStatus) {
			Error(w, http.StatusBadRequest, "Invalid appointment status.", "INVALID_STATUS")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to update appointment status.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, appt)
}
