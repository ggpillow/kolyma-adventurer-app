# Колыма. Приключение
Настольная ролевая игра в браузере: партия на 1–5 игроков за одним столом
(или по сети), с картой, крафтом, сокровищами и ветвящимся сюжетом.

MVP-версия. Реализованы: создание партии, вход по коду, стол с ходами,
крафт, сокровища, карта, легенды, завершение партии.

## Стек
- **Next.js 16** (App Router) + **React 19**
- **TypeScript** strict
- **Prisma 7.10** + **PostgreSQL 17** (driver adapter `@prisma/adapter-pg`)
- **Socket.IO** для realtime
- **Tailwind CSS 4**
- **ESLint 9** + **Prettier 3** + **husky** + **lint-staged**
- **c8** для покрытия
- **Docker Compose** для dev-окружения

## Быстрый старт
### Через Docker (рекомендуется)

```bash
cp .env.example .env
docker compose up -d
```
Приложение — на http://localhost:3000, БД — на 127.0.0.1:5432

Где что лежит
app/            — страницы Next.js (App Router) и API-роуты
components/     — React-компоненты
lib/game/       — бизнес-логика игры (правила, ходы, крафт, карта)
lib/content/    — статические данные (параграфы, персонажи, бестиарий)
lib/db/         — адаптер Prisma (изоляция драйвера БД)
lib/server/     — серверные утилиты
prisma/         — схема, миграции, seed
shared/         — типы, общие для клиента и сервера
scripts/        — вспомогательные скрипты (db-up.ps1)

Дерево сгруппировано по слоям стека, а не по доменам игры — признанный долг (R-04 в REVIEW.md), к переносу при переходе к бете.

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер (tsx watch) |
| `npm run build` | `next build` |
| `npm start` | прод-сервер |
| `npm run lint` | `eslint .` (0 errors, 0 warnings) |
| `npm run typecheck` | `tsc --noEmit` (0 errors) |
| `npm run format` | `prettier --write .` |
| `npm run format:check` | проверка форматирования (для CI) |
| `npm test` | `npx tsx lib/game/seats.test.ts` |
| `npm run test:coverage` | тест + покрытие через `c8` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:generate` | `prisma generate` |
| `npm run db:seed` | `prisma db seed` (идемпотентен) |
| `npm run db:studio` | Prisma Studio |


## Соглашения
### Стиль и типы
- `tsc --noEmit` → **0 errors** обязателен для merge.
- `eslint .` → **0 errors, 0 warnings** обязателен для merge.
- `prettier --check .` → код отформатирован.

### Сложность
Правило `complexity: ["warn", 10]` в `eslint.config.mjs`. **Цель — 0
функций >10.** На `mvp` было 20, сейчас 0. Новая функция >10 — блокирующий
комментарий в PR.

### Именование
- Файлы: `kebab-case.ts`, компоненты — `PascalCase.tsx`.
- Функции: глагол + существительное (`buildCharacterView`, `collectSeats`).
- Константы: `SCREAMING_SNAKE_CASE` (`MAX_PLAYERS_PER_SESSION`).

### Коммиты
Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`.

Один коммит — одна логическая правка. Атомарность важнее размера: лучше
два маленьких, чем один большой.

### Финальный прогон перед push
```bash
npm run format:check
npm run typecheck
npm run lint
npm run test:coverage
```

⚠ **Сид только для dev.** `npx prisma db seed`:

- удаляет справочники (`resource`, `item`, `treasure`, `recipe`) через
  `deleteMany` в порядке «дочерние → родительские»;
- `adventure` с slug `demo` удаляется каскадно;
- персонажи (`Character`) — `upsert` по `name`, не удаляются (FK из
  `CharacterState`).

Никогда не запускай на рабочей базе.

Сид идемпотентен: повторный запуск проходит, `P2002` и `P2003` не падают
(см. `REVIEW.md`, R-01a / R-01b).


## CI / Quality Gate
`.github/workflows/ci.yml` прогоняет на каждом push и PR:

1. `npm ci`
2. `npx prisma generate`
3. `npm run format:check`
4. `npm run typecheck`
5. `npm run lint`
6. `npm run test:coverage`
7. upload `coverage/` как artifact

Ветки `main` и `dev` защищены: merge блокируется, если `ci` или
`quality-gate` — красный (Settings → Branches → Branch protection rules).

Job `quality-gate` — сводный: зависит от `ci` через `needs: ci`. Он нужен,
чтобы в branch protection выбрать **один** статус «всё зелёное», а не
перечислять пять шагов по отдельности.


## Документация
| Файл | Что |
|---|---|
| `ANALYSIS.md` | метрики до/после, инцидент R-00, архитектурные компромиссы |
| `REVIEW.md` | 12 замечаний code review, статусы, приоритеты |
| `REFACTORING.md` | что и почему изменено, история коммитов |
| `README.md` | этот файл |