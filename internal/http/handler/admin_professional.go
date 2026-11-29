package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"agendapro/internal/domain"
	"agendapro/internal/repository"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type AdminProfessionalHandler struct {
	userRepo         repository.UserRepository
	workingHoursRepo repository.WorkingHoursRepository
	appointmentRepo  repository.AppointmentRepository
}

func NewAdminProfessionalHandler(
	userRepo repository.UserRepository,
	workingHoursRepo repository.WorkingHoursRepository,
	appointmentRepo repository.AppointmentRepository,
) *AdminProfessionalHandler {
	return &AdminProfessionalHandler{
		userRepo:         userRepo,
		workingHoursRepo: workingHoursRepo,
		appointmentRepo:  appointmentRepo,
	}
}

type ProfessionalSummary struct {
	ID                 uuid.UUID `json:"id"`
	Name               string    `json:"name"`
	Email              string    `json:"email"`
	Phone              *string   `json:"phone,omitempty"`
	AvatarURL          *string   `json:"avatarUrl,omitempty"`
	IsActive           bool      `json:"isActive"`
	TotalAppointments  int       `json:"totalAppointments"`
	ActiveAppointments int       `json:"activeAppointments"`
	CreatedAt          string    `json:"createdAt"`
}

func (h *AdminProfessionalHandler) List(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	search := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("search")))

	profs, err := h.userRepo.ListProfessionals(ctx, nil)
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list professionals.", "INTERNAL_ERROR")
		return
	}

	var results []ProfessionalSummary
	for _, p := range profs {
		if search != "" {
			nameMatch := strings.Contains(strings.ToLower(p.Name), search)
			emailMatch := strings.Contains(strings.ToLower(p.Email), search)
			phoneMatch := p.Phone != nil && strings.Contains(strings.ToLower(*p.Phone), search)
			if !nameMatch && !emailMatch && !phoneMatch {
				continue
			}
		}

		appts, _ := h.appointmentRepo.List(ctx, repository.AppointmentFilter{
			ProfessionalID: &p.ID,
		})

		total := len(appts)
		active := 0
		for _, a := range appts {
			if a.Status == domain.StatusConfirmed || a.Status == domain.StatusPending {
				active++
			}
		}

		results = append(results, ProfessionalSummary{
			ID:                 p.ID,
			Name:               p.Name,
			Email:              p.Email,
			Phone:              p.Phone,
			AvatarURL:          p.AvatarURL,
			IsActive:           p.IsActive,
			TotalAppointments:  total,
			ActiveAppointments: active,
			CreatedAt:          p.CreatedAt.Format("2006-01-02T15:04:05Z07:00"),
		})
	}

	JSON(w, http.StatusOK, results)
}

type ProfessionalDetailResponse struct {
	Professional *domain.User           `json:"professional"`
	WorkingHours []*domain.WorkingHours `json:"workingHours"`
	Appointments []*domain.Appointment  `json:"appointments"`
}

func (h *AdminProfessionalHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid professional ID.", "BAD_REQUEST")
		return
	}

	ctx := r.Context()
	user, err := h.userRepo.GetByID(ctx, id)
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			Error(w, http.StatusNotFound, "Professional not found.", "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to get professional.", "INTERNAL_ERROR")
		return
	}

	whList, _ := h.workingHoursRepo.ListByUser(ctx, id)
	appts, _ := h.appointmentRepo.List(ctx, repository.AppointmentFilter{
		ProfessionalID: &id,
	})

	JSON(w, http.StatusOK, ProfessionalDetailResponse{
		Professional: user,
		WorkingHours: whList,
		Appointments: appts,
	})
}

type CreateProfessionalRequest struct {
	Name      string  `json:"name"`
	Email     string  `json:"email"`
	Phone     *string `json:"phone,omitempty"`
	AvatarURL *string `json:"avatarUrl,omitempty"`
}

