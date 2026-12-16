# Content guide — editing the EKAGRA site

Everything an organiser or developer normally changes is in **`public/js/data.js`**. After each edit run `npm run check` — it catches bad dates, wrong category numbers, unknown team names and missing images.

Dates are always `"YYYY-MM-DD"`. Times are free text (shown exactly as typed). Names typed in ALL CAPS are automatically shown in tidy title case (`"MIC DROP"` → *Mic Drop*); acronyms listed in `KEEP` in `core.js` (PUBG, WWE, EA, FC, DJ, KBC, FIFA, M, W) stay capitalised. Hindi and Tamil text is untouched.

> **Live scores depend on event names.** Each event’s scores are stored under its category, section and name (`EK.id` in `core.js`). Once an event has scores, **do not rename it or move it to another category**: the renamed event starts with no scores. Moving it to another date is safe. Venues, times shown on event cards, results and superpower holders are entered in the scoring site (`/admin`, see `SCORING-GUIDE.md`), not here.

## Category numbers (used everywhere)

`CATS` is an array; the **index** is the category number used in `S0`, `L`, `AV`:

| # | Name | Symbol class | Notes |
|---|---|---|---|
| 0 | Kalakrithi | `a0` (heart) | has `rb` rulebook link |
| 1 | Alankara | `a1` (diamond) | has `rb` |
| 2 | Akshara (Literature) | `a2` (quadra) | has `sec` = 3 sections, each with its own `rb` |
| 3 | Simhastra | `a3` (club) | groups: Outdoor, Indoor, Esports, Dance |
| 4 | UTSAV’26 | `a4` (spade) | festival-wide schedule items; **no card** |
| 5 | Alterverse | `a5` (jack) | dates = submission dates |
| 6 | Imperium Royale | `a4` (main spade art) | **card only**, `only:1` → opens just a RULEBOOK button (`rb`); no event list |

`ORDER = [6,3,0,2,1,5]` is the order of the cards on the Events tab. **Never reorder or delete entries in `CATS`** (it would shift the numbers); append new ones at the end.

## Schedule sources

The schedule and event lists are all generated from three arrays. Within one day, rows appear in this order: `S0` rows, then `L` rows, then `AV` rows (each in the order written).

### `L` – timed events (Kalakrithi, Alankara, Akshara)
```js
// [category, section, group, date, [[name, time], ...]]
[0,"","Day 1","2027-01-02",[["Palette of Flavours","8:30 AM – 12:30 PM"], ["Shutter Symphony","10:30 AM – 3:30 PM"]]],
[2,0,"Day 1","2026-12-30",[["CLASH OF ACES (Prelims)","9:00 – 10:15 AM"]]],   // Akshara: section 0 = Carré Noir
```
* `section` is only used for Akshara (Literature) (0 Carré Noir, 1 साहित्य, 2 வாகை சூடவா); use `""` otherwise.
* `group` is the heading in the list ("Day 1", "दिन 1", "நாள் – 1").
* Time is optional: `["Surprise Event I"]`.
* **To add an event:** add `["Name","time"]` to the right array. **To move it to another day:** put it in a row with that date. **To add a day:** add another `[...]` row with the new date — a date chip appears automatically.

### `S0` – Simhastra and festival-wide items
```js
// [date, [[name, category, group, optional time], ...]]
["2026-12-25",[O("Volleyball (M/W)"), Q("ROCKET LEAGUE"), O("Iron-man/woman")]],
["2026-12-10",[["Banner Reveal",4]]],        // 4 = festival-wide, no category label
["2026-12-19",[["Supergame",4,"","3 – 8 PM"]]], // optional 4th value = time shown on the schedule
```
Helpers: `O(name)` Outdoor, `I(name)` Indoor, `Q(name)` Esports. Group order on the card: Outdoor, Indoor, Esports, Dance (`GO` in `app.js`). Category `4` items appear only on the schedule.

### `SUB` – sub-events under an event (Swimming, Athletics)
```js
const SUB={ "Swimming":[["",["25-metre stroke event (Men only)", …]]],
            "Athletics":[["Track events",["1500m – Men", …]],["Field events",["Long Jump – Men & Women", …]]] };
```
The key must match the event name exactly. The list appears under that event in the schedule, on its event card and in the Simhastra *List of Events* (only category 3). Use `""` for no sub-heading.

Each item also gets its own 1st–3rd in the scoring site (*Individual events*), one per division: `– Men & Women` or `(Men’s & Women’s)` makes two (Men, Women), `– Men` / `(Men only)` one, no division one (e.g. a mixed relay). Results are saved under the item's wording, so **change an item's wording only before its results are entered**.

### `AV` – Alterverse (online events)
```js
["Dance Reel","2026-12-19"]    // [name, SUBMISSION date]
```

## Rulebook links

Each card’s RULEBOOK button opens `rb` in a new tab.
```js
{n:"Kalakrithi", c:"a0", rb:"https://canva.link/…"},
{n:"Literature", c:"a2", sec:[{n:"Carré Noir", rb:"https://…"}, {n:"साहित्य", rb:"https://…"}, {n:"வாகை சூடவா", rb:"https://…"}]},
```
To also offer a download, add an `rbPdf` field and a second button in `V.menu` / `V.sec` (in `app.js`, next to `lk(...)`).

## Superpowers

