from collections.abc import Callable
from datetime import datetime
from typing import Annotated, cast

from fastapi import APIRouter, Path, Request, Response

from backend.api.errors import ApiError
from backend.api.schemas import Availability, MeetingType
from backend.application.availability import create_availability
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


@router.get(
    "/meeting-types/{meetingTypeId}/slots",
    response_model=Availability,
)
def get_meeting_type_slots(
    meeting_type_id: Annotated[
        str,
        Path(
            alias="meetingTypeId",
            min_length=1,
            max_length=64,
            pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
        ),
    ],
    request: Request,
    response: Response,
) -> Availability:
    response.headers["Cache-Control"] = "no-store"
    store = cast(MeetingTypeStore, request.app.state.meeting_type_store)
    meeting_type = store.get(meeting_type_id)
    if meeting_type is None:
        raise ApiError(status_code=404, code="MEETING_TYPE_NOT_FOUND")

    clock = cast(Callable[[], datetime], request.app.state.clock)
    return create_availability(meeting_type, clock())
