from typing import cast

from fastapi import APIRouter, Request, Response

from backend.api.errors import ApiError
from backend.api.schemas import MeetingType
from backend.storage.meeting_types import MeetingTypeIdTaken, MeetingTypeStore

router = APIRouter()


@router.get("/meeting-types", response_model=list[MeetingType])
def get_meeting_types(request: Request, response: Response) -> list[MeetingType]:
    response.headers["Cache-Control"] = "no-store"
    store = cast(MeetingTypeStore, request.app.state.meeting_type_store)
    return store.list()


@router.post("/meeting-types", response_model=MeetingType, status_code=201)
def create_meeting_type(body: MeetingType, request: Request) -> MeetingType:
    store = cast(MeetingTypeStore, request.app.state.meeting_type_store)
    try:
        return store.create(body)
    except MeetingTypeIdTaken as error:
        raise ApiError(
            status_code=409,
            code="MEETING_TYPE_ID_TAKEN",
            field_errors=[{"field": "id", "code": "ALREADY_EXISTS"}],
        ) from error
