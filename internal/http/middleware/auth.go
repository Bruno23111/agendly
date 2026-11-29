package middleware

import (
	"context"
	"errors"
	"net/http"
	"strings"

	"agendapro/internal/config"
	"agendapro/internal/domain"
	"agendapro/internal/http/handler"
	"agendapro/internal/service"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type contextKey string

const (
	UserClaimsKey contextKey = "user_claims"
)

func AuthMiddleware(cfg *config.Config) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
				handler.Error(w, http.StatusUnauthorized, "Missing or invalid Authorization header.", "UNAUTHORIZED")
				return
			}

			tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
			token, err := jwt.ParseWithClaims(tokenStr, &service.CustomClaims{}, func(token *jwt.Token) (interface{}, error) {
				if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
					return nil, errors.New("unexpected signing method")
				}
				return []byte(cfg.JWTSecret), nil
			})

			if err != nil || !token.Valid {
				handler.Error(w, http.StatusUnauthorized, "Invalid or expired token.", "UNAUTHORIZED")
				return
			}

			claims, ok := token.Claims.(*service.CustomClaims)
			if !ok {
				handler.Error(w, http.StatusUnauthorized, "Invalid token claims.", "UNAUTHORIZED")
				return
			}

			ctx := context.WithValue(r.Context(), UserClaimsKey, claims)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func GetClaims(ctx context.Context) *service.CustomClaims {
	claims, ok := ctx.Value(UserClaimsKey).(*service.CustomClaims)
	if !ok {
		return nil
	}
	return claims
}

func RequireRole(role domain.UserRole) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			claims := GetClaims(r.Context())
			if claims == nil || claims.Role != role {
				handler.Error(w, http.StatusForbidden, "Forbidden: insufficient permissions.", "FORBIDDEN")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func GetUserIDFromContext(ctx context.Context) (uuid.UUID, error) {
	claims := GetClaims(ctx)
	if claims == nil {
		return uuid.Nil, errors.New("no claims in context")
	}
	return uuid.Parse(claims.UserID)
}