```js
{n:"FORTUNE’S FLIP", e:"Shift the Jackpot", c:"s1",
 team:"Kyros",                         // must match a TEAMS name exactly, or "" for not allotted
 rules:["First rule…","Second rule…"], // array of strings → bullet list
 ex:"Optional worked example."}
```

## Teams and Lots

```js
const TEAMS=[{n:"Gregorians", c:"t0", a:"rgba(80,200,60,.28)"}, …];   // order = seniority order shown
// with:"Team" counts a team’s marks under another team, e.g. {n:"Invincibles", …, with:"Super Giants of Saveetha"}:
// it keeps its own Lots but gets no separate line in STANDINGS, LIVE or the scoring site. Remove with to score it separately.
const LOTS={
 "Kyros":{
  "Kalakrithi":[
   ["Monochrome Muse","Fragile Yet Powerful"],                       // [event, theme]
   ["Couture Cuticles","Beneath the Blue","Underwater"]              // [event, theme, optional note]
  ],
  "Alankara":[…], "Alterverse":[…], "Simhastra":[["Pump It Up","Ribbon Streamers"]]
 }
};
```
* Every team’s lots from the “The Lots Are Drawn” graphics are already entered. A team only lists the events it drew (Azcardians have 4 Alankara lots, Super Giants 12, Invincibles only Kalakrithi).
* Group names are free text and shown in the order written as dropdown titles; empty groups are hidden. Title accent colours come from the `GC` map in `app.js` (unlisted groups default to gold). The team name must match `TEAMS` exactly (the validator checks this).
* The note is shown in small grey text under the theme (shared lots, props, songs, artists).
* The Lots tab shows event names exactly as written here, which are not generated from the schedule rows. Keep them consistent with `data.js` schedule names if an event is renamed.

### Jackpots

The **JACKPOTS** dropdown at the top of the Lots tab shows the teams’ name banners two to a row, in the order of `JPROWS` in `data.js` (each inner list is one row) (`bn` in `TEAMS`; a team without one gets its name in a banner-shaped box). Tapping a banner opens that team’s jackpot events under its row. Edit `JP` in `data.js`:

```js
const JP={
 "Kyros":{
  "Simhastra":[["Boys","Table Tennis (Doubles)"],["Girls","Football"]],   // ["Boys" or "Girls", event]
  "Akshara":["Out of the Deck"], "Kalakrithi":["Petal Palette"], "Alankara":["Miss Fit"], "Alterverse":["Glamoura"]   // event names
 }
};
```
* Categories always show in the order Simhastra, Akshara, Kalakrithi, Alankara, Alterverse, whatever order you write them in; a category can hold more than one event: list them all in that category.
* A team in `TEAMS` with no `JP` entry shows “To be announced”. Team and category names must match `TEAMS` and `CATS` exactly (the validator checks this).

## Replacing or adding images

* **Card art** (`assets/img/symbols`, `powers`): portrait 5:7, e.g. 640×896 WebP. Replace the file with the *same filename* and it updates everywhere (card, zoom, schedule badge).
* **Team logo** (`assets/img/teams`): square, cropped to a circle, ~360×360 WebP with transparent corners, so all medallions look equal.
* **Intro artwork:** `assets/img/home/home-splash.webp` (portrait ~9:16; the “THE XAVIANS PRESENT” text position is set by `.pre` in `style.css`).

## Adding a new category (e.g. “Fashion”)

1. Save the card art as `assets/img/symbols/symbol-fashion.webp`.
2. In `style.css` add `.a7{background-image:url(../assets/img/symbols/symbol-fashion.webp)}` (next to `.a5`).
3. Append `{n:"Fashion", c:"a7", rb:"https://…"}` to `CATS` (it becomes #7) and add `7` to `ORDER`.
4. Add its events in `L`/`S0`/`AV` using category `7`.
5. Run `npm run check`. The schedule badge, card, lists and zoom work automatically.

## Adding a team / superpower

* **Team:** logo file → `.t8{background-image:…}` in `style.css` → entry in `TEAMS` (`c:"t8"`).
* **Superpower:** card art → `.s6{…}` in `style.css` → entry in `SP` (`c:"s6"`).

## Adding a new tab (e.g. Scoreboard)

1. `index.html`: add a button in `<nav id="nav">` (`<button data-v="scores">…</button>`) and a view `<div class="view" id="scores">…</div>` inside `<main>`.
2. `app.js`: render into the view; the generic nav handler switches views by `data-v` = view id.
3. `style.css`: the tab bar now holds 6 tabs (labels 8.5 px on phones, 9.5 px from 480 px wide). A 7th tab needs shorter labels or icons only.

## Other quick edits

* **Instagram URL:** 3 places in `index.html` (`.hi` header icon, `.ig` card, `.igs` intro link).
* **Colours / fonts:** `:root` at the top of `style.css`.
* **Long-press time:** `450` in the `pointerdown` handler of `app.js`.
* **Festival title / meta text:** `<title>` and the `<meta>` tags in `index.html`.

## Gotchas

* “Today” uses the visitor’s device date (local time). Before the festival the schedule opens on the first festival day.
* Events appear in the Events lists only if they have a row in `L`, `S0` (category 0–3) or `AV`; the lists and the schedule come from the same rows, so they cannot disagree.
* Surprise events and ceremonies are listed but have no rulebook (rulebooks are per category, not per event).
