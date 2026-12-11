# Putul BD - Bangladesh's Puppet Theatre

An offline, bilingual (English / Bangla) guide to **putul nach**, Bangladesh's
puppet theatre - a folk art at least 1,000 years old that still plays in
village fairs, schoolyards and on television.

## The problem

Putul nach is one of Bengal's oldest performing arts, but there is no single,
plain-language guide to it: the four kinds of puppets, the troupes that still
perform, the masters who kept the art alive, the stories they tell, and how a
child can make a first puppet at home. What exists is scattered across
encyclopedia entries and newspaper features. Putul BD gathers the verified
record into one offline app a student, teacher or curious visitor can open
anywhere.

## Features

- **Guide** - what putul nach is, 6 verified facts with sources, an 8-event
  timeline (late 14th century -> 2010), and an 8-term glossary.
- **Puppet Types** - the 4 Banglapedia types (wire/string, stick/rod,
  tressed/beni, shadow) with how each is moved, materials, and size where the
  sources give one. The 3-vs-4 source difference is disclosed, not hidden
  (see Limitations).
- **Troupes** - 7 troupes from Brahmanbaria to Satkhira, with English/Bangla
  search, district filter, persisted favourites, and a detail panel per troupe.
- **Masters** - Mustafa Monwar, Dhan Miah, Balaram Rajbongshi, Bipin Majhi,
  Arthur Baptist & Eshita Jahangir, and Rashid Harun.
- **Stories** - 12 classic stories with a theme filter (mythology / folk /
  liberation / social), plus the 11 EPDC shows staged under Monwar.
- **Make Your Own** - two DIY paths (sock/glove puppet, simple string puppet),
  6 steps each, a 12-item materials checklist with progress and verdict, and a
  safety note (adult help with scissors/needles for children).
- **Quiz** - 10 questions drawn only from the verified facts, shuffled options,
  a per-answer fact, and a persisted best score.
- **My Putul** - favourite troupes, personal notes, and a show log (date
  validated, troupe, place) with JSON export, strict import, and typed-DELETE
  erase.
- **Offline & private** - pure static site, zero network requests, all data in
  localStorage. English/Bangla toggle persisted, Bengali digits in Bangla mode.

## Stack

Pure static HTML + CSS + vanilla JavaScript. No build step, no framework, no
external requests. `js/data.js` (content), `js/i18n.js` (UI strings),
`js/logic.js` (pure, testable logic), `js/app.js` (UI wiring).

## Install & run

```sh
# No install step. Serve the folder or open the file directly:
python3 -m http.server 8000
# then open http://localhost:8000/
# or open index.html directly in a browser.
```

## Testing

```sh
node tests/test.js            # unit tests (Node, no deps)
node tests/smoke.js 1280 900  # headless-Chrome smoke test, desktop
node tests/smoke.js 390 844   # headless-Chrome smoke test, mobile
```

Results (2026-12-11): unit tests **19 checks, 406 assertions, all pass**.
Smoke tests **pass at both 1280x900 and 390x844**: 0 console/page errors,
0 failed requests, 0 non-file requests, no horizontal overflow. Hand-verified
flows: troupe search (Brahmanbaria -> 2), district filter (Dhaka -> 2), troupe
detail panel, story theme filter, DIY checklist 2/12 -> 12/12, quiz answer +
advance, favourite + show log + note, export/import round-trip, wrong-app
import rejected, Bangla toggle with Bengali digits, persistence across reload.
See `TEST_RESULTS.md` for the full record.

## Deployment

Static site - publish the folder as-is on GitHub Pages (main branch, root) or
any static host.

## Limitations

- **Three or four types?** Banglapedia lists four puppet types (wire, stick,
  tressed, shadow). The Daily Star and the UNIMA World Encyclopedia of
  Puppetry Arts say three forms are common in Bangladesh (rod, string,
  glove). Both counts are shown in the app and in this README; neither is
  silently preferred.
- **Counts are as reported by the cited sources.** "About 50-60 teams,
  perhaps 10-12 perform regularly" is the Financial Express's figure; troupe
  founding dates marked "-" are not recorded in the sources used. The Dhaka
  Puppet Theatre per-show fee (about Tk 2,000) is the figure reported in the
  source, not a current rate.
- **DIY steps are the author's own instructions**, not a historical record.
- No prices (except the reported fee above), opening hours or phone numbers
  are listed - they change.
- All Bengali text in `js/*.js` is stored as `\uXXXX` escapes and in
  `index.html` as HTML entities, so every source file is pure ASCII (safe for
  the GitHub push API). The app renders full Bengali in the browser.

## Sources

Facts verified 11 December 2026 against: The Daily Star; Banglapedia;
UNIMA World Encyclopedia of Puppetry Arts; Financial Express; Sahapedia.

## Status

Factory run **#604** (renumbered twice at record time - the concurrent 16:00 slot recorded watermelon-bd as #601 and the 14:00 slot recorded nakshi-kantha-bd as #602 while this run was building, then the 18:00 slot recorded tea-garden-bd as #603 while Pages was being verified
run claims it first). Built, tested and ready to publish. Public repo +
GitHub Pages to follow.
