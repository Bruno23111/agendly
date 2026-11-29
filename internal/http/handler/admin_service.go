package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"agendapro/internal/domain"
	"agendapro/internal/service"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

type AdminServiceHandler struct {
	serviceService *service.ServiceService
}

func NewAdminServiceHandler(serviceService *service.ServiceService) *AdminServiceHandler {
	return &AdminServiceHandler{serviceService: serviceService}
}

func (h *AdminServiceHandler) List(w http.ResponseWriter, r *http.Request) {
	// Admin sees all services (including inactive and internal ones)
	services, err := h.serviceService.List(r.Context(), false, false)
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list services.", "INTERNAL_ERROR")
		return
	}
	if services == nil {
		services = []*domain.Service{}
	}
	JSON(w, http.StatusOK, services)
}

func (h *AdminServiceHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req service.CreateServiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	svc, err := h.serviceService.Create(r.Context(), &req)
	if err != nil {
		if errors.Is(err, domain.ErrBadRequest) {
			Error(w, http.StatusBadRequest, "Invalid service parameters.", "BAD_REQUEST")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to create service.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusCreated, svc)
}

func (h *AdminServiceHandler) Update(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid service ID.", "BAD_REQUEST")
		return
	}

	var req service.UpdateServiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	svc, err := h.serviceService.Update(r.Context(), id, &req)
	if err != nil {
		if errors.Is(err, domain.ErrServiceNotFound) {
			Error(w, http.StatusNotFound, "Service not found.", "NOT_FOUND")
			return
		}
		if errors.Is(err, domain.ErrBadRequest) {
			Error(w, http.StatusBadRequest, "Invalid service parameters.", "BAD_REQUEST")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to update service.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, svc)
}

func (h *AdminServiceHandler) Delete(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid service ID.", "BAD_REQUEST")
		return
	}

	if err := h.serviceService.Delete(r.Context(), id); err != nil {
		if errors.Is(err, domain.ErrServiceNotFound) {
			Error(w, http.StatusNotFound, "Service not found.", "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to delete service.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, map[string]string{"message": "Service deleted successfully."})
}
