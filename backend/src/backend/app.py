from fastapi import FastAPI

from backend.api.health import router as health_router

API_PREFIX = "/api"


def create_app() -> FastAPI:
    app = FastAPI(title="Календарь звонков")
    app.include_router(health_router, prefix=API_PREFIX)
    return app
