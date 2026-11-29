package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"agendapro/internal/config"
	httpTransport "agendapro/internal/http"
	"agendapro/internal/http/handler"
	"agendapro/internal/repository/postgres"
	"agendapro/internal/service"
	"agendapro/seed"

	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	log.Println("Starting AgendaPro API service...")

	cfg := config.Load()

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// 1. Initialize PostgreSQL Connection Pool
	poolConfig, err := pgxpool.ParseConfig(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("Invalid DATABASE_URL: %v", err)
	}
	poolConfig.MaxConns = 25
	poolConfig.MinConns = 5
	poolConfig.MaxConnLifetime = 1 * time.Hour
	poolConfig.MaxConnIdleTime = 30 * time.Minute

	dbPool, err := pgxpool.NewWithConfig(ctx, poolConfig)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer dbPool.Close()

	// Ping database
	pingCtx, pingCancel := context.WithTimeout(ctx, 5*time.Second)
	defer pingCancel()
	if err := dbPool.Ping(pingCtx); err != nil {
		log.Printf("Warning: Database ping failed (%v). Continuing startup...", err)
	} else {
		log.Println("Connected to PostgreSQL successfully.")
	}

	// 2. Automated Migrations
	migrationsPath := os.Getenv("MIGRATIONS_DIR")
	if migrationsPath == "" {
		// Look for migrations relative to current working directory or binary
		if _, err := os.Stat("migrations"); err == nil {
			migrationsPath = "migrations"
		} else if _, err := os.Stat("../migrations"); err == nil {
			migrationsPath = "../migrations"
		} else {
			migrationsPath = filepath.Join(".", "migrations")
		}
	}

	if err := postgres.RunMigrations(ctx, dbPool, migrationsPath); err != nil {
		log.Printf("Migration warning: %v", err)
	}

	// 3. Automated Idempotent Seeder
	if err := seed.Seed(ctx, dbPool, cfg.Location); err != nil {
		log.Printf("Seed warning: %v", err)
	}

	// 4. Initialize Dependency Injection
	txManager := postgres.NewTxManager(dbPool)
	userRepo := postgres.NewUserRepo(dbPool)
	serviceRepo := postgres.NewServiceRepo(dbPool)
	workingHoursRepo := postgres.NewWorkingHoursRepo(dbPool)
	customerRepo := postgres.NewCustomerRepo(dbPool)
	appointmentRepo := postgres.NewAppointmentRepo(dbPool)

	authService := service.NewAuthService(userRepo, cfg)
	serviceService := service.NewServiceService(serviceRepo)
	customerService := service.NewCustomerService(customerRepo)
	availabilityService := service.NewAvailabilityService(userRepo, serviceRepo, workingHoursRepo, appointmentRepo, cfg)
	appointmentService := service.NewAppointmentService(appointmentRepo, customerRepo, serviceRepo, userRepo, txManager, cfg)
	dashboardService := service.NewDashboardService(appointmentRepo, cfg)

	authHandler := handler.NewAuthHandler(authService)
	publicHandler := handler.NewPublicHandler(serviceService, userRepo, availabilityService, appointmentService)
	adminAppointmentHandler := handler.NewAdminAppointmentHandler(appointmentService, cfg)
	adminServiceHandler := handler.NewAdminServiceHandler(serviceService)
	adminCustomerHandler := handler.NewAdminCustomerHandler(customerService, appointmentService)
	adminProfessionalHandler := handler.NewAdminProfessionalHandler(userRepo, workingHoursRepo, appointmentRepo)
	adminDashboardHandler := handler.NewAdminDashboardHandler(dashboardService)

	router := httpTransport.NewRouter(httpTransport.RouterParams{
		Config:                   cfg,
		AuthHandler:              authHandler,
		PublicHandler:            publicHandler,
		AdminAppointmentHandler:  adminAppointmentHandler,
		AdminServiceHandler:      adminServiceHandler,
		AdminCustomerHandler:     adminCustomerHandler,
		AdminProfessionalHandler: adminProfessionalHandler,
		AdminDashboardHandler:    adminDashboardHandler,
	})

	server := &http.Server{
		Addr:         fmt.Sprintf(":%s", cfg.Port),
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// 5. Graceful Server Lifecycle
	go func() {
		log.Printf("AgendaPro HTTP server listening on port %s (env: %s, tz: %s)", cfg.Port, cfg.Env, cfg.BusinessTimezone)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("HTTP server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down AgendaPro server...")

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()

	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("Server shutdown failed: %v", err)
	}

	log.Println("AgendaPro server exited cleanly.")
}
