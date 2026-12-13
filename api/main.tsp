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

@doc("Проверка того, что приложение поднято и отвечает.")
@route("/health")
@get
@operationId("getHealth")
op getHealth(): HealthStatus;
