.PHONY: all test build build-backend build-frontend docker-up docker-down run-backend run-frontend clean

all: test build

test:
	@echo "==> Running Go unit tests..."
	.tools/run-go.sh test -v ./internal/service

build-backend:
	@echo "==> Building Go backend binary..."
	.tools/run-go.sh build -o ./bin/api ./cmd/api

build-frontend:
	@echo "==> Building Angular frontend..."
	cd frontend && HOME=/tmp NG_CLI_ANALYTICS=false npm run build

build: build-backend build-frontend

docker-up:
	@echo "==> Starting AgendaPro stack via Docker Compose..."
	docker compose up --build -d

docker-down:
	@echo "==> Stopping AgendaPro stack..."
	docker compose down -v

run-backend:
	@echo "==> Starting Go API server..."
	.tools/run-go.sh run ./cmd/api

run-frontend:
	@echo "==> Starting Angular dev server..."
	cd frontend && npm start

clean:
	@echo "==> Cleaning build artifacts..."
	rm -rf bin/ frontend/dist/
