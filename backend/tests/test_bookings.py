from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from threading import Barrier
from typing import Any, Protocol
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from backend.api.schemas import MeetingType
from backend.app import create_app
from backend.storage.calendar import CalendarStore


class HttpResponse(Protocol):
    status_code: int

    def json(self) -> Any: ...


def test_booking_confirmation_uses_server_end_and_hides_guest_name() -> None:
    now = datetime(2026, 1, 5, 12, 0, tzinfo=UTC)
    store = CalendarStore(
        [
            MeetingType(
                id="intro-call",
                title="Знакомство",
                description="Первая встреча",
                duration_minutes=30,
            ),
        ]
    )
    client = TestClient(create_app(store, clock=lambda: now))

    response = client.post(
        "/api/bookings",
        json={
            "meetingTypeId": "intro-call",
            "startsAt": "2026-01-06T08:00:00Z",
            "guestName": "  Ada Lovelace  ",
        },
    )

    assert response.status_code == 201
    booking = response.json()
    assert UUID(booking["id"]).version == 4
    assert booking == {
        "id": booking["id"],
        "meetingTypeId": "intro-call",
        "meetingTypeTitle": "Знакомство",
        "startsAt": "2026-01-06T08:00:00Z",
        "endsAt": "2026-01-06T08:30:00Z",
    }
    assert "guestName" not in booking


def test_sequential_cross_type_booking_conflict() -> None:
    client = _create_client()
    first = client.post(
        "/api/bookings",
        json=_booking_request("intro-call", "2026-01-06T08:00:00Z", "Ada"),
    )

    overlapping = client.post(
        "/api/bookings",
        json=_booking_request("follow-up", "2026-01-06T08:30:00Z", "Grace"),
    )

    assert first.status_code == 201
    assert overlapping.status_code == 409
    assert overlapping.json() == {"code": "SLOT_TAKEN"}


def test_adjacent_booking_is_allowed() -> None:
    client = _create_client()
    first = client.post(
        "/api/bookings",
        json=_booking_request("intro-call", "2026-01-06T08:00:00Z", "Ada"),
    )

    adjacent = client.post(
        "/api/bookings",
        json=_booking_request("follow-up", "2026-01-06T09:00:00Z", "Grace"),
    )

    assert first.status_code == 201
    assert adjacent.status_code == 201


def test_booking_removes_overlapping_slots_for_every_type() -> None:
    client = _create_client()
    booking = client.post(
        "/api/bookings",
        json=_booking_request("intro-call", "2026-01-06T09:00:00Z", "Ada"),
    )

    availability = client.get("/api/meeting-types/follow-up/slots")
    starts = [slot["startsAt"] for slot in availability.json()["days"][0]["slots"]]

    assert booking.status_code == 201
    assert "2026-01-06T08:45:00Z" not in starts
    assert "2026-01-06T08:30:00Z" in starts


@pytest.mark.parametrize(
    ("starts_at", "expected_code"),
    [
        ("2026-01-05T08:00:00Z", "OUTSIDE_BOOKING_WINDOW"),
        ("2026-01-20T08:00:00Z", "OUTSIDE_BOOKING_WINDOW"),
        ("2026-01-10T08:00:00Z", "INVALID_SLOT"),
        ("2026-01-06T08:07:00Z", "INVALID_SLOT"),
        ("2026-01-06T15:45:00Z", "INVALID_SLOT"),
    ],
)
def test_booking_rejects_dates_or_slots_outside_calendar_rules(
    starts_at: str,
    expected_code: str,
) -> None:
    response = _create_client().post(
        "/api/bookings",
        json=_booking_request("intro-call", starts_at, "Ada"),
    )

    assert response.status_code == 422
    assert response.json() == {"code": expected_code}


@pytest.mark.parametrize("guest_name", ["", "   ", "x" * 121])
def test_booking_validates_cleaned_guest_name(guest_name: str) -> None:
    response = _create_client().post(
        "/api/bookings",
        json=_booking_request("intro-call", "2026-01-06T08:00:00Z", guest_name),
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_FAILED"
    assert {"field": "guestName", "code": "OUT_OF_RANGE"} in response.json()["fieldErrors"]


@pytest.mark.parametrize(
    "starts_at",
    ["2026-01-06T09:00:00+01:00", "2026-01-06T08:00:00.000Z"],
)
def test_booking_requires_utc_whole_second_timestamp(starts_at: str) -> None:
    response = _create_client().post(
        "/api/bookings",
        json=_booking_request("intro-call", starts_at, "Ada"),
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_FAILED"
    assert {"field": "startsAt", "code": "INVALID_FORMAT"} in response.json()["fieldErrors"]


def test_unknown_meeting_type_cannot_be_booked() -> None:
    response = _create_client().post(
        "/api/bookings",
        json=_booking_request("unknown", "2026-01-06T08:00:00Z", "Ada"),
    )

    assert response.status_code == 404
    assert response.json() == {"code": "MEETING_TYPE_NOT_FOUND"}


def test_outside_window_takes_priority_over_existing_conflict() -> None:
    now: list[datetime] = [datetime(2026, 1, 5, 12, 0, tzinfo=UTC)]
    client = _create_client(clock=lambda: now[0])
    request_body = _booking_request("intro-call", "2026-01-06T08:00:00Z", "Ada")
    first = client.post("/api/bookings", json=request_body)
    now[0] = datetime(2026, 1, 5, 23, 0, tzinfo=UTC)

    repeated = client.post("/api/bookings", json=request_body)

    assert first.status_code == 201
    assert repeated.status_code == 422
    assert repeated.json() == {"code": "OUTSIDE_BOOKING_WINDOW"}


def test_concurrent_cross_type_overlap_creates_exactly_one_booking() -> None:
    app = create_app(
        CalendarStore(_meeting_types()),
        clock=lambda: datetime(2026, 1, 5, 12, 0, tzinfo=UTC),
    )
    clients = [TestClient(app), TestClient(app)]
    barrier = Barrier(2, timeout=5)
    requests = [
        _booking_request("intro-call", "2026-01-06T08:00:00Z", "Ada"),
        _booking_request("follow-up", "2026-01-06T08:30:00Z", "Grace"),
    ]

    def submit(
        client: TestClient,
        request_body: dict[str, str],
    ) -> HttpResponse:
        barrier.wait()
        return client.post("/api/bookings", json=request_body)

    with ThreadPoolExecutor(max_workers=2) as executor:
        responses = list(
            executor.map(submit, clients, requests),
        )

    assert sorted(response.status_code for response in responses) == [201, 409]
    conflict = next(response for response in responses if response.status_code == 409)
    assert conflict.json() == {"code": "SLOT_TAKEN"}


def _create_client(
    clock: Callable[[], datetime] = lambda: datetime(2026, 1, 5, 12, 0, tzinfo=UTC),
) -> TestClient:
    return TestClient(create_app(CalendarStore(_meeting_types()), clock=clock))


def _meeting_types() -> list[MeetingType]:
    return [
        MeetingType(
            id="intro-call",
            title="Знакомство",
            description="Первая встреча",
            duration_minutes=60,
        ),
        MeetingType(
            id="follow-up",
            title="Повторная встреча",
            description="Следующая встреча",
            duration_minutes=30,
        ),
    ]


def _booking_request(
    meeting_type_id: str,
    starts_at: str,
    guest_name: str,
) -> dict[str, str]:
    return {
        "meetingTypeId": meeting_type_id,
        "startsAt": starts_at,
        "guestName": guest_name,
    }
