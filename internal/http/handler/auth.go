package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"agendapro/internal/domain"
	"agendapro/internal/service"
)

type AuthHandler struct {
	authService *service.AuthService
}

func NewAuthHandler(authService *service.AuthService) *AuthHandler {
	return &AuthHandler{authService: authService}
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid JSON payload.", "INVALID_JSON")
		return
	}

	res, err := h.authService.Login(r.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidCredentials) {
			Error(w, http.StatusUnauthorized, "Invalid email or password.", "INVALID_CREDENTIALS")
			return
		}
		if errors.Is(err, domain.ErrBadRequest) {
			Error(w, http.StatusBadRequest, "Email and password are required.", "BAD_REQUEST")
			return
		}
		Error(w, http.StatusInternalServerError, "Internal authentication error.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, res)
}

func (h *AuthHandler) DemoLogin(w http.ResponseWriter, r *http.Request) {
	res, err := h.authService.DemoLogin(r.Context())
	if err != nil {
		if errors.Is(err, domain.ErrInvalidCredentials) {
			Error(w, http.StatusUnauthorized, "Credenciais de demonstração inválidas.", "INVALID_CREDENTIALS")
			return
		}
		Error(w, http.StatusInternalServerError, "Falha ao autenticar usuário demo: "+err.Error(), "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, res)
}
