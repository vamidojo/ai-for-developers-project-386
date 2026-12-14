from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class HealthStatus(BaseModel):
    status: Literal["ok"]


class MeetingType(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str = Field(
        min_length=1,
        max_length=64,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
    )
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=1000)
    duration_minutes: int = Field(alias="durationMinutes", ge=1, le=480)
