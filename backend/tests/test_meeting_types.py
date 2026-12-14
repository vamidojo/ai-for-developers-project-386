from fastapi.testclient import TestClient

from backend.api.schemas import MeetingType
from backend.app import create_app
from backend.storage.meeting_types import MeetingTypeStore


def test_meeting_type_catalog_is_empty_and_not_cached() -> None:
    client = TestClient(create_app())

    response = client.get("/api/meeting-types")

    assert response.status_code == 200
    assert response.json() == []
    assert response.headers["cache-control"] == "no-store"


def test_meeting_type_catalog_preserves_order_and_is_isolated() -> None:
    meeting_types = [
        MeetingType(
            id="consultation",
            title="Консультация",
            description="Обсуждение задачи",
            duration_minutes=30,
        ),
        MeetingType(
            id="planning",
            title="Планирование",
            description="Планирование проекта",
            duration_minutes=60,
        ),
    ]
    client = TestClient(create_app(MeetingTypeStore(meeting_types)))
    isolated_client = TestClient(create_app())

    response = client.get("/api/meeting-types")

    assert response.status_code == 200
    assert response.json() == [
        {
            "id": "consultation",
            "title": "Консультация",
            "description": "Обсуждение задачи",
            "durationMinutes": 30,
        },
        {
            "id": "planning",
            "title": "Планирование",
            "description": "Планирование проекта",
            "durationMinutes": 60,
        },
    ]
    assert isolated_client.get("/api/meeting-types").json() == []
