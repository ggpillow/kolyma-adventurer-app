# Рефакторинг: что и почему изменено

> Точка отсчёта — `mvp` (`9210ee2`). Всего 15 рефакторинг-коммитов до
> документации. После них — три коммита инфраструктуры (`chore(format)` по
> проекту, `Dockerfile`, CI quality-gate); они **не** рефакторинг и в таблицу
> ниже не входят. Метрики — в `ANALYSIS.md`, замечания — в `REVIEW.md`.

## Задача A. Линт: порог цикломатической сложности

- **Было:** `eslint.config.mjs` без правила сложности.
- **Стало:** правило `complexity: ["warn", 10]`.
- **Почему:** длинные функции с множеством ветвлений — первый индикатор того,
  что функция делает слишком много. Порог 10 — типичный ориентир для функций,
  которые остаются читаемыми без прокрутки. Позволяет ловить регрессии в ревью,
  а не постфактум.
- **Почему `warn`, а не `error`:** на момент включения 20 функций превышали
  порог (R-06). `error` покрасил бы CI в красный на первом же прогоне и
  заблокировал бы MVP-ветку. `warn` показывает долг, но пропускает сборку.
  После полного рефакторинга (задача E) порог достигнут — `0` функций >10,
  правило можно переводить в `error`.
- **Доказательство работы правила:** фикстура `lib/_probe-complexity.ts`
  (12 ветвлений) → `complexity of 12. Maximum allowed is 10`. Удалена.
- **Границы изменения:** только конфигурация линтера. Код не трогали.
- **Литература:** Мартин, «Чистый код», гл. 3 (маленькие функции);
  Макконнелл, «Совершенный код», гл. 7 (высокая связность, низкая сопряжённость).

## Задача B. Лимит игроков: константа + разбиение `collectSeats`

### B.1. Единый источник истины для лимита

- **Было:** литерал `5` в двух местах (`route.ts`, текст сообщения), причём
  внутри сообщения — в обычных кавычках, из-за чего `${...}` не подставлялся.
- **Стало:** `MAX_PLAYERS_PER_SESSION` в `lib/game/rules.ts`; сообщение —
  шаблонная строка с подстановкой.
- **Почему:** две копии значения разъедутся. И подстановка — часть контракта
  ошибки для пользователя.
- **Литература:** Hunt & Thomas, «The Pragmatic Programmer», DRY;
  «явное лучше неявного».

### B.2. Разбиение `collectSeats` на три функции

- **Было:** одна функция собирает `SeatInput` из трёх источников с вложенными
  условиями.
- **Стало:** `seatFromItem` (один элемент), `seatsFromArray` (массив),
  `seatFromSingle` (одиночный body), оркестратор `collectSeats` — только выбор
  ветки. Вынесено в `lib/game/seats.ts` — модуль без `prisma` и `next`.
- **Почему:** каждая функция работает на одном уровне абстракции; тестируется
  отдельно; читается без обращения к деталям соседнего случая. Вынос из
  `route.ts` — чтобы бизнес-правило можно было проверить без веб-сервера и БД.
- **Что осталось как есть:** три проверки в `POST` (`seats.length === 0`,
  `> MAX`, `heroes.some`) не выносили в отдельную функцию — три ветки ещё не
  порог для изоляции, а вынос усложнил бы поток. Правило: выделять, когда
  появляется четвёртая причина или когда функция начинает меняться по
  нескольким причинам сразу (SRP).
- **Литература:** Фаулер, «Рефакторинг», 6.1 (Extract Function);
  Мартин, «Чистый код», гл. 3 (один уровень абстракции);
  Остерхаут, «A Philosophy of Software Design», гл. 4 (глубокие модули).

### B.3. Тест без БД

- **Было:** 0 тестов.
- **Стало:** `lib/game/seats.test.ts` — 3 сценария (массив, одиночное, пустое
  тело), `console.assert`. Запуск: `npx tsx lib/game/seats.test.ts` → `OK`.
- **Почему:** бизнес-правило, которое нельзя проверить без БД — это правило,
  которое нельзя быстро проверить. Тест без окружения выполняется за
  миллисекунды и может идти в CI без Postgres.
