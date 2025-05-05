.PHONY: backend frontend

backend:
	@echo "Starting backend..."
	@cd website && \
	cmd /C "venv\\Scripts\\activate && uvicorn app.main:app --reload"

frontend:
	@echo "Starting frontend..."
	@cd website/frontend/app && \
	npm run dev
