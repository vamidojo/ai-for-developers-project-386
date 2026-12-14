import "@typespec/http";
import "@typespec/openapi";

using TypeSpec.Http;
using TypeSpec.OpenAPI;

@service(#{ title: "Календарь звонков" })
@server("/api", "Префикс API: совпадает с прокси Vite и маршрутами бекенда")
namespace CallCalendar;

model HealthStatus {
  status: "ok";
}

model MeetingType {
  @minLength(1)
  @maxLength(64)
  @pattern("^[a-z0-9]+(?:-[a-z0-9]+)*$")
  id: string;

  @minLength(1)
  @maxLength(120)
  @pattern(".*\\S.*")
  title: string;

  @minLength(1)
  @maxLength(1000)
  @pattern(".*\\S.*")
  description: string;

  @minValue(1)
  @maxValue(480)
  durationMinutes: int32;
}

enum ApiErrorCode {
  MALFORMED_JSON,
  VALIDATION_FAILED,
  MEETING_TYPE_ID_TAKEN,
  MEETING_TYPE_NOT_FOUND,
  INTERNAL_ERROR,
}

enum FieldErrorCode {
  REQUIRED,
  INVALID_FORMAT,
  OUT_OF_RANGE,
  ALREADY_EXISTS,
}

model FieldError {
  field: string;
  code: FieldErrorCode;
}

model ApiError {
  code: ApiErrorCode;
  fieldErrors?: FieldError[];
}

model AvailabilitySlot {
  @doc("Начало интервала в UTC.")
  startsAt: utcDateTime;

  @doc("Конец интервала в UTC.")
  endsAt: utcDateTime;
}

model AvailabilityDay {
  @doc("Локальная календарная дата в Europe/Berlin.")
  date: plainDate;

  @doc("Свободные интервалы на эту дату.")
  slots: AvailabilitySlot[];
}

model Availability {
  @doc("Идентификатор выбранного типа встречи.")
  meetingTypeId: string;

  @pattern("^Europe/Berlin$")
  @doc("Часовой пояс календаря.")
  timeZone: string;

  @doc("Даты окна бронирования в порядке возрастания.")
  days: AvailabilityDay[];
}

@doc("Проверка того, что приложение поднято и отвечает.")
@route("/health")
@get
@operationId("getHealth")
op getHealth(): HealthStatus;

@doc("Список типов встреч в порядке создания.")
@route("/meeting-types")
@get
@operationId("getMeetingTypes")
op getMeetingTypes(): MeetingType[];

@doc("Создание типа встречи владельцем.")
@route("/meeting-types")
@post
@operationId("createMeetingType")
op createMeetingType(@doc("Поля создаваемого типа встречи.") @body body: MeetingType): {
  @statusCode statusCode: 201;
  @body body: MeetingType;
} | {
  @statusCode statusCode: 400;
  @body body: ApiError;
} | {
  @statusCode statusCode: 409;
  @body body: ApiError;
} | {
  @statusCode statusCode: 422;
  @body body: ApiError;
} | {
  @statusCode statusCode: 500;
  @body body: ApiError;
};

@doc("Доступные даты и слоты для выбранного типа встречи.")
@route("/meeting-types/{meetingTypeId}/slots")
@get
@operationId("getMeetingTypeSlots")
op getMeetingTypeSlots(
  @path
  @doc("Идентификатор типа встречи.")
  @minLength(1)
  @maxLength(64)
  @pattern("^[a-z0-9]+(?:-[a-z0-9]+)*$")
  meetingTypeId: string,
): {
  @statusCode statusCode: 200;
  @body body: Availability;
} | {
  @statusCode statusCode: 404;
  @body body: ApiError;
} | {
  @statusCode statusCode: 422;
  @body body: ApiError;
};
