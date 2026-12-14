# Issue tracker: GitHub

Активный трекер — [GitHub Issues](https://github.com/vamidojo/ai-for-developers-project-386/issues). Новые задачи и спецификации, которые навыки публикуют в трекере, размещаются здесь. При командах `gh issue` передавайте `--repo vamidojo/ai-for-developers-project-386` явно, чтобы не выбрать другой репозиторий.

[Спецификация второго этапа](../steps/02-scaffolding.md) и локальные тикеты в `.scratch/02-scaffolding/issues/` сохранены как история этапа. Это не параллельный трекер: не переносите их и не создавайте дубликаты.

## Доступ и операции

- Нужен GitHub CLI (`gh`). Из корня репозитория проверьте сессию командой `gh auth status --hostname github.com`, а цель — `gh repo view --json nameWithOwner,hasIssuesEnabled,viewerPermission`. Если сессии нет, выполните `gh auth login --hostname github.com`.
- Чтение задачи: `gh issue view <номер> --json number,title,body,labels,comments`; список: `gh issue list --state open`, при необходимости с `--label`.
- Публикация новой задачи: `gh issue create --title "..." --body "..."`. Публикуйте только когда это требуется для текущей работы. Для меток используйте [словарь триажа](triage-labels.md).
- Дочерние задачи связывайте с родительской через `gh issue create --parent <номер>` или `gh issue edit <родитель> --add-sub-issue <дочерняя>`; блокировки — через `gh issue create --blocked-by <номер>` или `gh issue edit <задача> --add-blocked-by <блокер>` (`gh` 2.94+). Если штатные связи недоступны, укажите `Part of #<родитель>` или `Blocked by: #<блокер>` в описании и перечислите дочерние задачи в чек-листе родителя. Задача разблокирована, когда закрыты все её блокеры.
- Перед закрытием задачи запишите причину командой `gh issue comment <номер> --body "..."`, затем выполните `gh issue close <номер>`.

## Pull requests as a triage surface

**PRs as a request surface: no.**

## Wayfinding

Карта `wayfinder` — задача с меткой `wayfinder:map`; тикеты — её дочерние задачи с меткой `wayfinder:<тип>` (`research`, `prototype`, `grilling` или `task`). Для работы берите первую по порядку открытую задачу без исполнителя и открытых блокеров. Назначьте её на себя через `gh issue edit <номер> --add-assignee @me`; после закрытия добавьте в `Decisions so far` карты краткий итог и ссылку на задачу.