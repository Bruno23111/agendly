package http

import (
	"net/http"
	"time"

	"agendapro/internal/config"
	"agendapro/internal/http/handler"
	customMiddleware "agendapro/internal/http/middleware"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

type RouterParams struct {
	Config                  *config.Config
	AuthHandler             *handler.AuthHandler
	PublicHandler           *handler.PublicHandler
	AdminAppointmentHandler  *handler.AdminAppointmentHandler
	AdminServiceHandler     *handler.AdminServiceHandler
	AdminCustomerHandler    *handler.AdminCustomerHandler
	AdminProfessionalHandler *handler.AdminProfessionalHandler
	AdminDashboardHandler   *handler.AdminDashboardHandler
}

func NewRouter(p RouterParams) *chi.Mux {
	r := chi.NewRouter()

	// Base Chi Middlewares
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(60 * time.Second))

	// CORS Setup
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   p.Config.CORSAllowedOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	r.Route("/api", func(r chi.Router) {
		// Health Check
		r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
			handler.JSON(w, http.StatusOK, map[string]interface{}{
				"status":    "UP",
				"timestamp": time.Now().UTC(),
			})
		})

		// Auth Endpoints
		r.Route("/auth", func(r chi.Router) {
			r.Post("/login", p.AuthHandler.Login)
			r.Post("/demo-login", p.AuthHandler.DemoLogin)
		})

		// Public Booking Endpoints
		r.Route("/public", func(r chi.Router) {
			r.Get("/services", p.PublicHandler.ListServices)
			r.Get("/professionals", p.PublicHandler.ListProfessionals)
			r.Get("/availability", p.PublicHandler.GetAvailability)
			r.Post("/appointments", p.PublicHandler.CreateAppointment)
		})

		// Protected Admin Endpoints
		r.Group(func(r chi.Router) {
			r.Use(customMiddleware.AuthMiddleware(p.Config))

			r.Route("/admin", func(r chi.Router) {
				// Appointments
				r.Route("/appointments", func(r chi.Router) {
					r.Get("/", p.AdminAppointmentHandler.List)
					r.Post("/", p.AdminAppointmentHandler.Create)
					r.Patch("/{id}/status", p.AdminAppointmentHandler.UpdateStatus)
				})

				// Services
				r.Route("/services", func(r chi.Router) {
					r.Get("/", p.AdminServiceHandler.List)
					r.Post("/", p.AdminServiceHandler.Create)
					r.Put("/{id}", p.AdminServiceHandler.Update)
					r.Delete("/{id}", p.AdminServiceHandler.Delete)
				})

				// Customers
				r.Route("/customers", func(r chi.Router) {
					r.Get("/", p.AdminCustomerHandler.List)
					r.Get("/{id}", p.AdminCustomerHandler.GetByID)
					r.Put("/{id}", p.AdminCustomerHandler.Update)
				})

				// Professionals / Specialists
				r.Route("/professionals", func(r chi.Router) {
					r.Get("/", p.AdminProfessionalHandler.List)
					r.Post("/", p.AdminProfessionalHandler.Create)
					r.Get("/{id}", p.AdminProfessionalHandler.GetByID)
					r.Put("/{id}", p.AdminProfessionalHandler.Update)
					r.Put("/{id}/working-hours", p.AdminProfessionalHandler.UpdateWorkingHours)
				})

				// Dashboard
				r.Route("/dashboard", func(r chi.Router) {
					r.Get("/summary", p.AdminDashboardHandler.GetSummary)
				})
			})
		})
	})

	return r
}
