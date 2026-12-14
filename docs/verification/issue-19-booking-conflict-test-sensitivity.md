# Проверка чувствительности теста межтипового конфликта (Issue #19)

Проверка выполнена через публичный HTTP endpoint `POST /api/bookings` на тесте
`backend/tests/test_bookings.py::test_sequential_cross_type_booking_conflict`.
Мутация и её восстановление были временными и не включены в commit.

## Baseline

Команда:

```text
uv run --project backend --locked pytest backend/tests/test_bookings.py::test_sequential_cross_type_booking_conflict -q
```

Результат: exit code `0`, `1 passed in 0.15s`.

## Временная мутация

В overlap predicate в `backend/application/bookings.py` временно добавлено
условие совпадения `booking.meeting_type_id == meeting_type.id`. Остальные части
проверки интервалов не менялись.

Повторена та же команда pytest. Результат: exit code `1`, `1 failed in 0.18s`;
второй запрос вернул `201 Created`, тогда как тест ожидал `409`:

```text
assert overlapping.status_code == 409
E       assert 201 == 409
```

Это подтверждает, что тест обнаруживает двойное бронирование между разными
типами встреч.

## После восстановления

После удаления временного фильтра та же команда pytest завершилась с exit code
`0`: `1 passed in 0.15s`.

Проверки после восстановления:

| Команда | Результат |
|---|---|
| `mise run check` | exit code `0`; API generation/gen-check, lint, typecheck, 48 backend-тестов, 30 frontend-тестов, 1 Playwright E2E и production build прошли |
| `mise run test:e2e` | exit code `0`; `1 passed in 2.0s`, fresh FastAPI и Vite процессы |

Текущий production predicate остаётся календарным: конфликт проверяется для
всех сохранённых записей независимо от `meeting_type_id`; примыкание интервалов
по-прежнему разрешено.