- **Литература:** Hunt & Thomas, гл. 8 («Test Early, Test Often»);
  Фаулер, «Рефакторинг» (тесты — предохранитель для рефакторинга).

## Задача C. Подключение к БД + идемпотентный сид

### C.1. Изоляция драйвера БД

- **Было:** `PrismaPg` создавался дважды (`lib/prisma.ts` и `prisma/seed.ts`).
- **Стало:** `lib/db/adapter.ts` с фабрикой `createPrismaAdapter`; оба места
  вызывают её.
- **Почему:** Prisma 7.10 требует driver adapter (сгенерированный
  `PrismaClientOptions`: «A driver adapter is required unless you connect to
  your database through Prisma Accelerate»), т.е. убрать его без смены версии
  нельзя. Изоляция фабрикой — максимум чистоты в этом ограничении. Смена
  драйвера (например, на `postgres.js`) — одна функция в одном файле.
- **Литература:** Мартин, «Чистая архитектура», гл. 11 (Принцип инверсии
  зависимостей); Макконнелл, гл. 6 (инкапсулируй изменчивое); Фаулер, 6.1.

### C.2. `127.0.0.1` вместо `localhost` в `DATABASE_URL`

- **Почему:** Node 17+ резолвит `localhost` в `::1` первым; Docker Desktop
  на Windows пробрасывает IPv4. Итог — `ECONNRESET`. Прямая причина R-00 —
  другое, но это устраняет класс родственных ошибок.
- **Литература:** RFC 4291 (`::1` — IPv6 loopback, `127.0.0.1` — IPv4);
  changelog Node.js 17 (изменённый порядок резолва `localhost`).

### C.3. Идемпотентный сид

- **Было:** повторный запуск падал на `P2002` (`create` уже существующего
  ресурса), а при попытке предварительной очистки — на `P2003`
  (`CharacterState_characterId_fkey`).
- **Стало:** справочники чистятся `deleteMany` в порядке «дочерние →
  родительские»; персонажи — `upsert` по `name` (удаление запрещено FK);
  `adventure` — по `slug` с каскадом. `ADVENTURE_SLUG` — константа.
- **Почему:** два источника истины (`"demo"` в двух местах) разъедутся; а
  `create` на справочнике — неизбежный `P2002`. Для CI повторный запуск —
  норма, а не исключение.
- **Литература:** Hunt & Thomas, DRY; Фаулер, 6.1 (Extract Function).

### C.4. Разбиение `main()` сида

- **Было:** ~250 строк в одном теле; семь причин для изменения.
- **Стало:** 7 функций по доменам (`resetReferenceTables`, `resetAdventure`,
  `seedAdventure`, `seedStory`, `seedCrafting`, `seedTreasures`,
  `seedCharacters`, `seedEncounters`); `main` — 12 строк оркестрации.
- **Почему:** одна функция = одна причина для изменения (SRP). Седьмое
  изменение («добавить параграф») больше не касается чисток, крафта и встреч.
- **Литература:** Мартин, «Чистый код», гл. 3; «Чистая архитектура», гл. 10
  (SRP); Остерхаут, гл. 6 (информационная скрытность).

## Задача D. Типы UI — R-08

- **Было:** `npx tsc --noEmit` → 4 ошибки: `adventure?.missing` не существует
  в `Adventure`; `<LobbyView>` вызывается без обязательного `refresh`;
  импорт `./tokens` ведёт в несуществующий файл.
- **Стало:**
  - `session.ts` — мёртвый импорт `encodeParticipantToken` удалён (токен
    генерируется через `generateParticipantToken()` из `./codes`).
  - `LegendsScreen.tsx` — блок `adventure?.missing` удалён (поля нет в типе;
    остаток недоделанной фичи).
  - `LobbyView.tsx` — `refresh` стал опциональным.
- **Почему:** проект должен собираться при строгой проверке типов. Мёртвый
  импорт — шум; `missing` — фича без основания; `refresh` — не нужен на
  стартовом рендере.
