# «Бай», прототип 3: пути развития, ставки, цепочки. План реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** В прототипе 3 появляются четыре пути развития по три уровня, ставки с отложенным итогом внутри путей, мягкие развилки между путями через отношения с людьми и цепочки событий; рутина (окот, случка) делается сама.

**Architecture:** Модель остаётся в `src/proto3/sim.ts`; всё про пути, ставки, отношения и новые события — в новом `src/proto3/paths.ts`, который импортирует типы и помощники из `sim.ts`, а `sim.ts` подключает из него дела, события и обработку ставок в конце сезона. UI — `Proto3.tsx` (панели, полоса путей, строка ставок), рисунки — `Scene.tsx`. Баланс — бот `scripts/proto3-bot.ts`.

**Tech Stack:** React 19, TypeScript, Vite, vitest (`pnpm test`), tsx.

**Spec:** `docs/superpowers/specs/2026-11-30-bai-proto3-paths-design.md`

## Global Constraints

- Ветка `aul`. Трогаем только `src/proto3/*`, `scripts/proto3-bot.ts`, `src/proto3/*.test.ts`. Без push и деплоя.
- Случайность только через `rnd(s)` / `chance(s, p)` из `sim.ts`; никаких `Math.random`, `Date.now` в модели.
- `paths.ts` импортирует из `sim.ts`, а `sim.ts` — из `paths.ts` (цикл модулей). Правило: на верхнем уровне `paths.ts` не вызывает функции из `sim.ts` — только внутри функций/стрелок.
- Все тексты в игре — по-русски, коротко, с эмодзи-единицами как сейчас (🐑 🐎 🪙 🌾 🤝).
- Игра остаётся 3 года (`YEARS = 3`), цель Бай 130.
- Коммиты на русском, с последней строкой `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Перед сдачей Саяту — сыграть в браузере минимум по одной партии за каждого героя (`preview_start {name:"bai-dev"}`, `/proto3.html`).

## Review Focus

1. **Старое сохранение без `paths`** в localStorage — игра не падает, показывает выбор героя. Тест в задаче 1.
2. **Ставка не закончилась к концу игры** — вложенное возвращается, в итоге строка «ставка не успела — вернули». Тест в задаче 3.
3. **Вторая ставка того же вида, пока первая идёт** (два каравана) — дело закрыто с причиной. Тест в задаче 3.
4. **Кошма зимой при одной руке** — занятая рука не уводит `used` выше `hands`, сезон заканчивается. Тест в задаче 2.
5. **Ставка дороже, чем есть** (нет 10🐑 на караван) — дело закрыто с причиной «нужно 10🐑». Тест в задаче 3.

---

## Файлы

- Modify `src/proto3/sim.ts` — State, старты, удалить `breed`/баран/дела окота и случки, авто-приплод, подключить пути.
- Create `src/proto3/paths.ts` — пути, уровни, ставки, отношения, развилки, события путей.
- Create `src/proto3/paths.test.ts`, `src/proto3/save.test.ts` — тесты vitest.
- Modify `src/proto3/Proto3.tsx` — блок пути в панели, полоса путей, строка ставок, проверка сохранения.
- Modify `src/proto3/Scene.tsx`, `src/proto3/proto3.css` — рисунки путей и ставок.
- Create `scripts/proto3-bot.ts` — боты по путям для баланса.

## Значения из дизайна (закреплены здесь, тюнятся только в задаче 6)

| Путь (`PathId`) | Объект | Ур. 1 | Ур. 2 | Ур. 3 |
|---|---|---|---|---|
| `otara` Отара | `herd` | Баран-производитель: 25🪙; ягнят +0.3 к норме | Тонкорунная порода: 40🪙; стрижка ×2 | Кошма: 30🪙; каждую зиму +3🪙 за каждые 10🐑, одна рука зимой занята |
| `tabun` Табун | `horses` | Наставник: 20🪙; жеребята 0.4 вместо 0.2 | Скакун: 1🐎 + 20🪙; нужен для байги | Кумыс: 30🪙; каждое лето +⌊🐎/2⌋🪙 и +2🤝 |
| `sauda` Торговля | `bazaar` | Знакомство с Әлімом: 15🪙; на базаре овца продаётся на 1🪙 дороже, покупается на 1🪙 дешевле (если Әлім не в обиде) | Охрана каравана: 30🪙 | Лавка: 50🪙; каждый сезон +4🪙 |
| `ru` Род | `family` | Аксакалы слушают: 5🐑; помощь рода +3🐑, порог 10🤝 вместо 15 | Бий: 10🐑, нужно 20🤝; каждую осень +6🪙 +2🤝; выборы «К бию» в событиях бесплатны | Старшина: 15🐑; каждую весну +5🐑 +3🤝 |

Уровень берётся делом «Поднять путь» (1 рука) у объекта пути, в сезоны весна–осень, по одному уровню за сезон на путь. `worth` уровня (в богатство) = 🐑 + 🐎×5 + ⌊🪙/6⌋ его цены.

Старты: Арман `otara: 1`, Бекет `tabun: 1`, Сабыр `ru: 1`. Убрать: ×1.5 жеребят у Бекета, +4🐑 помощи рода у Сабыра.

Авто-приплод: ягнята `sheep × (0.9 + 0.3·[otara≥1] − ice) × (0.6 + 0.6·fat)`; жеребята `⌊horses × (tabun≥1 ? 0.4 : 0.2)⌋`, при `horses ≥ 2` и `tabun ≥ 1` — минимум 1.

| Ставка (`BetId`) | Где, когда | Ставка | Итог | Шанс |
|---|---|---|---|---|
| `caravan` Караван в Бухару | базар, весна–осень, `sauda ≥ 1` | 10🐑 | через 2 сезона +110🪙 или ничего | 0.6; `sauda ≥ 2` → 0.8; `sauda ≥ 3` → 0.85; ± событие разбойников |
| `baiga` Большая байга | табун, весна, `tabun ≥ 1` | 10🪙 | осенью того же года +50🪙 +6🤝 или ничего | 0.25 + 0.25·[tabun≥2] + 0.15·[tabun≥3] + 0.1 если летом было дело «Тренировать скакуна» |
| `zimovye` Спор за зимовье | семья, лето–осень, `ru ≥ 1`, раз за игру | 8🐑 | в следующем сезоне: выиграл → до конца игры зимой гибнет ×0.6 и тебін +0.1 | 0.4 + 0.15·ru |
| `saun` Откорм отары Есіма | событие `saunOffer`, условие `otara ≥ 1` (было: не Сабыр) | — | как сейчас (приплод пополам, пропажу своими) | размер 30 + 15·(otara−1) |

Отношения `rel: { alim, tileu, aksakal }`, от −2 до 2, старт 0. Развилки при подъёме уровня:

| Подъём | Эффект | Последствие при `rel < 0` | Отыграть |
|---|---|---|---|
| `ru` → 2 | `alim −1` | бонус Торговли 1 не действует; цена каравана +0 | событие `alimJudge` |
| `sauda` → 2 | `aksakal −1`, `tileu −1` | помощь рода недоступна | событие `aksakalGrumble` |
| `tabun` → 2 | `tileu −1` | вес события «Конокрады» ×2 | событие `tileuRival` |
| `otara` → 3 | — (механика: одна рука зимой занята) | — | нанять жалшы |

---

### Task 1: Пути и уровни в модели

**Files:**
- Create: `src/proto3/paths.ts`, `src/proto3/paths.test.ts`, `src/proto3/save.test.ts`
- Modify: `src/proto3/sim.ts` (State, `STARTS`, `newGame`, `estate`, `Act`, `ACTS`; удалить `breed`, `RAM_PRICE`, `ramGain`, торговлю `buyRam`, выбор «Породистый баран» в `caravan`), `src/proto3/Proto3.tsx` (`load`)

**Interfaces:**
- Produces (`paths.ts`):
  - `type PathId = 'otara' | 'tabun' | 'sauda' | 'ru'`
  - `interface Level { name: string; cost: { silver?: number; sheep?: number; horses?: number }; needBedel?: number; text: string }`
  - `const PATHS: Record<PathId, { name: string; obj: Obj; levels: [Level, Level, Level] }>`
  - `pathLevel(s: State, p: PathId): number`, `nextLevel(s, p): Level | null`, `upgradeWhy(s, p): string | null`, `pathsWorth(s): number`
  - `PATH_ACTS: Act[]` — по делу `up_<p>` на путь
- Produces (`sim.ts`): `State.paths: Record<PathId, number>`; `Start.paths: Partial<Record<PathId, number>>`; `Act.name: string | ((s: State) => string)` и `actName(s, a): string`; `isSave(x: unknown): x is State` (вынести проверку из `load`).

- [ ] **Step 1: Тесты** в `paths.test.ts`:
  ```ts
  it('старт даёт свой путь', () => { expect(newGame('zhylqy', 1).paths).toEqual({ otara: 0, tabun: 1, sauda: 0, ru: 0 }); });
  it('подъём пути тратит цену и руку', () => { /* zhetim, phase act, silver 40, season 0 */ const t = doAct(s, 'up_otara'); expect(t.paths.otara).toBe(2); expect(t.silver).toBe(0); expect(t.used).toBe(1); });
  it('нет денег — причина', () => { s.silver = 10; expect(upgradeWhy(s, 'sauda')).toBe('нужно 15🪙'); });
  it('уровень в богатство', () => { expect(value(t)).toBe(value(s)); expect(pathsWorth(t) - pathsWorth(s)).toBe(6); }); // 40🪙 ушли (−6), ур. 2 отары пришёл (+6)
  it('зимой путь не поднять', () => { s.turn = 3; expect(actState(s, upAct).why).toBe('не сезон'); });
  ```
  В `save.test.ts`: `isSave({ turn: 1, people: [], phase: 'act' })` → `false` (нет `paths`); `isSave(newGame('mirza', 1))` → `true`.
- [ ] **Step 2:** `pnpm test src/proto3` — FAIL (нет модуля `paths`).
- [ ] **Step 3:** Реализовать по таблицам «Значения». `estate` += `pathsWorth(s)`. `ACTS = [...базовые, ...PATH_ACTS]`. Везде, где выводится имя дела (Panel, журнал в `endSeason`), — `actName`. `load()` использует `isSave`.
- [ ] **Step 4:** `pnpm test src/proto3 && npx tsc --noEmit -p .` — PASS.
- [ ] **Step 5:** Commit «Прототип 3: четыре пути развития с уровнями».

### Task 2: Рутина сама, эффекты уровней

**Files:** Modify `src/proto3/sim.ts`, `src/proto3/paths.ts`; Test `src/proto3/paths.test.ts`

**Interfaces:**
- Consumes: `pathLevel`, `State.paths` (Task 1).
- Produces: `pathSeasonIncome(s: State, add: (icon: string, text: string, n?: number) => void): void` — вызывается в `endSeason` после приплода; `winterBusy(s): number` (1 при `otara ≥ 3`, иначе 0) — `nextSeason` ставит `s.used = Math.min(hands(s), winterBusy(s))` в начале зимы.

- [ ] **Step 1: Тесты:**
  - дела `lambing` и `foals` не существуют: `ACTS.find(a => a.id === 'lambing')` → `undefined`;
  - `lambsExpected` для 20🐑, fat 0.5, otara 0 → `round(20 × 0.9 × 0.9)` = 16; otara 1 → `round(20 × 1.2 × 0.9)` = 22;
  - `foalsExpected` 2🐎 tabun 1 → 1; 5🐎 tabun 0 → 1; 5🐎 tabun 1 → 2;
  - стрижка при otara 2 даёт `2 × round(sheep × 0.3)`;
  - зима при otara 3 и 40🐑: итог сезона содержит строку кошмы `+12`; при `hands = 1` в начале зимы `used = 1`, `endSeason` проходит без ошибки (Review Focus 4);
  - лавка (sauda 3): каждый сезон +4🪙; кумыс (tabun 3, 6🐎): летом +3🪙 +2🤝; бий (ru 2): осенью +6🪙 +2🤝; старшина (ru 3): весной +5🐑 +3🤝;
  - Торговля 1 при `rel.alim = 0`: `sheepPrice` продажа +1, покупка −1; при `rel.alim = −1` — как без пути;
  - Род 1: `kin` доступна при 10🤝, даёт `kinHelp + 3`; у Сабыра нет +4.
- [ ] **Step 2:** `pnpm test src/proto3` — FAIL.
- [ ] **Step 3:** Реализовать. `sheepPrice` → цена продажи; цену покупки сделать отдельной `sheepBuyPrice(s)` (сейчас `sheepPrice + 1`), Торговля 1 сдвигает обе. Выборы «К бию (−3🐑)» в событиях: при `ru ≥ 2` цена 0, подпись «К бию (ты сам бий)».
- [ ] **Step 4:** `pnpm test src/proto3 && npx tsc --noEmit -p .` — PASS.
- [ ] **Step 5:** Commit «Прототип 3: окот и случка сами, уровни путей дают доход».

### Task 3: Ставки

**Files:** Modify `src/proto3/paths.ts`, `src/proto3/sim.ts` (`endSeason`, `nextSeason`, `saunOffer`); Test `src/proto3/paths.test.ts`

**Interfaces:**
- Consumes: `pathLevel`, `rel` (Task 4 добавит изменения шанса от событий через `bet.bonus`).
- Produces:
  - `type BetId = 'caravan' | 'baiga' | 'zimovye'`
  - `interface Bet { id: BetId; due: number; stake: { sheep?: number; silver?: number }; bonus: number }` — `due` номер хода, в конце которого ставка решается
  - `State.bets: Bet[]`, `State.flags.goodWinter`
  - `betChance(s: State, b: Bet): number` (с учётом `bonus`, обрезано 0.05–0.95)
  - `resolveBets(s, add)` — в `endSeason` после дохода путей; `refundBets(s, add)` — в `endSeason` последнего хода
  - дела `bet_caravan` (bazaar), `bet_baiga` (horses), `train` (horses, лето, 1 рука, только при активной `baiga`), `bet_zimovye` (family)

- [ ] **Step 1: Тесты:**
  - `betChance` по таблице ставок для уровней 1/2/3 и с тренировкой;
  - `bet_caravan` при 8🐑 закрыт с причиной `нужно 10🐑` (Review Focus 5);
  - второй `bet_caravan`, пока первый в `bets`, закрыт с причиной `караван уже в пути` (Review Focus 3);
  - караван: 400 сидов, ставка на `due` — доля успехов в пределах `betChance ± 0.08`; успех даёт +110🪙, строка итога `🐫 караван вернулся`; провал — строка `🐫 караван пропал`;
  - `zimovye` выигран → `flags.goodWinter`, `winterCalc` гибнет ×0.6 и тебін +0.1;
  - ставка с `due` после последнего хода: в итоге последнего сезона строка `ставка не успела — вернули`, 🐑/🪙 вернулись (Review Focus 2);
  - `saunOffer.when` ложно при `otara = 0`, истинно у Армана на ходу 0; размер сауна при otara 2 = 45.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Реализовать по таблице «Ставка». Ставку списывать при постановке. `baiga.due` = осень того же года.
- [ ] **Step 4:** PASS + tsc.
- [ ] **Step 5:** Commit «Прототип 3: ставки — караван, байга, спор за зимовье».

### Task 4: Отношения, мягкие развилки, цепочки событий

**Files:** Modify `src/proto3/paths.ts` (развилки в `up_<p>.apply`, `PATH_EVENTS`), `src/proto3/sim.ts` (`EVENTS = [...EVENTS, ...PATH_EVENTS]`, вес `thief`, `kin.why`); Test `src/proto3/paths.test.ts`

**Interfaces:**
- Consumes: `Bet.bonus` (Task 3), `rel`.
- Produces: `State.rel: { alim: number; tileu: number; aksakal: number }`; `PATH_EVENTS: Ev[]` с id `alimJudge`, `aksakalGrumble`, `tileuRival`, `bandits`, `alimScale`, `emshi`.

События (текст — исполнителю, механика закреплена):
- `alimJudge` (urgent, `ru ≥ 2 && rel.alim < 0`): «Подсудить Әліму» → `alim = 0`, −6🤝; «Судить честно» → +3🤝.
- `aksakalGrumble` (urgent, `rel.aksakal < 0`): «Подарок аксакалам (−5🐑)» → `aksakal = 0`; «Пусть ворчат» → помощь рода закрыта до конца года (`flags.kinYear = year`).
- `tileuRival` (`tabun ≥ 2 && rel.tileu < 0`): «Уступить нарочно» → `tileu = 0`, −3🤝; «Мириться через бия» (нужно `ru ≥ 2`) → `tileu = 0`; «Принять вызов» → 50%: +20🪙 +4🤝, иначе −1🐎.
- `bandits` (есть `caravan` в `bets`): «Послать джигита (1 рука)» → `bonus += 0.15`; «Откупиться (−10🪙)» → `bonus += 0.25`; «Пусть повезёт».
- `alimScale` (`sauda ≥ 1`): «Промолчать» → +10🪙, `alim +1`, −3🤝; «Сказать людям» → `alim −1`, +4🤝.
- `emshi` (`otara ≥ 1`, once): «Приютить (−3🐑)» → `flags.emshi`; после этого выбор «Емші» в событии `sick` бесплатный.

- [ ] **Step 1: Тесты:**
  - подъём `ru` до 2 → `rel.alim = −1`, и бонус цены Торговли 1 пропадает;
  - подъём `sauda` до 2 → `rel.aksakal = −1`, `kin` закрыт с причиной `аксакалы в обиде`;
  - подъём `tabun` до 2 → вес `thief` удваивается (сравнить `weight(s)` до и после);
  - `eventById('tileuRival').when(s)` истинно при tabun 2 и tileu −1, ложно при tileu 0;
  - `bandits` «Откупиться» увеличивает `betChance` каравана на 0.25;
  - `emshi` → выбор «Емші» в `sick` без цены.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Реализовать.
- [ ] **Step 4:** PASS + tsc.
- [ ] **Step 5:** Commit «Прототип 3: мягкие развилки и цепочки событий путей».

### Task 5: Экран

**Files:** Modify `src/proto3/Proto3.tsx`, `src/proto3/Scene.tsx`, `src/proto3/proto3.css`

**Interfaces:** Consumes `PATHS`, `pathLevel`, `nextLevel`, `upgradeWhy`, `State.bets`, `betChance`, `State.rel`.

- В панели объекта пути — блок «Путь: Отара · ур. 1/3»: что даёт текущий уровень, следующий уровень с ценой и эффектом (дело `up_<p>`), ставка пути с шансом. Убрать с базара строку барана, из панели отары — «порода N/2».
- Полоса путей под календарём: 4 дорожки «Отара ●●○», активная ставка — значок на дорожке.
- Строка под сценой (рядом с «Волков рядом»): «🐫 Караван вернётся через 1 сезон · шанс 80%», «🏇 Байга осенью · шанс 50%», «⚖️ Съезд биев решит в следующем сезоне · 55%».
- В «до Бая ⓘ» — строка «пути N» в разложении богатства.
- Сцена: Отара 1 — баран с рогами у отары; Отара 3 — растянутая кошма у юрты зимой; Табун 2 — скакун под красной попоной; Табун 3 — бурдюк кумыса у юрты; Торговля 1+ — верблюд с тюками у базара, при активном караване — цепочка верблюдов уходит к горизонту; Торговля 3 — лавка (навес) у базара; Род 2 — белая юрта бия слева от семьи; Род 3 — аксакалы у очага. Зоны клика и `SPOT` не сдвигать.
- Сезонные дела в календаре: убрать «🐑 окот / 🐎 жеребята» как дела, оставить как события сезона («🐑 окот сам»).

- [ ] **Step 1:** Реализовать.
- [ ] **Step 2:** `npx tsc --noEmit -p .` — PASS; в браузере: подготовить состояние через `import('/src/proto3/sim.ts')` с уровнями 2–3 во всех путях и активными ставками, снять скриншоты весна и зима, проверить, что подписи не перекрывают друг друга, консоль без ошибок, ширина 375 px без горизонтальной прокрутки.
- [ ] **Step 3:** Commit «Прототип 3: пути и ставки на экране».

### Task 6: Баланс и игра своими руками

**Files:** Create `scripts/proto3-bot.ts`; Modify значения в `src/proto3/paths.ts` при необходимости.

**Interfaces:** Consumes весь API модели. Бот — по образцу `.superpowers/tmp/p6bot.ts` (ленивый + умный), плюс стратегия «фокус на путь P»: поднимает P при первой возможности, ставит ставку P каждый раз, когда можно, второй путь — по остатку.

- [ ] **Step 1:** Написать бота: `npx tsx scripts/proto3-bot.ts` печатает медианы богатства 300 партий для каждой пары герой × путь и долю «Бай».
- [ ] **Step 2:** Подогнать цены уровней и выигрыши ставок, пока не выполнено:
  - у каждого героя минимум два пути с медианой не ниже 85% от лучшего пути этого героя;
  - нигде доля «Бай» не выше 35%, у умного бота хотя бы одного пути каждого героя — не ниже 10%;
  - ленивый бот (ничего не делает) не выше Шаруа в медиане.
- [ ] **Step 3:** Сыграть в браузере по партии за каждого героя разными путями; после каждого сезона спросить «был ли тут выбор, ответ на который зависел от ситуации». Записать найденное в коммит.
- [ ] **Step 4:** `pnpm test src/proto3 && npx tsc --noEmit -p .` — PASS.
- [ ] **Step 5:** Commit «Прототип 3: баланс путей по ботам».
