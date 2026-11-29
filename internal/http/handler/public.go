package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"agendapro/internal/domain"
	"agendapro/internal/repository"
	"agendapro/internal/service"

	"github.com/google/uuid"
)

type PublicHandler struct {
	serviceService      *service.ServiceService
	userRepo            repository.UserRepository
	availabilityService *service.AvailabilityService
	appointmentService  *service.AppointmentService
}

func NewPublicHandler(
	serviceService *service.ServiceService,
	userRepo repository.UserRepository,
	availabilityService *service.AvailabilityService,
	appointmentService *service.AppointmentService,
) *PublicHandler {
	return &PublicHandler{
		serviceService:      serviceService,
		userRepo:            userRepo,
		availabilityService: availabilityService,
		appointmentService:  appointmentService,
	}
}

func (h *PublicHandler) ListServices(w http.ResponseWriter, r *http.Request) {
	services, err := h.serviceService.List(r.Context(), true, true)
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list public services.", "INTERNAL_ERROR")
		return
	}
	JSON(w, http.StatusOK, services)
}

func (h *PublicHandler) ListProfessionals(w http.ResponseWriter, r *http.Request) {
	var serviceID *uuid.UUID
	if sIDStr := r.URL.Query().Get("serviceId"); sIDStr != "" {
		parsed, err := uuid.Parse(sIDStr)
		if err == nil {
			serviceID = &parsed
		}
	}

	professionals, err := h.userRepo.ListProfessionals(r.Context(), serviceID)
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list professionals.", "INTERNAL_ERROR")
		return
	}
	JSON(w, http.StatusOK, professionals)
}

func (h *PublicHandler) GetAvailability(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	profIDStr := q.Get("professionalId")
	svcIDStr := q.Get("serviceId")
	dateStr := q.Get("date")

	if profIDStr == "" || svcIDStr == "" || dateStr == "" {
		Error(w, http.StatusBadRequest, "Missing required query parameters: professionalId, serviceId, date.", "BAD_REQUEST")
		return
	}

	profID, err := uuid.Parse(profIDStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid professionalId format.", "BAD_REQUEST")
		return
	}

	svcID, err := uuid.Parse(svcIDStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid serviceId format.", "BAD_REQUEST")
		return
	}

	availability, err := h.availabilityService.GetAvailability(r.Context(), profID, svcID, dateStr)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidDate) {
			Error(w, http.StatusBadRequest, "Invalid date format. Expected YYYY-MM-DD.", "INVALID_DATE")
			return
		}
		if errors.Is(err, domain.ErrServiceNotFound) {
			Error(w, http.StatusNotFound, "Service not found.", "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to compute availability.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, availability)
}

func (h *PublicHandler) CreateAppointment(w http.ResponseWriter, r *http.Request) {
	var req service.PublicBookingRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	res, err := h.appointmentService.CreatePublicBooking(r.Context(), &req)
	if err != nil {
		if errors.Is(err, domain.ErrSlotAlreadyBooked) {
			Error(w, http.StatusConflict, "The selected time slot is no longer available. Please select another slot.", "SLOT_ALREADY_BOOKED")
			return
		}
		if errors.Is(err, domain.ErrInvalidPhone) {
			Error(w, http.StatusBadRequest, "Invalid WhatsApp phone number format.", "INVALID_PHONE")
			return
		}
		if errors.Is(err, domain.ErrServiceNotFound) {
			Error(w, http.StatusNotFound, "Service not found or not available for public booking.", "NOT_FOUND")
			return
		}
		if errors.Is(err, domain.ErrUserNotFound) {
			Error(w, http.StatusNotFound, "Professional not found.", "NOT_FOUND")
			return
		}
		if errors.Is(err, domain.ErrBadRequest) {
			Error(w, http.StatusBadRequest, "Missing required booking customer fields.", "BAD_REQUEST")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to create appointment.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusCreated, res)
}