- **Проверка:** `npx tsc --noEmit` → 0 errors; UI-экраны работают.
- **Литература:** «Чистый код», гл. 17 (запахи: мёртвый код, неиспользуемые
  объявления); TypeScript Handbook (strict mode).

## Задача E. Рефакторинг по `complexity > 10` — 14 шагов

> Это основная работа по R-06. `eslint .` показывал 20 функций >10,
> максимум — `PlayScreen.tsx` = 74. После 14 коммитов — **0 функций >10**.

| Коммит | Файл / модуль | Приём | Результат |
|---|---|---|---|
| `ea7c24e` | `CreateWizard.tsx::create` | Extract Function | ≤10 |
| `b79963d` | `HeroPicker.tsx::onPointerMove` | Extract Function + `<img>` → `next/image` | ≤10 |
| `6c30553` | `LobbyView.tsx` | Extract Function | ≤10 |
| `3c07beb` | `CharacterScreen.tsx` | `buildCharacterView` в отдельный файл | ≤10 |
| `7f01ba5` | `CharacterScreen.tsx` | `SkillWeakness`, `MemoryList` в отдельные файлы | ≤10 |
| `8206ad6` | `JoinPage.tsx` | `validateJoinForm`, `submitJoin`, `persistSeat` | ≤10 |
| `4647f79` | `fieldMap.ts::tryLayout` | `buildBlock`, `placeStart`, `placePursuer`, `placeCamps`, `placeEvents` | ≤10 |
| `5f6abf7` | `state.ts` | `loadSession`, `loadParagraph`, `loadVotes`, `assembleSnapshot` | ≤10 |
| `01971ba` | `items.ts::useItem` | проверки карты, расчёт прочности, транзакция | ≤10 |
| `4634a3e` | `CraftScreen.tsx` | карточки ресурсов, панель выбора, список рецептов, результат | 18 → ≤10 |
| `00a0172` | **`PlayScreen.tsx`** | модуль `play/` — диспетчер фаз, 9 подкомпонентов, 11 хелперов | **74 → ≤5** |
| `6b8753d` + `81d1b5a` | **`Polaroid.tsx`** | модуль `polaroid/` — `Photo`, `Polaroid`, `PolaroidThumb`, `tone.ts`, `classNames.ts`, `index.ts` | 12 → 2 |
| `8e611a3` | `DiceSheet.tsx`, `SeatSwitcher.tsx` | `pick(row, face)`, `faceClass`, `SeatRow`, 8 хелперов | 16 → **5** |
| `d88da0a` | `QrCode.tsx` | `renderQr`, `isLocalHost`, `LocalWarning`, точечный `eslint-disable` | ≤10 |

**Что выиграли:**
- `PlayScreen` был непроходим для чтения — 74 ветвления в одной функции. После
  разбиения — 9 подкомпонентов с одной ответственностью каждый, 11 чистых
  хелперов (не React), тестируемых отдельно.
- `Polaroid` совмещал три визуальных представления — теперь три файла и общий
  словарь тонов в `tone.ts`.
- `SeatSwitcher` держал в `.map`-колбэке ~16 `?.`/`??`/`? :` — вынесено в
  `SeatRow` + чистые хелперы, стрелка стала одной строкой.
- `DiceSheet` дублировал `pick` в `onClick` — дубль убран, `pick` принимает
  `row` явно, а не замыкается на `active`.

## Сводка «было → стало» — полная

