from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from backend.api.schemas import Availability, AvailabilityDay, AvailabilitySlot, MeetingType

BERLIN = ZoneInfo("Europe/Berlin")
WORKDAY_START = time(9)
WORKDAY_END = time(17)
SLOT_INCREMENT = timedelta(minutes=15)


def create_availability(meeting_type: MeetingType, now: datetime) -> Availability:
    first_date = now.astimezone(BERLIN).date() + timedelta(days=1)
    days = [
        _create_day(first_date + timedelta(days=offset), meeting_type.duration_minutes)
        for offset in range(14)
    ]
    return Availability(
        meeting_type_id=meeting_type.id,
        time_zone="Europe/Berlin",
        days=days,
    )


def _create_day(day: date, duration_minutes: int) -> AvailabilityDay:
    slots: list[AvailabilitySlot] = []
    if day.weekday() < 5:
        start = datetime.combine(day, WORKDAY_START, tzinfo=BERLIN)
        close = datetime.combine(day, WORKDAY_END, tzinfo=BERLIN)
        duration = timedelta(minutes=duration_minutes)

        while start + duration <= close:
            slots.append(
                AvailabilitySlot(
                    starts_at=start.astimezone(UTC),
                    ends_at=(start + duration).astimezone(UTC),
                )
            )
            start += SLOT_INCREMENT

    return AvailabilityDay(date=day, slots=slots)
