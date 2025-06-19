.PHONY: backend frontend

backend:
	@echo "Starting backend..."
	@. ./venv/bin/activate && \
	cd website && \
	uvicorn app.main:app --reload

frontend:
	@echo "Starting frontend..."
	@cd website/frontend/app && \
	npm run dev