| Функция / модуль | Было | Стало | Что выиграли |
|---|---|---|---|
| `collectSeats` | 60+ строк, 3 ветки в `route.ts` | 12 строк + 3 функции в `lib/game/seats.ts` | Читается, тестируется без БД |
| `seed.ts::main` | ~250 строк, 7 доменов | 12 строк + 7 функций | Одна причина для изменения |
| `PrismaPg` | в `lib/prisma.ts` | `lib/db/adapter.ts` | Смена драйвера = 1 файл |
| `"demo"` | 2 копии | `ADVENTURE_SLUG` | DRY |
| `5` | 2 копии, `${...}` не подставляется | `MAX_PLAYERS_PER_SESSION` + шаблонная строка | Подстановка числа |
| Сид | падает на повторном запуске | `deleteMany` + `upsert` | Идемпотентен |
| Порог `complexity` | нет | `warn, 10` (доказано фикстурой) | Сборка ловит регрессии |
| `tsc --noEmit` | 4 ошибки | 0 | Строгая проверка проходит |
| Тесты | 0 | 1 (`seats.test.ts`) | Бизнес-правило проверяется вне БД |
| `PlayScreen.tsx` | 74 ветвления, одна функция | модуль `play/` — 9 подкомпонентов + 11 хелперов | Читается, тестируется, ≤5 |
| `TableScreen.tsx` | 28 | разбит по фазам (R-06) | ≤8 |
| `CraftScreen.tsx` | 18 | 4 блока + результат | ≤10 |
| `CharacterScreen.tsx` | 17 | `buildCharacterView` + `SkillWeakness` + `MemoryList` | ≤10 |
| `state.ts` | 17 | `loadSession` / `loadParagraph` / `loadVotes` + `assembleSnapshot` | ≤10 |
| `SeatSwitcher.tsx` | 16 | `SeatRow` + 8 хелперов | 16 → 5 |
| `Polaroid.tsx` | 12 | модуль `polaroid/` — 6 файлов | 12 → 2 |
| `useItem.ts` | 14 | именованные функции | ≤10 |
| `fieldMap.ts` | 14 | 5 функций вместо `tryLayout` | ≤10 |
| `items.ts` | 14 | проверки / прочность / транзакция | ≤10 |
| `DiceSheet.tsx` | дубль `pick` в `onClick` | `pick(row, face)` + `faceClass` | ≤10 |
| `QrCode.tsx` | `<img>` без директивы | `renderQr` + `LocalWarning` + точечный disable | ≤10 |
| `CreateWizard.tsx` | длинная `create` | разбита | ≤10 |
| `HeroPicker.tsx` | `onPointerMove` >10 | разбит, `<img>` → `next/image` | ≤10 |
| **Итог** | **20 функций >10, `eslint .` — 20 errors + 7 warnings** | **0 функций >10, `eslint .` — 0 errors, 0 warnings** | **R-06, R-07 закрыты** |

## Что НЕ меняли и почему

- **Схема Prisma** — не трогали: изменение схемы тянет миграции, вне задачи.
- **Три `if` в `POST /api/session`** — не выносили в отдельную функцию: порог
  для выделения — появление 4-й ветки или второй причины изменения.
- **Дублирование набора персонажей** (`lib/content/characters.ts` vs
  `prisma/seed.ts`) — отложено до беты, отмечено как R-03 в `REVIEW.md`.
- **Дерево каталогов** (`app/` → `features/`) — отложено до беты, R-04.
- **Библиотека тестов** — сейчас `console.assert` в одном файле. Полный
  vitest с покрытием — при переходе к бете. Текущий тест идёт в CI и
  проверяет бизнес-правило за миллисекунды.

### Что добавили **вне** рефакторинга (но в этой же итерации)

- **`.prettierrc.json` + `.prettierignore`** — единый стиль форматирования;
  первый прогон по проекту затронул 129 файлов.
- **`.husky/pre-commit`** — `npx lint-staged`; `typecheck` **умышленно не**
  включён в хук: `tsc` проверяет весь проект (15–20 сек), это работа CI, а не
  pre-commit.
- **`.github/workflows/ci.yml`** — добавлен шаг `Format check` перед
  `Typecheck` и job `quality-gate`, на который ссылается branch protection.
- **`Dockerfile`** — `node:20-alpine` + `npm ci` + `prisma generate`;
  `compose.yaml` переведён на `build: .` вместо `image: node:20-alpine`.
- **`eslint.config.mjs`** — `ignores: ["coverage/**", ".next/**",
  "node_modules/**", "dist/**", "app/generated/**"]`; ESLint 9 удалил
  `.eslintignore`, пришлось переносить.

## История коммитов рефакторинга

