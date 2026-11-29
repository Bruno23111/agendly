package config

import (
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Port               string
	Env                string
	DatabaseURL        string
	JWTSecret          string
	JWTExpirationHours int
	BusinessTimezone   string
	Location           *time.Location
	CORSAllowedOrigins []string
}

func Load() *Config {
	port := getEnv("PORT", "8080")
	env := getEnv("ENV", "development")
	dbURL := getEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/agendapro?sslmode=disable")
	jwtSecret := getEnv("JWT_SECRET", "agenda-pro-super-secret-jwt-key-2026")
	jwtExpHours, _ := strconv.Atoi(getEnv("JWT_EXPIRATION_HOURS", "24"))
	if jwtExpHours <= 0 {
		jwtExpHours = 24
	}
	bizTz := getEnv("BUSINESS_TIMEZONE", "America/Sao_Paulo")
	loc, err := time.LoadLocation(bizTz)
	if err != nil {
		loc = time.FixedZone("America/Sao_Paulo", -3*60*60)
	}

	corsOriginsStr := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:4200,http://127.0.0.1:4200")
	var corsOrigins []string
	for _, o := range strings.Split(corsOriginsStr, ",") {
		o = strings.TrimSpace(o)
		if o != "" {
			corsOrigins = append(corsOrigins, o)
		}
	}

	return &Config{
		Port:               port,
		Env:                env,
		DatabaseURL:        dbURL,
		JWTSecret:          jwtSecret,
		JWTExpirationHours: jwtExpHours,
		BusinessTimezone:   bizTz,
		Location:           loc,
		CORSAllowedOrigins: corsOrigins,
	}
}

func getEnv(key, defaultVal string) string {
	val, ok := os.LookupEnv(key)
	if !ok || strings.TrimSpace(val) == "" {
		return defaultVal
	}
	return val
}
