.PHONY: up down build logs seed migrate backend-shell frontend-shell

# ─── Docker Compose ──────────────────────────────────────────────────────────

up:
	docker-compose up --build -d

down:
	docker-compose down

build:
	docker-compose build

logs:
	docker-compose logs -f

# ─── Local dev (without Docker) ──────────────────────────────────────────────

# Start backend locally (requires PostgreSQL on localhost:5432)
backend-dev:
	cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Start frontend locally
frontend-dev:
	cd frontend && npm run dev

# Install frontend dependencies
frontend-install:
	cd frontend && npm install

# ─── Database ────────────────────────────────────────────────────────────────

# Run Alembic migrations (sync, requires DATABASE_URL_SYNC in env)
migrate:
	cd backend && alembic upgrade head

migrate-down:
	cd backend && alembic downgrade -1

# Seed framework data via API (backend must be running)
seed:
	curl -s -X POST http://localhost:8000/api/seed | python3 -m json.tool

seed-iso27001:
	curl -s -X POST http://localhost:8000/api/seed/ISO27001 | python3 -m json.tool

seed-soc2:
	curl -s -X POST http://localhost:8000/api/seed/SOC2 | python3 -m json.tool

# ─── Shells ──────────────────────────────────────────────────────────────────

backend-shell:
	docker-compose exec backend bash

frontend-shell:
	docker-compose exec frontend sh

# ─── Quick start ─────────────────────────────────────────────────────────────

# One-command: start everything + seed data
init: up
	@echo "Waiting for backend to be ready..."
	@sleep 5
	@curl -s -X POST http://localhost:8000/api/seed | python3 -m json.tool
	@echo ""
	@echo "✅ Platform ready!"
	@echo "   Frontend: http://localhost:5173"
	@echo "   Backend:  http://localhost:8000"
	@echo "   API Docs: http://localhost:8000/docs"
