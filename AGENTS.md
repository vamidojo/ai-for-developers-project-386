# Инструкции проекта

## Структура

- `api/` — TypeSpec-контракт и его артефакты: `generated/openapi.yaml` и SDK в `frontend/src/api/generated/`.
- `backend/` — FastAPI, точка создания приложения `backend.app:create_app`; код разделён на `api/`, `application/` и `storage/`.
- `frontend/` — React-приложение на Vite; в режиме разработки Vite проксирует `/api` на backend.
- `scripts/check-generated.sh` — проверка генерации API, вызываемая задачей `gen:check`.

## Команды

Версии инструментов закреплены в `mise.toml`. Команды выполняются из корня репозитория.

| Команда | Назначение |
|---|---|
| `mise install && mise run install` | Установить инструменты и зависимости backend, API, frontend и git-хуки. |
| `mise run dev` | Запустить backend на `:8000` и frontend на `:5173` как daemons. |
| `mise daemons status` / `mise daemons stop` | Проверить состояние или остановить daemons. |
| `mise run gen` | Сгенерировать OpenAPI и TypeScript SDK из TypeSpec. |
| `mise run test` | Запустить тесты backend и frontend. |
| `mise run lint` | Проверить backend через Ruff, frontend через ESLint и Prettier. |
| `mise run format` | Автоматически исправить форматирование backend и frontend. |
| `mise run check` | Выполнить `gen:check`, lint, проверку типов, тесты и production-сборку. |

Перед завершением работы обязательно запустите `mise run check`.

## Правила проекта

- Источник истины для API — `api/main.tsp`. Не редактируйте вручную `api/generated/openapi.yaml` и `frontend/src/api/generated/`; после изменения контракта запустите `mise run gen` и включите полученные изменения в тот же набор изменений. `mise run check` выполняет `gen:check`.
- Backend реализуется вручную по контракту; соответствие проверяется тестами Schemathesis (см. [ADR 0001](docs/adr/0001-hand-written-backend-against-contract.md)).
- Используйте формат [Conventional Commits](https://www.conventionalcommits.org/), например `feat: add health endpoint` или `fix(api)!: change response contract`. Формат сообщения проверяет git-хук `commit-msg`. Каждый коммит реализации должен содержать номер соответствующего GitHub Issue, например `feat(booking): implement slot reservation (#12)`.
- Не изменяйте и не переименовывайте `.github/workflows/hexlet-check.yml`.
- Сейчас реализован каркас без функций бронирования; не добавляйте бизнес-функциональность вне согласованного этапа. При реализации хранения бронирований соблюдайте ограничения по одному процессу и атомарности, описанные в [README](README.md#архитектурные-принципы).

## Agent skills

### Issue tracker

Новые задачи ведутся в GitHub Issues репозитория `vamidojo/ai-for-developers-project-386`. См. [правила работы с трекером](docs/agents/issue-tracker.md).

### Triage labels

Используйте [стандартные метки Matt Pocock Skills](docs/agents/triage-labels.md).

### Domain docs

Один доменный контекст: `GLOSSARY.md` в корне и решения в `docs/adr/`. См. [правила работы с доменной документацией](docs/agents/domain.md).
