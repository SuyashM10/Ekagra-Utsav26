// Content & asset validator. Run: node scripts/check.mjs   (or: npm run check)
// Catches the mistakes most likely when editing public/js/data.js: bad dates, wrong category numbers,
// missing images, unknown team names, and CSS image classes that do not exist.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const pub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const read = (p) => fs.readFileSync(path.join(pub, p), 'utf8');
let errors = 0, warns = 0;
const bad = (m) => { console.error('✗ ' + m); errors++; };
const warn = (m) => { console.warn('! ' + m); warns++; };
const ok = (m) => console.log('✓ ' + m);

const html = read('index.html'), css = read('css/style.css'), dataSrc = read('js/data.js'), appSrc = read('js/app.js') + read('js/live.js');

// 1. every local file referenced by HTML/CSS exists
const refs = [...css.matchAll(/url\(\.\.\/([^)]+)\)/g)].map((m) => m[1])
  .concat([...html.matchAll(/(?:href|src)="(?!https?:|data:|#|mailto:)([^"]+)"/g)].map((m) => m[1]));
const missing = refs.filter((r) => !fs.existsSync(path.join(pub, r)));
missing.length ? missing.forEach((r) => bad('missing file: ' + r)) : ok(refs.length + ' local file references resolve');

// 2. data.js loads and has the expected shape
const D = vm.runInNewContext(dataSrc + ';({CATS,TEAMS,SP,DECK,DECK_ON,DECK_NEW,GA_ID,LOTS,S0,L,AV,ORDER,SUB,JP,JPROWS})');
const iso = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00'));
const nCat = D.CATS.length;
D.ORDER.forEach((i) => (i >= 0 && i < nCat) ? 0 : bad('ORDER has unknown category ' + i));
D.S0.forEach(([d, l]) => { iso(d) || bad('S0 bad date ' + d); l.forEach((r) => (r[1] >= 0 && r[1] < nCat) || bad('S0 bad category in ' + r[0])); });
D.L.forEach(([c, s, g, d, l]) => {
  iso(d) || bad('L bad date ' + d + ' (' + g + ')');
  (c >= 0 && c < nCat) || bad('L bad category ' + c);
  if (D.CATS[c] && D.CATS[c].sec) (D.CATS[c].sec[s] !== undefined) || bad('L bad section index ' + s + ' in category ' + c);
  l.forEach((e) => e[0] || bad('L event without name on ' + d));
});
Object.entries(D.SUB).forEach(([n, g]) => { const all = [...D.S0.flatMap(([, l]) => l), ...D.L.flatMap(([,,,, l]) => l)].map((r) => r[0]); all.some((x) => x.replace(/ \\(Day \\d\\)$/, '') === n) || bad('SUB key "' + n + '" matches no event name'); g.forEach(([h, l]) => (Array.isArray(l) && l.length && l.every((x) => typeof x === 'string')) || bad('SUB "' + n + '" needs a list of strings')); });
D.AV.forEach(([n, d]) => iso(d) || bad('AV bad date for ' + n));
D.SP.forEach((p) => (!p.rules || Array.isArray(p.rules)) || bad('Superpower "' + p.n + '": rules must be an array of strings'));
if (typeof D.GA_ID !== 'string' || (D.GA_ID && !/^G-[A-Z0-9]{4,}$/.test(D.GA_ID.trim()))) bad('GA_ID must be empty or a Google Analytics Measurement ID like "G-AB12CD34EF"');
D.DECK.forEach((d) => { if (!Array.isArray(d.cards) || d.cards.length !== 5) bad('Royal Deck "' + d.n + '": needs exactly 5 cards'); for (const f of [d.k, ...[1, 2, 3, 4, 5].map((j) => d.k + '-' + j)]) if (!fs.existsSync(path.join(pub, 'assets/img/deck', f + '.webp'))) bad('Royal Deck art missing: deck/' + f + '.webp'); });
D.SP.forEach((p) => (!p.team || D.TEAMS.some((t) => t.n === p.team)) || bad('Superpower "' + p.n + '" refers to unknown team "' + p.team + '"'));
Object.values(D.LOTS).forEach((g) => Object.entries(g).forEach(([k, l]) => l.forEach((e) => (Array.isArray(e) && e.length >= 2 && e.length <= 3 && e.every((x) => typeof x === 'string' && x)) || bad('LOTS entry in "' + k + '" must be [event, theme, optional note]: ' + JSON.stringify(e)))));
Object.keys(D.LOTS).forEach((k) => D.TEAMS.some((t) => t.n === k) || bad('LOTS has unknown team "' + k + '"'));
Object.keys(D.JP).forEach((k) => D.TEAMS.some((t) => t.n === k) || bad('JP (jackpots) has unknown team "' + k + '"'));
D.JPROWS.flat().forEach((k, i, a) => { D.TEAMS.some((t) => t.n === k) || bad('JPROWS has unknown team "' + k + '"'); a.indexOf(k) === i || bad('JPROWS lists "' + k + '" twice'); });
Object.entries(D.JP).forEach(([k, g]) => Object.entries(g).forEach(([c, l]) => { D.CATS.some((x) => x.n === c) || bad('JP "' + k + '" has unknown category "' + c + '"');
  l.forEach((e) => (c === 'Simhastra' ? Array.isArray(e) && e.length === 2 && ['Boys', 'Girls'].includes(e[0]) && typeof e[1] === 'string' && e[1] : typeof e === 'string' && e) || bad('JP "' + k + '" › ' + c + ': bad item ' + JSON.stringify(e))); }));
D.TEAMS.forEach((t) => !t.bn || fs.existsSync(path.join(pub, 'assets/img/teams', t.bn)) || bad('Team "' + t.n + '" banner not found: assets/img/teams/' + t.bn));
D.TEAMS.forEach((t) => !t.with || D.TEAMS.some((u) => u.n === t.with && !u.with) || bad('Team "' + t.n + '" is counted under unknown team "' + t.with + '"'));
ok('data shape: ' + nCat + ' categories, ' + D.L.reduce((s, x) => s + x[4].length, 0) + ' timed events, ' + D.AV.length + ' Alterverse events, ' + D.TEAMS.length + ' teams, ' + D.SP.length + ' superpowers');

// 3. every card needing a rulebook link has one
D.ORDER.forEach((i) => { const c = D.CATS[i];
  if (c.sec) c.sec.forEach((s) => s.rb || warn('no rulebook link for section ' + s.n));
  else if (!c.rb) warn('no rulebook link for ' + c.n); });

// 4. image classes used in data exist in the stylesheet
const classes = [...D.CATS.map((c) => c.c), ...D.TEAMS.map((t) => t.c), ...D.SP.map((p) => p.c)];
classes.forEach((c) => css.includes('.' + c + '{background-image') || bad('no CSS image rule for class .' + c));

// 5. element ids used by app.js exist in index.html
[...new Set([...appSrc.matchAll(/\$\("#([\w-]+)"\)/g)].map((m) => m[1]))]
  .forEach((id) => html.includes('id="' + id + '"') || bad('app.js uses #' + id + ' but index.html has no such id'));

console.log(`\n${errors} error(s), ${warns} warning(s)`);
process.exit(errors ? 1 : 0);
