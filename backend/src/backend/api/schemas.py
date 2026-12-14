from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ECMASCRIPT_TRIM_CHARACTERS = (
    "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005"
    "\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
)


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
    duration_minutes: int = Field(alias="durationMinutes", ge=1, le=480, strict=True)

    @field_validator("title", "description", mode="before")
    @classmethod
    def require_non_whitespace_text(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip(ECMASCRIPT_TRIM_CHARACTERS):
            raise ValueError("Text must contain a non-whitespace character")
        return value

    @field_validator("title", "description")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip(ECMASCRIPT_TRIM_CHARACTERS)
