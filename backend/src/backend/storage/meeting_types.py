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

    def create(self, meeting_type: MeetingType) -> MeetingType:
        with self._lock:
            if any(existing.id == meeting_type.id for existing in self._meeting_types):
                raise MeetingTypeIdTaken
            self._meeting_types.append(meeting_type)
            return meeting_type
