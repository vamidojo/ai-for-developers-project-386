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
