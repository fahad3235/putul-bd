# Putul BD - Test Results

Run: factory run #601 (placeholder), 2026-12-11, Asia/Dhaka.
Build: `~/workspace/muse-project-factory/builds/putul-bd/`

## Unit tests (Node, no dependencies)

Command: `node tests/test.js`

Result: **19 checks, 406 assertions, ALL PASS** (0 failures).

- i18n en/bn identical keys, all non-empty
- facts: 6 with en/bn/source, verified numbers (1,000 years; late 14th century;
  up to 9 strings; 29 June 2026; 50-60 teams; 10-12 regular; Parul/Bagha/Mini)
- timeline: 8 events, 1947/1971/1975/1997/1998/2002/2010, 2010 festival 10 troupes
- glossary: 8 terms, beni putul (Bogura-Rajshahi origin, tied together) + jatra + EPDC
- types: 4 (wire/stick/tressed/shadow), wire 0.3-1 m, up to 9 strings, shadow lamp+screen
- troupes: 7 unique ids, 5 districts, 2 Brahmanbaria / 2 Dhaka, Royal Bina 30 puppets
  + horse race/violin player acts, Dhaka Puppet Theatre founded 2002, 6 months-1 year
  build time, ~2,000 taka fee, Kathuriya Jolpori, Shonar Bangla 16 members, Monir
  Hossain 28 years, Tulai formerly "The New China Putul Nach"
- masters: 6, Monwar died 29 June 2026 aged 90, Parul/Bagha/Mini ~12 years,
  Balaram started age 11, 5-6 shows/year, Kartik-Chaitra Sankranti tour,
  Bipin Majhi brought putul nach to Brahmanbaria, Rashid Harun at Jahangirnagar University
- stories: 12, mythology 5 / folk 5 / liberation 1 / social 1
- epdc: 11 shows incl. Momer Putul + Shantir Payra
- diy: sock + string paths, 6 steps and 6 materials each, 12 materials total, unique ids
- quiz: 10 questions, 4 options each, answers vary across slots, Q3 fact discloses
  the 3-vs-4 source difference
- validateShow: future date / bad troupe / empty place rejected, valid accepted
- validateNote: empty / >200 chars rejected, 200 chars accepted
- validateImport: wrong app / bad shape rejected, valid putul-bd export accepted
- filterTroupes: Brahmanbaria search -> 2, Dhaka filter -> 2, fav-only -> 1,
  Bangla search -> 2, founder search works
- filterStories: mythology 5, folk 5, liberation 1, all 12
- diyProgress + checklistVerdict: 12/12 ready, 8/12 almost, 2/12 plan
- bnDigits: 123 -> 123, fmtNum respects lang
- shuffle: same elements, new array

## Smoke tests (headless Chrome, raw CDP over file://)

Harness: `tests/smoke.js` against `headless_shell-1187`.
Screenshots: `tests/smoke-1280x900.png`, `tests/smoke-390x844.png`.

### Desktop - 1280x900 - SMOKE PASS (46 checks, 0 failures)
### Mobile - 390x844 - SMOKE PASS (46 checks, 0 failures)

Both widths verified identically:

- No console errors / exceptions; no failed requests
- Hero stats 6/4/7/10 (facts / types / troupes / quiz)
- 6 fact cards; verified numbers present (1,000 years, 9 strings, Brahmanbaria,
  29 June 2026, 50-60 teams); Banglapedia cited
- 8 timeline events (1947, 2010, 10 troupes)
- 8 glossary terms (Beni putul, Jatra, EPDC)
- 4 type rows (0.3-1 m, 9 strings, lamp and screen); 3-vs-4 source note disclosed
- 7 troupe cards; 6 master cards (Monwar, Dhan Miah, Balaram, Bipin)
- 12 story cards; 11 EPDC shows (Momer Putul, Shantir Payra)
- 2 DIY paths; 12 DIY steps (6+6); 12 materials checklist items; 8 tabs
- Troupe search "Brahmanbaria" -> 2; Dhaka district filter -> 2; Royal Bina detail
  panel (Shamim Miah, Horse race, 30 puppets); no-match message for "zzz"
- Story theme filter: mythology -> 5, liberation -> 1
- DIY checklist 2/12 -> plan verdict; 12/12 -> ready verdict; reset works
- Quiz starts with 4 options; correct answer shows "Correct!" + fact; advances to Q2
- Favourite Royal Bina star toggles on; Shonar Bangla show at Charukola fair added;
  note added; export JSON contains putul-bd + show + note; wrong-app import rejected,
  log untouched
- Bangla toggle translates UI; Bengali digits in stats; Bangla troupe name shown
- Persistence across reload: favourite, show and note all survive
- Zero non-file network requests (12 file:// requests seen)
- No horizontal overflow

## Parent verification (2026-12-11 ~17:14 +06, re-run by parent agent)

- `node tests/test.js` re-run: **19 checks, 406 assertions, ALL PASS**.
- `node tests/smoke.js 1280 900` re-run: **SMOKE PASS** (46 checks).
- `node tests/smoke.js 390 844` re-run: **SMOKE PASS** (46 checks).
- ASCII re-check: no non-ASCII bytes in any source file.

## Repairs

None required. First run of both unit tests and both smoke tests passed with
0 failures - no repair cycles used.

## ASCII-safety check

`grep -rP '[^\x00-\x7F]'` over all source files (`js/*.js`, `index.html`,
`css/*.css`, `tests/*.js`): **no non-ASCII bytes** - all Bengali is `\uXXXX`
escapes in JS and HTML entities in `index.html`, safe for the GitHub push API.
