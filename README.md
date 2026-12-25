# EKAGRA — UTSAV’26 · Cultural Festival Website

Mobile-first, dark-fantasy "game world" website for the EKAGRA — UTSAV’26 grand culturals.
It is a **static site** (plain HTML + CSS + vanilla JavaScript, no framework, no build step) with one small backend for **live scores**: two Vercel functions in `api/` and a free Upstash Redis database. Organisers enter scores on the **scoring site** (`/admin`); the public site shows them within seconds. Live at **https://ekagra-utsav26.vercel.app**.

This project was exported from a Claude Artifact. It is a faithful, lossless split of that single page into normal files. Nothing in it needs Claude to run (see [section 8](#8-claude-and-external-dependencies)).

---

## 1. What the site does

| Area | What users see / can do |
|---|---|
| **Home (intro)** | Full-screen artwork, “THE XAVIANS PRESENT”, THE GAME BEGINS, drifting ember particles, an **ENTER THE WORLD** button (the *only* way in) and an Instagram link. The gate button at the top left of every screen comes back here. |
| **SCHEDULE tab** | The notice board, then date chips for every festival day (10 Dec 2026 – 7 Jan 2027, 21 dates). Tapping a date lists that day’s events with category badge and timing. Opens on today’s date (or the next festival day). **Tapping an event opens its card:** date, time, venue (plus a sport’s matches and Athletics/Swimming races), in compact type, and **FULL SCORES** once it has points, which opens its points in Standings › Events; no status or results lines, and no category line for UTSAV’26 events. Live events carry a LIVE badge in the list. |
| **LIVE tab** | Events marked live: the live rounds (two teams → *A vs B* scoreboard), the event total, and *live days* switched on in the scoring site (a whole day of Akshara, Kalakrithi or Alankara, or Indoor events, Athletics, Esports, listing that day’s events), then the overall standings and the latest results (when nothing is live: “Nothing is live right now.”, then the standings). Red dot on the tab while anything is live. Refreshes every 10 s. | **Basketball matches** can be scored tap by tap in the scoring site (*Tap to score*: +1 / +2 / +3 per team, −1, Undo last; each tap saves by itself, and a second scorer's taps are merged in) or typed in (*Type the score*, then Save); each phone remembers its choice. The quarter chosen there (Q1, Q2, Half-time, Q3, Q4, Overtime) shows under the live score. A switch at the top: **LIVE MATCHES** (live, completed-today and upcoming events, then Latest results) · **FIXTURES** (knockout brackets the scoring site switched on: sport and division chips, rounds left to right with connector lines, scrolling sideways on a phone with round buttons, the whole bracket on a computer; LIVE / FINAL / READY / UPCOMING / TBD / BYE tags, scores, winners in gold, the eliminated struck through, a gold final and champion card, a short glow when a team moves on; tapping a match opens its details: teams, number, status, date / time / venue, score, winner and where the winner goes) · **STANDINGS** (the overall table). A match that belongs to a shown fixture has *VIEW IN FIXTURES*, which opens and highlights it in the bracket. With Enigma on, the champion card is hidden when the holder is the champion or runner-up.
| **STANDINGS tab** | **Teams:** teams ranked by tournament points; tap a team to see every line its points came from (placings, special mentions, jackpots, adjustments). **Events:** Cheering and Surprise Event as sections on top, then the other categories as cards three to a row (Ace of the Day, Imperium Royale, Simhastra / Kalakrithi, வாகை சூடவா, Carré Noir / साहित्य, Alterverse, Alankara); a tapped card opens a panel under its row listing its scored events with the winner and the points per team (placing, mentions, jackpot and adjustments noted under each team); Cheering is a table of team, points and date. Enigma-hidden teams show as *Hidden*. |
| **Notice board** | Top of the schedule page: the 5 newest notices posted in the scoring site’s *Notices* tab. |
| **EVENTS tab** | Six cards: Simhastra, Kalakrithi, Akshara, Alankara, Alterverse, Imperium Royale. Each opens a panel with **LIST OF EVENTS** and **RULEBOOK** (opens the category’s Canva rulebook); **Imperium Royale** offers only **RULEBOOK**. Akshara (the Literature category) first asks for a section (Carré Noir / साहित्य / வாகை சூடவா), each with its own list and rulebook. Alterverse lists show a *Submission date* column. |
| **POWERS tab** (heading: SUPERPOWERS) | Six power cards, three to a row (Double Dhamaka, Plot Twist, Chaos Decree, Fortune’s Flip, Yin Yang, Enigma). Below them **THE ROYAL DECK** (micropowers, `DECK` in data.js): King · The Curse, Ace · The Triumph, Joker · The Gambit; tapping a suit opens its five named cards in a panel under the row. Shown while `DECK_ON=true` in data.js; set it to `false` to hide the section again. While `DECK_NEW=true`, a gold **NEW** tag sits on the POWERS button in the bottom menu until each visitor opens that tab (remembered on their phone); set it to `false` to remove the tag for everyone. Tapping one shows the power, the team it is allotted to as that team’s name banner (set in the scoring site, else `team` in `data.js`), its rules and an example. |
| **LOTS tab** | A **JACKPOTS** dropdown under the title shows the teams’ name banners two to a row; tapping a banner opens that team’s jackpot events by category under its row (`JP` in `data.js`; teams without jackpots show “To be announced”). Below it, the eight teams as equal-sized medallions (seniority order). Tapping a team opens a sheet with one dropdown title per group (Kalakrithi, Alankara, Alterverse, Simhastra). Tapping a title highlights it and opens that group’s lots (one open at a time); tapping it again closes it. Each group has its own accent colour (`GC` in `app.js`). |
| **Long-press zoom** | Holding any card on Events or Powers (superpowers and the Royal Deck) for ~0.5 s pops it to the centre of the screen. Tap anywhere to close. |
| **Instagram** | Icon in the header on every screen, a “Follow @ekagra.26” card at the bottom of the Events tab, and a link on the intro screen. |

## 2. Tech stack

* HTML5, CSS3 (custom properties, grid/flex, `aspect-ratio`, `clip-path`, `min()`), vanilla ES2018+ JavaScript (classic scripts, no modules).
* Google Fonts (external): Cinzel, Cormorant Garamond, Josefin Sans, Marcellus, Noto Serif Devanagari, Noto Serif Tamil.
* No npm dependencies. `package.json` only provides convenience scripts.
* Live scores: Vercel Functions (`api/*.js`, Node 18+, CommonJS) and Upstash Redis over its REST API (`fetch`, no client library).
* Works in current evergreen browsers (Chrome, Edge, Safari, Firefox, Android/iOS).

## 3. Project structure

```
ekagra-utsav26/
├── README.md                  ← this file
├── docs/CONTENT-GUIDE.md      ← how to add/edit events, schedule, teams, powers, lots, categories
├── docs/SCORING-GUIDE.md      ← for organisers: using the scoring site (/admin)
├── package.json               ← npm start / run dev (site + scoring with fake database) / run check / test
├── netlify.toml               ← Netlify config (publish dir = public)
├── vercel.json                ← Vercel config (output dir = public)
├── .github/workflows/site.yml ← runs the content check on every PR and on main (Vercel does the publishing)
├── .gitignore  .editorconfig
├── api/                       ← live scores backend (Vercel Functions)
│   ├── public.js              ← GET /api/public: public scores (Enigma numbers removed), CDN-cached ~8 s
│   ├── admin.js               ← /api/admin: scoring site reads/saves events, settings and adjustments (needs ADMIN_PASSCODE)
│   └── _lib/store.js          ← Upstash Redis REST calls, keys per environment
├── scripts/check.mjs          ← validates data + assets (run after every content edit)
├── scripts/test.mjs           ← tests for scoring rules and the API (fake database)
├── scripts/dev-server.mjs     ← local server: site + /admin + API with an in-memory database
├── reference/
│   └── ekagra-original-single-file.html   ← the exact Artifact export, kept for comparison
└── public/                    ← THE WEBSITE (deploy this folder)
    ├── index.html             ← page skeleton: intro, 6 tabs, sheet + zoom containers
    ├── css/style.css          ← all styles
    ├── js/data.js             ← ALL CONTENT (events, schedule, teams, powers, lots, rulebook links)
    ├── js/core.js             ← event index (stable ids), name tidying, shared helpers
    ├── js/analytics.js        ← visitor stats (Google Analytics 4); off until GA_ID is set in data.js
    ├── js/app.js              ← rendering + interaction logic (reads data.js)
    ├── js/live.js             ← LIVE + STANDINGS tabs, event cards, live power holders (reads /api/public)
    ├── js/scoring.js          ← points engine (cards, jackpots, adjustments, Enigma), shared by the scoring site and the API
    ├── js/rules.js            ← scoring cards: each event’s points from the category rulebooks (scoring site)
    ├── js/sports.js           ← match scores for the Simhastra team sports (typed in the scoring site; LIVE tab, event cards, API)
    ├── js/story.js            ← share as story: draws a 1080 × 1920 picture of a result or the standings (Share / Download, from live.js)
    ├── js/bracket.js          ← knockout fixtures: bracket, byes, progression and corrections worked out from match results (scoring site, API, main site)
    ├── admin/                 ← the scoring site: index.html, admin.css, admin.js
    ├── favicon.svg  robots.txt
    └── assets/img/
        ├── home/home-splash.webp               (intro artwork)
        ├── symbols/   (11)  category + spade card art (Ace of the Day card too), cheering, Ace of the Day and Surprise Event emblems
        ├── powers/    (6)  superpower card art
        ├── deck/      (18) Royal Deck art: king/ace/joker and their cards 1–5
        └── teams/     (8)  team logos, pre-cropped to circles
```

**Load order matters:** `index.html` loads `js/data.js`, `js/core.js`, `js/app.js`, `js/live.js` in that order. They are classic scripts that share top-level `const`s. The scoring site loads `data.js`, `core.js`, `scoring.js`, `admin/admin.js`.

### How the code is organised

`public/js/data.js` – content only: `CATS`, `TEAMS`, `SP` (superpowers), `LOTS`, `JP` (jackpots), `ORDER`, and the schedule sources `S0`, `L`, `AV`.

`public/js/app.js` – in order:
1. **Row model** – `S0`, `L`, `AV` are merged into one list `R` of rows `{id, n, c, s, g, d, t}` (event id, name, category, section, group, date, time). `S` = rows grouped by date. `G(i, j)` builds the grouped list for a card/section. `nice()` (from `core.js`) tidies ALL-CAPS names.
2. **Schedule rendering** – `days()`, `day()`, `rows()`.
3. **Cards** – grids for Events (`#grid`), Superpowers (`#pgrid`), Lots (`#tgrid`).
4. **Sheet system** – a small view stack (`st`, `paint()`, `V.menu / sec / list`, `SPV`, `TV`) renders the bottom sheet.
5. **Long-press zoom** – pointer events, 450 ms, cancelled if the finger moves >10 px.
6. **Navigation** – bottom tab bar; `enter()` for the intro; ember particle canvas (`#fx`).

`public/js/core.js` – `EK`: one entry per event with a stable id (`EK.id(category, section, name)`), chronological order, category labels, `nice()`, HTML escaping.

`public/js/live.js` – `LV`: fetches `/api/public` every 10 s while visible, renders `#lv` (LIVE) and `#sgv` (STANDINGS), opens the event card from a schedule row, and gives `app.js` the LIVE badge, time override and power holders. Without the API the rest of the site is unchanged.

`public/js/rules.js` – `RULES.cardFor(event)`: the scoring card for each event (placing points, divisions, special mentions, jackpot allowed, marathon, direct points), plus the overall award cards. The card is saved with the event, so a rules change applies when the event is next saved.

`public/js/story.js` – `STORY.make(spec)`: draws the story picture on a canvas (site fonts, team logos from `assets/img/teams/team-<name>.webp`, the category symbol, the home art as background) and returns a JPEG. `live.js` builds the spec from the public data only, so Enigma and held categories stay hidden, and shows it with **Share** (the phone's share sheet, where the browser can share files) and **Download**.

`public/js/bracket.js` – `EKB`: knockout fixtures. A fixture (one sport and division) stores only its first-round order (`slots`, "" = bye), the third-place switch, *show on website* and each game's date/time/venue (`sch`). Who plays every later game, winners, eliminations and the champion are worked out from the linked matches (`m.kt` = fixture, `m.kg` = game, e.g. `1-0`; `m.w` = declared winner) every time, so a corrected result moves the right team on and nobody advances twice. `sync()` lists the matches to create, change, clear or remove so the saved matches always agree with the bracket; the API applies it under a short lock (`ek:lock`) on every fixture or fixture-match save, and asks the scoring site to confirm before it clears a match that was already played.

`public/js/scoring.js` – `EKS`: cleaning of saved data, the points each card gives (placings, mentions, jackpot, marathon, direct), adjustments (counted at once), tournament totals, and the public view with Enigma applied (the holder's placings and points removed; sports match scores, live and final, always show) and held categories (settings `hold`/`hid`, ticked in the scoring site’s Standings tab) left out. Used in the browser (scoring site) and by the API.

`public/css/style.css` – tokens in `:root`, then intro → header/nav → schedule → cards → sheets → later override blocks (typography, tabs, medallions, zoom). A few rules (`.sr`, `.rg`, `.rl`, `.rb`, `.ev`) are left over from the removed Rulebook tab; they are unused but kept so the file stays identical to the approved design.

### Design tokens (in `:root` of `style.css`)

`--bg #070405` · `--crim #8c1020` · `--red #c0182a` · `--gold #b8924a` · `--gold2 #e0b872` · `--tx #e8dccb` · `--mut #9a8a7b` · fonts `--nm` (Marcellus – event names) and `--nu` (Josefin Sans – dates/times). Headings/buttons use Cinzel.

## 4. Run locally

Requires Node 18+ locally (only for the convenience scripts) — or any static server. Vercel builds and runs the API on Node 24 (`engines` in `package.json`).

```bash
cd ekagra-utsav26
npm start                      # serves ./public at http://localhost:3000
# or, without Node:
python3 -m http.server 3000 -d public
```

Opening `public/index.html` directly (double-click) also works; all paths are relative. Fonts need an internet connection. Without the API, LIVE and STANDINGS just say that scores will appear later.

To work on live scores locally, with an in-memory database (gone when it stops):

```bash
npm run dev                    # http://localhost:3000, scoring site at /admin, passcode "dev"
npm test                       # scoring rules + API tests
```

Validate content and assets after every edit:

```bash
npm run check                  # or: node scripts/check.mjs
```

## 5. Deployment

The site is static: **no build command**, **publish directory = `public`**.

### Live site: Vercel (automatic)

The public site is **https://ekagra-utsav26.vercel.app**, served by **Vercel**, which is connected to this GitHub repository. `vercel.json` tells Vercel there is no build step and that the website is the `public` folder.

| When | What happens |
|---|---|
| A pull request is opened or updated | GitHub runs `node scripts/check.mjs` (`.github/workflows/site.yml`). A red ✗ on the PR means the content has an error: fix it before merging. |
| A pull request is merged into `main` | Vercel publishes `main`. The live site updates about a minute later. |

**How a change ships:** branch → edit (usually `public/js/data.js`) → pull request → green check → merge → live. Nobody edits the live site directly, and `main` is always what is live.

One-time setup, in the Vercel dashboard: *Add New → Project* → import this repository → Project Name `ekagra-utsav26`, Framework Preset **Other**, Root Directory `./`, no build command → *Deploy*. The `vercel.app` address can be changed later under the project's *Settings → Domains*.

On Vercel's free (Hobby) plan, only commits whose author is the owner of the Vercel account are deployed, so merge pull requests on GitHub from the owner's account, with a normal merge commit.

Files under `/assets` are cached by browsers for 7 days (`vercel.json`). To replace an image, give the new file a new name and update the reference, or some visitors will keep seeing the old one.

`netlify.toml` is kept in case you move hosts; Vercel does not read it (and Netlify would not run the `api/` functions).

### Live scores: one-time setup in Vercel

1. Project **ekagra-utsav26** → **Storage** → create an **Upstash for Redis** database (Marketplace, free plan, region close to India such as Mumbai) and **connect it to this project** for all environments. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (other prefixes also work).
2. **Settings → Environment Variables** → add `ADMIN_PASSCODE` (a long passphrase, shared only with the scoring team) for all environments.
3. **Redeploy** (Deployments → ⋯ → Redeploy), or merge any pull request. Environment variables only reach new deployments.

Check: `https://ekagra-utsav26.vercel.app/api/public` returns JSON, and `/admin` accepts the passcode.
Production, Preview and local runs use separate database keys (`ek:`, `ek-preview:`), so testing on a preview never changes the live scores. How to use the scoring site: [`docs/SCORING-GUIDE.md`](docs/SCORING-GUIDE.md).

### Netlify
* **Drag & drop:** open https://app.netlify.com/drop and drop the `public` folder.
* **From Git:** push this repo → *Add new site → Import an existing project*. Build command: *(leave empty)*. Publish directory: `public` (already set by `netlify.toml`).
* **CLI:** `npm i -g netlify-cli && netlify deploy --dir=public --prod`.

### Vercel
* **From Git:** *Add New → Project* → import the repo. Framework preset: **Other**. Build command: empty. Output directory: `public` (already set by `vercel.json`).
* **CLI:** `npm i -g vercel && vercel --prod` from the project root.

### Other hosts
GitHub Pages / Cloudflare Pages / S3 work too: upload or point them at the `public` folder.

### After deploying
1. Add your custom domain in the host’s dashboard (HTTPS is automatic).
2. Open the live site **on a real phone** and test every Canva rulebook link, the Instagram links, long-press zoom and the date chips.
3. Optional: add a social-share image — put `<meta property="og:image" content="https://YOUR-DOMAIN/assets/img/home/home-splash.webp">` in `index.html` (needs the final absolute URL).

## 6. Editing content (summary)

All content lives in **`public/js/data.js`**. Full recipes with examples are in [`docs/CONTENT-GUIDE.md`](docs/CONTENT-GUIDE.md). In short:

* **Add/move an event or change a time:** edit `L` (timed events), `S0` (Simhastra + festival-wide items) or `AV` (Alterverse).
* **Rulebook links:** the `rb` field on each category/section in `CATS`.
* **Superpower holder & rules:** `SP[i].team` and `SP[i].rules`.
* **Team lots:** `LOTS`.
* **New category / team / tab:** see the guide (needs an image, a CSS class and one data entry).

## 7. Feature inventory (what must keep working)

Intro with ENTER-only entry · embers · tab bar (Schedule/Live/Standings/Events/Powers/Lots) · tappable schedule rows → event card · LIVE tab with live rounds and overall standings · STANDINGS by team (expandable) and by event · Enigma hiding · 21 date chips with default-to-today · schedule rows with timing and category badge · six event cards in order Simhastra, Kalakrithi, Akshara, Alankara, Alterverse, Imperium Royale · per-card List of Events + Rulebook (Imperium Royale: Rulebook only) · Akshara three-section flow · Alterverse “Submission date” header · six superpower cards with rules/example/allotted team · eight team medallions with lots sheet (event, theme, note per lot) · long-press zoom on cards · Instagram links (3 places) · reduced-motion support · responsive from small phones to desktop (single centred column on wide screens).

## 8. Claude and external dependencies

**Nothing in the code depends on Claude or the Artifact environment.** The only server calls are the site's own: `live.js` reads `/api/public`, and the scoring site uses `/api/admin` (and keeps the passcode in `localStorage` when *Remember on this device* is ticked). The database credentials and the passcode are Vercel environment variables, never in the repository.

Things that *were* tied to the Artifact platform, and their replacements:

| Was provided by the Artifact platform | Now |
|---|---|
| Hosting at `claude.ai/artifact/…` and the share link | Vercel, published automatically from `main` (section 5). A custom domain can be added under the Vercel project's Settings → Domains. |
| Favicon (set at publish time) | `public/favicon.svg` (🔥 emoji — replace with a proper icon). |
| Page `<meta>` description/theme colour | Added to `index.html` (the only additions to the original page; they do not affect the design). |
| Editing via chat | Edit `data.js` directly (guide above). |

External services the site links to or loads:

| Service | Used for | Notes |
|---|---|---|
| **Google Fonts** (`fonts.googleapis.com`) | All typography | The only thing loaded on page load. To self-host (faster, no third party): download the six families (e.g. via google-webfonts-helper or Fontsource), add `@font-face` rules to `style.css` and delete the `<link>` in `index.html`. |
| **Canva** (`canva.link/…`, 7 links) | Rulebooks | They are *view* links. Make sure each design’s sharing is “Anyone with the link can view”. No PDFs are hosted here. |
| **Google Analytics 4** (`googletagmanager.com`) | Visitor stats, main site only (`js/analytics.js`) | Off while `GA_ID` in data.js is empty. With an ID set it records a `site_open` event on every open plus GA's own engagement (time on screen). Read it in GA or a free Looker Studio board: Total users and `site_open` Event count (opens), User engagement (total time), Average engagement time per active user (time per person), each by Date for day-on-day. Not loaded on the score site or on localhost. |
| **Instagram** (`instagram.com/ekagra.26`) | Follow links | 3 places in `index.html`. |

## 9. Open content items (organisers should confirm)

* **LOTS** are filled from the organisers’ eight team graphics (Kalakrithi, Alankara, Alterverse, Simhastra “Pump It Up”). Spellings follow the graphics; two differ from the schedule: “Couture Cuticles” (schedule: “Coutre Cuticles”) and “Arcadia” (schedule: “Aracadia”). “Cooking Palette” appears in lots but is not on the schedule.
* **Superpowers:** `team` (the holder) is empty for all six; rules and examples are filled from the organisers’ text. In that text a typo (“subject o”) was corrected to “subject to”, and “organising batch” (Plot Twist) was kept exactly as supplied. Plot Twist’s subtitle now reads “Swap the Theme”. Yin Yang (“Change the Fixture”) and Enigma (“Hide your Scorecard”) still differ from the rules document’s sub-headings (“Rewrite the fixture” / “Conceal your scorecard”) — pick one wording.
* **Dates assumed from the schedule images:** Akshara (Literature) = 30–31 Dec; Kalakrithi (Offstage) = 2–4 Jan; Alankara (Onstage) = 6–7 Jan. Alterverse dates are *submission* dates.
* Banner Reveal (10 Dec), Supergame (19 Dec, 3 – 8 PM), DJ Night and Buffer are standalone schedule items, not part of any category.
* Schedule updated from “EKAGRA’26 Schedule.pdf”. The PDF spells “Atheletics”; the site uses “Athletics”. “Tennikoit” and “Kabbadi (M/W)” follow the PDF. Swimming and Athletics sub-event lists (`SUB` in `data.js`) show under those events in Simhastra’s list of events.
* Rulebook buttons open Canva view links; a download-PDF option was deferred by the organisers.
* Team and card artwork was supplied by the organisers — confirm usage rights before public launch.

## 10. Suggested next features

* ~~Scorecards / leaderboard~~: done (LIVE, STANDINGS, scoring site). Enigma is enforced on the server: `/api/public` never contains the hidden team’s numbers.
* Registration buttons per event (Google Form links), schedule filter by category, countdown to the first event, “My events” saved list, share buttons.
* Self-hosted fonts, preload of the splash image, AVIF/WebP `srcset` for smaller downloads (images total ≈ 2 MB).
* Accessibility pass: focus trapping inside the bottom sheet, `aria-live` on tab changes.
* Chronological sorting of rows within a day (currently shown in the order they appear in `data.js`; times are free text).

## 11. Verification performed before export

* The project was rebuilt back into a single file and compared with the published Artifact: **byte-identical** (so no HTML, CSS, JS or image was lost).
* All 22 images extracted; every `url()`/`src`/`href` that points to a local file resolves (`npm run check`).
* The original page and this project were driven by the same script in Chromium at **390×844 (phone) and 1280×800 (desktop)** through 17 states each (intro, schedule, two date chips, events, category sheets, Literature sections, Alterverse list, Imperium Royale rulebook sheet, long-press zoom, superpowers + sheet, lots + team sheet) with animations frozen and particles hidden: **34 of 34 screenshots pixel-identical** (this comparison was run on the previous revision; for the current revision the lossless-rebuild check below and a fresh browser smoke test were re-run); same counts of date chips (21), cards (6), powers (6), teams (8).
* No script errors. The only console message was the blocked Google Fonts request in the offline test environment.

Not verifiable from here: appearance with the real Google Fonts loaded on your phone, and the Canva/Instagram links (they were not opened). Please check those after deploying.
