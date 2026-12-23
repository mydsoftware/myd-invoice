.PHONY: up down logs test lint migrate revision

up:
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

test:
	python -m pytest

lint:
	ruff check backend

migrate:
	alembic upgrade head

revision:
	alembic revision --autogenerate -m "$(message)"