func (h *AdminProfessionalHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req CreateProfessionalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid request body.", "BAD_REQUEST")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	req.Email = strings.TrimSpace(req.Email)
	if req.Name == "" || req.Email == "" {
		Error(w, http.StatusBadRequest, "Name and email are required.", "VALIDATION_FAILED")
		return
	}

	ctx := r.Context()
	// Check if email already taken
	existing, _ := h.userRepo.GetByEmail(ctx, req.Email)
	if existing != nil {
		Error(w, http.StatusConflict, "Email is already registered.", "CONFLICT")
		return
	}

	// Default hash for professional (e.g. initial temp password)
	hashBytes, _ := bcrypt.GenerateFromPassword([]byte("Especialista@123"), bcrypt.DefaultCost)

	user := &domain.User{
		Name:         req.Name,
		Email:        req.Email,
		Phone:        req.Phone,
		AvatarURL:    req.AvatarURL,
		Role:         domain.RoleProfessional,
		PasswordHash: string(hashBytes),
		IsActive:     true,
	}

	if err := h.userRepo.Create(ctx, user); err != nil {
		Error(w, http.StatusInternalServerError, "Failed to create professional.", "INTERNAL_ERROR")
		return
	}

	// Seed standard working hours: Monday to Friday (1..5) from 08:00 to 18:00
	lunchStart := "12:00"
	lunchEnd := "13:00"
	for d := 1; d <= 5; d++ {
		_ = h.workingHoursRepo.Upsert(ctx, &domain.WorkingHours{
			UserID:     user.ID,
			DayOfWeek:  domain.DayOfWeek(d),
			StartTime:  "08:00",
			EndTime:    "18:00",
			LunchStart: &lunchStart,
			LunchEnd:   &lunchEnd,
			IsActive:   true,
		})
	}

	JSON(w, http.StatusCreated, user)
}

type UpdateProfessionalRequest struct {
	Name      string  `json:"name"`
	Email     string  `json:"email"`
	Phone     *string `json:"phone,omitempty"`
	AvatarURL *string `json:"avatarUrl,omitempty"`
	IsActive  bool    `json:"isActive"`
}

func (h *AdminProfessionalHandler) Update(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid professional ID.", "BAD_REQUEST")
		return
	}

	var req UpdateProfessionalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid request body.", "BAD_REQUEST")
		return
	}

	ctx := r.Context()
	user, err := h.userRepo.GetByID(ctx, id)
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			Error(w, http.StatusNotFound, "Professional not found.", "NOT_FOUND")
			return
		}
		Error(w, http.StatusInternalServerError, "Failed to get professional.", "INTERNAL_ERROR")
		return
	}

	user.Name = strings.TrimSpace(req.Name)
	user.Email = strings.TrimSpace(req.Email)
	user.Phone = req.Phone
	user.AvatarURL = req.AvatarURL
	user.IsActive = req.IsActive

	if err := h.userRepo.Update(ctx, user); err != nil {
		Error(w, http.StatusInternalServerError, "Failed to update professional.", "INTERNAL_ERROR")
		return
	}

	JSON(w, http.StatusOK, user)
}

type WorkingHoursInput struct {
	DayOfWeek  int     `json:"dayOfWeek"`
	StartTime  string  `json:"startTime"`
	EndTime    string  `json:"endTime"`
	LunchStart *string `json:"lunchStart,omitempty"`
	LunchEnd   *string `json:"lunchEnd,omitempty"`
	IsActive   bool    `json:"isActive"`
}

func (h *AdminProfessionalHandler) UpdateWorkingHours(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		Error(w, http.StatusBadRequest, "Invalid professional ID.", "BAD_REQUEST")
		return
	}

	var inputs []WorkingHoursInput
	if err := json.NewDecoder(r.Body).Decode(&inputs); err != nil {
		Error(w, http.StatusBadRequest, "Invalid request body.", "BAD_REQUEST")
		return
	}

	ctx := r.Context()
	for _, item := range inputs {
		wh := &domain.WorkingHours{
			UserID:     id,
			DayOfWeek:  domain.DayOfWeek(item.DayOfWeek),
			StartTime:  item.StartTime,
			EndTime:    item.EndTime,
			LunchStart: item.LunchStart,
			LunchEnd:   item.LunchEnd,
			IsActive:   item.IsActive,
		}
		if err := h.workingHoursRepo.Upsert(ctx, wh); err != nil {
			Error(w, http.StatusInternalServerError, "Failed to update working hours.", "INTERNAL_ERROR")
			return
		}
	}

	JSON(w, http.StatusOK, map[string]string{"message": "Working hours updated successfully."})
}
