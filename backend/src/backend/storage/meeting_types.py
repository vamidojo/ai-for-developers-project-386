from threading import RLock

from backend.api.schemas import MeetingType


class MeetingTypeIdTaken(Exception):
    pass


class MeetingTypeStore:
    def __init__(self, meeting_types: list[MeetingType] | None = None) -> None:
        self._meeting_types = list(meeting_types or [])
        self._lock = RLock()

    def list(self) -> list[MeetingType]:
        with self._lock:
            return self._meeting_types.copy()

    def get(self, meeting_type_id: str) -> MeetingType | None:
        with self._lock:
            return next(
                (
                    meeting_type
                    for meeting_type in self._meeting_types
                    if meeting_type.id == meeting_type_id
                ),
                None,
            )

    def create(self, meeting_type: MeetingType) -> MeetingType:
        with self._lock:
            if any(existing.id == meeting_type.id for existing in self._meeting_types):
                raise MeetingTypeIdTaken
            self._meeting_types.append(meeting_type)
            return meeting_type