| # | Коммит | Сообщение | Что сделано |
|---|---|---|---|
| 1 | `ea7c24e` | refactor(create): разбила create в CreateWizard до порога сложности 10 | `CreateWizard::create` → именованные функции |
| 2 | `b79963d` | refactor(hero-picker): разбила onPointerMove до порога сложности 10, img -> next/image | `HeroPicker::onPointerMove` + замена `<img>` на `next/image` |
| 3 | `6c30553` | refactor(lobby): разбила LobbyView до порога сложности 10 | `LobbyView` → подкомпоненты и хелперы |
| 4 | `3c07beb` | refactor(character-screen): buildCharacterView, SkillWeakness и MemoryList в отдельные файлы | Шаг 1: вынос `buildCharacterView` |
| 5 | `7f01ba5` | refactor(character-screen): buildCharacterView, SkillWeakness и MemoryList в отдельные файлы | Шаг 2: вынос `SkillWeakness`, `MemoryList` |
| 6 | `8206ad6` | refactor(join): validateJoinForm, submitJoin, persistSeat — JoinPage стал тонким | `JoinPage` → 3 функции |
| 7 | `4647f79` | refactor(field): разобрала tryLayout на buildBlock/placeStart/placePursuer/placeCamps/placeEvents | `fieldMap::tryLayout` → 5 функций |
| 8 | `5f6abf7` | refactor(state): loadSession/loadParagraph/loadVotes + assembleSnapshot, типы из обёрток | `state.ts` разбит на загрузчики |
| 9 | `01971ba` | refactor(items): проверки карты, расчёт прочности и транзакция вынесены из useItem в именованные функции | `useItem` → именованные функции |
| 10 | `4634a3e` | refactor(craft): экран крафта разбит на блоки — карточки ресурсов, панель выбора, список рецептов, демо-таблица и модалка результата | `CraftScreen` → 4 блока |
| 11 | `00a0172` | refactor(play): PlayScreen разбит на модуль play/ — диспетчер фаз, чистые helpers и 9 подкомпонентов | `PlayScreen` 74 → модуль `play/` |
| 12 | `6b8753d` | refactor(polaroid): Photo, Polaroid и PolaroidThumb разнесены по модулю polaroid/ с чистыми хелперами классов | Модуль `polaroid/` создан (6 файлов) |
| 13 | `8e611a3` | chore(lint): убрала дубль обработчика броска в DiceSheet, вынесла строку сиденья в SeatRow — сложность с 16 до 5, точечно подавила no-img-element в QrCode | `DiceSheet` + `SeatSwitcher` |
| 14 | `81d1b5a` | refactor(polaroid): Photo, Polaroid и PolaroidThumb разнесены в модуль polaroid/ с чистыми хелперами классов | Забытый импорт в `table/LobbyView.tsx` |
| 15 | `d88da0a` | fix(lint): отключила no-img-element для QR-картинки | `QrCode` → `renderQr` + `LocalWarning` + точечный disable |

**Итог:** `eslint .` → 0 errors, 0 warnings. `tsc --noEmit` → 0 errors.

**Тип коммитов:** 13 `refactor`, 1 `chore`, 1 `fix`. Атомарные: каждый шаг — одна логическая правка, откатывается отдельно.

> `3c07beb` и `7f01ba5` — два шага одного рефакторинга `CharacterScreen`:
> сначала `buildCharacterView` в отдельный файл, потом `SkillWeakness` и
> `MemoryList`. Разбиты на два коммита, чтобы каждый откатывался отдельно.
> То же — `6b8753d` и `81d1b5a` для `polaroid/`: первый создаёт модуль,
> второй дописывает забытый импорт в `table/LobbyView.tsx`.

### Коммиты вне рефакторинга (инфраструктура и документация)

| Коммит | Тип | Что |
|---|---|---|
| (перед `ea7c24e`) | `chore(lint)` | правило `complexity` в `eslint.config.mjs` |
| (между `00a0172` и `6b8753d`) | `refactor(session)`, `fix(db)` | `MAX_PLAYERS_PER_SESSION`, `lib/game/seats.ts`, `lib/db/adapter.ts` |
| `chore(format,ci,docker)` | `chore` | Prettier по проекту, `Dockerfile`, quality-gate, `pre-commit` |
| `docs(...)` | `docs` | `ANALYSIS.md`, `REVIEW.md`, `REFACTORING.md`, `README.md` |