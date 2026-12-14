from typing import cast

from fastapi import APIRouter, Request, Response

from backend.api.schemas import MeetingType
from backend.storage.meeting_types import MeetingTypeStore

router = APIRouter()


@router.get("/meeting-types", response_model=list[MeetingType])
def get_meeting_types(request: Request, response: Response) -> list[MeetingType]:
    response.headers["Cache-Control"] = "no-store"
    store = cast(MeetingTypeStore, request.app.state.meeting_type_store)
    return store.list()
