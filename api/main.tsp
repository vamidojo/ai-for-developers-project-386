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
  title: string;

  @minLength(1)
  @maxLength(1000)
  description: string;

  @minValue(1)
  @maxValue(480)
  durationMinutes: int32;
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
