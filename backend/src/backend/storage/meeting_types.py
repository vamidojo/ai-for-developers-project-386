from backend.api.schemas import MeetingType


class MeetingTypeStore:
    def __init__(self, meeting_types: list[MeetingType] | None = None) -> None:
        self._meeting_types = list(meeting_types or [])

    def list(self) -> list[MeetingType]:
        return self._meeting_types.copy()
