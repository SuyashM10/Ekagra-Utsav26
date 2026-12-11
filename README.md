# EKAGRA — UTSAV’26 · Cultural Festival Website

Mobile-first, dark-fantasy "game world" website for the EKAGRA — UTSAV’26 grand culturals.
It is a **static site** (plain HTML + CSS + vanilla JavaScript). There is **no framework, no build step and no backend**, so it can be hosted for free on Netlify, Vercel, GitHub Pages or Cloudflare Pages.

This project was exported from a Claude Artifact. It is a faithful, lossless split of that single page into normal files. Nothing in it needs Claude to run (see [section 8](#8-claude-and-external-dependencies)).

---

## 1. What the site does

| Area | What users see / can do |
|---|---|
| **Home (intro)** | Full-screen artwork, “THE XAVIANS PRESENT”, THE GAME BEGINS, drifting ember particles, an **ENTER THE WORLD** button (the *only* way in) and an Instagram link. |
| **SCHEDULE tab** | The spade emblem, then date chips for every festival day (10 Dec 2026 – 7 Jan 2027, 21 dates). Tapping a date lists that day’s events with category badge and timing. Opens on today’s date (or the next festival day). |
| **EVENTS tab** | Six cards: Simhastra, Kalakrithi, Akshara, Alankara, Alterverse, Imperium Royale. Each opens a panel with **LIST OF EVENTS** and **RULEBOOK** (opens the category’s Canva rulebook); **Imperium Royale** offers only **RULEBOOK**. Akshara (the Literature category) first asks for a section (Carré Noir / साहित्य / வாகை சூடவா), each with its own list and rulebook. Alterverse lists show a *Submission date* column. |
| **SUPERPOWERS tab** | Six power cards (Yin Yang, Fortune’s Flip, Chaos Decree, Enigma, Double Dhamaka, Plot Twist). Tapping one shows the power, the team it is allotted to, its rules and an example. |
| **LOTS tab** | The eight teams as equal-sized medallions (seniority order). Tapping a team opens a sheet with one dropdown title per group (Kalakrithi, Alankara, Alterverse, Simhastra). Tapping a title highlights it and opens that group’s lots (one open at a time); tapping it again closes it. Each group has its own accent colour (`GC` in `app.js`). |
| **Long-press zoom** | Holding any card on Events or Superpowers for ~0.5 s pops it to the centre of the screen. Tap anywhere to close. |
| **Instagram** | Icon in the header on every screen, a “Follow @ekagra.26” card at the bottom of the Events tab, and a link on the intro screen. |

## 2. Tech stack

* HTML5, CSS3 (custom properties, grid/flex, `aspect-ratio`, `clip-path`, `min()`), vanilla ES2018+ JavaScript (classic scripts, no modules).
* Google Fonts (external): Cinzel, Cormorant Garamond, Josefin Sans, Marcellus, Noto Serif Devanagari, Noto Serif Tamil.
* No npm dependencies. `package.json` only provides convenience scripts.
* Works in current evergreen browsers (Chrome, Edge, Safari, Firefox, Android/iOS).

## 3. Project structure

```
ekagra-utsav26/
├── README.md                  ← this file
├── docs/CONTENT-GUIDE.md      ← how to add/edit events, schedule, teams, powers, lots, categories
├── package.json               ← "npm start" (local server), "npm run check" (validator)
├── netlify.toml               ← Netlify config (publish dir = public)
├── vercel.json                ← Vercel config (output dir = public)
├── .github/workflows/site.yml ← runs the content check on every PR and on main (Vercel does the publishing)
├── .gitignore  .editorconfig
├── scripts/check.mjs          ← validates data + assets (run after every content edit)
├── reference/
│   └── ekagra-original-single-file.html   ← the exact Artifact export, kept for comparison
└── public/                    ← THE WEBSITE (deploy this folder)
    ├── index.html             ← page skeleton: intro, 4 tabs, sheet + zoom containers
    ├── css/style.css          ← all styles
    ├── js/data.js             ← ALL CONTENT (events, schedule, teams, powers, lots, rulebook links)
    ├── js/app.js              ← rendering + interaction logic (reads data.js)
    ├── favicon.svg  robots.txt
    └── assets/img/
        ├── home/home-splash.webp               (intro artwork)
        ├── symbols/   (7)  category + spade card art
        ├── powers/    (6)  superpower card art
        └── teams/     (8)  team logos, pre-cropped to circles
```

**Load order matters:** `index.html` loads `js/data.js` first, then `js/app.js`. They are classic scripts that share top-level `const`s.

### How the code is organised

`public/js/data.js` – content only: `CATS`, `TEAMS`, `SP` (superpowers), `LOTS`, `ORDER`, and the schedule sources `S0`, `L`, `AV`.

`public/js/app.js` – in order:
1. **Row model** – `S0`, `L`, `AV` are merged into one list `R` of rows `{n, c, s, g, d, t}` (name, category, section, group, date, time). `S` = rows grouped by date. `G(i, j)` builds the grouped list for a card/section. `nice()` tidies ALL-CAPS names.
2. **Schedule rendering** – `days()`, `day()`, `rows()`.
3. **Cards** – grids for Events (`#grid`), Superpowers (`#pgrid`), Lots (`#tgrid`).
4. **Sheet system** – a small view stack (`st`, `paint()`, `V.menu / sec / list`, `SPV`, `TV`) renders the bottom sheet.
5. **Long-press zoom** – pointer events, 450 ms, cancelled if the finger moves >10 px.
6. **Navigation** – bottom tab bar; `enter()` for the intro; ember particle canvas (`#fx`).

`public/css/style.css` – tokens in `:root`, then intro → header/nav → schedule → cards → sheets → later override blocks (typography, tabs, medallions, zoom). A few rules (`.sr`, `.rg`, `.rl`, `.rb`, `.ev`) are left over from the removed Rulebook tab; they are unused but kept so the file stays identical to the approved design.

### Design tokens (in `:root` of `style.css`)

`--bg #070405` · `--crim #8c1020` · `--red #c0182a` · `--gold #b8924a` · `--gold2 #e0b872` · `--tx #e8dccb` · `--mut #9a8a7b` · fonts `--nm` (Marcellus – event names) and `--nu` (Josefin Sans – dates/times). Headings/buttons use Cinzel.

## 4. Run locally

Requires Node 18+ (only for the convenience server) — or any static server.

```bash
cd ekagra-utsav26
npm start                      # serves ./public at http://localhost:3000
# or, without Node:
python3 -m http.server 3000 -d public
```

Opening `public/index.html` directly (double-click) also works; all paths are relative. Fonts need an internet connection.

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

`netlify.toml` is kept in case you move hosts; Vercel does not read it.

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

Intro with ENTER-only entry · embers · tab bar (Schedule/Events/Superpowers/Lots) · 21 date chips with default-to-today · schedule rows with timing and category badge · six event cards in order Simhastra, Kalakrithi, Akshara, Alankara, Alterverse, Imperium Royale · per-card List of Events + Rulebook (Imperium Royale: Rulebook only) · Akshara three-section flow · Alterverse “Submission date” header · six superpower cards with rules/example/allotted team · eight team medallions with lots sheet (event, theme, note per lot) · long-press zoom on cards · Instagram links (3 places) · reduced-motion support · responsive from small phones to desktop (single centred column on wide screens).

## 8. Claude and external dependencies

**Nothing in the code depends on Claude or the Artifact environment.** The project was scanned for Claude/Anthropic references, `window.storage`, `window.fs`, `fetch`, `XMLHttpRequest`, `localStorage`/`sessionStorage`/`IndexedDB` and WebSockets: **none are used.** There is no API key, no database and no server call.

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

* **Scorecards / leaderboard.** Needs a data source that organisers can update (Google Sheets + Apps Script, Supabase or Firebase). **Important:** the *Enigma* power (“hide your scorecard”) cannot be enforced in front-end code — hidden scores would still be visible in the network response. Serve scores from a backend that omits concealed teams.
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
