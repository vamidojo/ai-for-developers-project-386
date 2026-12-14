from fastapi import FastAPI

from backend.api.errors import register_error_handlers
from backend.api.health import router as health_router
from backend.api.meeting_types import router as meeting_types_router
from backend.storage.meeting_types import MeetingTypeStore

API_PREFIX = "/api"


def create_app(meeting_type_store: MeetingTypeStore | None = None) -> FastAPI:
    app = FastAPI(title="Календарь звонков")
    app.state.meeting_type_store = meeting_type_store or MeetingTypeStore()
    register_error_handlers(app)
    app.include_router(health_router, prefix=API_PREFIX)
    app.include_router(meeting_types_router, prefix=API_PREFIX)
    return app
