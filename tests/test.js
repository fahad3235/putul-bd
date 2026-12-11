// putul-bd - node unit tests. Run: node tests/test.js
const D = require('../js/data.js');
const I18N = require('../js/i18n.js');
const L = require('../js/logic.js');
const assert = require('assert');
let n = 0, asserts = 0;
function check(name, fn) {
  n++;
  try { fn(); console.log('ok - ' + name); }
  catch (e) { console.log('FAIL - ' + name + ': ' + e.message); process.exitCode = 1; }
}
const eq = (a, b, m) => { asserts++; assert.strictEqual(a, b, m); };
const ok = (v, m) => { asserts++; assert.ok(v, m); };

// 1. i18n parity
check('i18n en/bn identical keys, all non-empty', () => {
  const ek = Object.keys(I18N.en).sort(), bk = Object.keys(I18N.bn).sort();
  assert.deepStrictEqual(ek, bk, 'key sets differ');
  ok(ek.length >= 80, 'expected >= 80 i18n keys, got ' + ek.length);
  for (const k of ek) {
    for (const side of ['en', 'bn']) {
      ok(String(I18N[side][k]).trim().length > 0, side + ' empty: ' + k);
    }
  }
});

// 2. Facts: 6, verified numbers, sources present
check('facts: 6 with en/bn/source, verified numbers', () => {
  eq(D.facts.length, 6);
  for (const f of D.facts) {
    ok(f.en && f.bn && f.src, 'fact missing field: ' + f.id);
  }
  const all = D.facts.map(f => f.en).join(' ');
  ok(/1,000 years/.test(all), 'facts give 1,000 years');
  ok(/late 14th century/.test(all), 'facts give late 14th century');
  ok(/up to 9 strings/.test(all), 'facts give up to 9 strings');
  ok(/29 June 2026/.test(all), 'facts give Monwar death 29 June 2026');
  ok(/50\u201360 teams/.test(all), 'facts give 50-60 teams');
  ok(/10\u201312 perform regularly/.test(all), 'facts give 10-12 regular');
  ok(/Brahmanbaria/.test(all), 'facts name Brahmanbaria');
  ok(/Parul, Bagha and Mini/.test(all), 'facts name Parul, Bagha and Mini');
});

// 3. Timeline: 8 events, key years
check('timeline: 8 events, 1947/1971/1975/1997/1998/2002/2010', () => {
  eq(D.timeline.length, 8);
  const years = D.timeline.map(e => e.year).join(' ');
  ok(/1947/.test(years) && /1971/.test(years) && /1975/.test(years), 'timeline has 1947/1971/1975');
  ok(/1997/.test(years) && /1998/.test(years) && /2002/.test(years) && /2010/.test(years), 'timeline has 1997/1998/2002/2010');
  ok(/10 troupes/.test(D.timeline.find(e => e.year === '2010').en), '2010 festival had 10 troupes');
  for (const e of D.timeline) ok(e.en && e.bn && e.year && e.yearBn, 'timeline entry bilingual: ' + e.year);
});

// 4. Glossary: 8 terms, beni putul nuance
check('glossary: 8 terms, beni putul + jatra explained', () => {
  eq(D.glossary.length, 8);
  const beni = D.glossary.find(g => g.termEn === 'Beni putul');
  ok(beni && /Bogura/.test(beni.defEn), 'beni putul names Bogura-Rajshahi origin');
  ok(beni && /tied together/.test(beni.defEn), 'beni putul is tied together');
  const jatra = D.glossary.find(g => g.termEn === 'Jatra');
  ok(jatra && /14th century/.test(jatra.defEn), 'jatra ties to 14th century');
  const epdc = D.glossary.find(g => g.termEn === 'EPDC');
  ok(epdc && /Monwar/.test(epdc.defEn), 'EPDC names Monwar');
});

// 5. Types: 4 Banglapedia types, wire size/strings
check('types: 4 (wire/stick/tressed/shadow), wire 0.3-1 m, 9 strings', () => {
  eq(D.types.length, 4);
  eq(D.types.map(t => t.id).join(','), 'wire,stick,tressed,shadow');
  const wire = D.types.find(t => t.id === 'wire');
  ok(/0.3\u20131 m/.test(wire.sizeEn), 'wire size 0.3-1 m');
  ok(/9 strings/.test(wire.sizeEn), 'wire up to 9 strings');
  const shadow = D.types.find(t => t.id === 'shadow');
  ok(/lamp and a screen/.test(shadow.howEn), 'shadow uses lamp + screen');
  for (const t of D.types) {
    ok(t.en && t.bn && t.howEn && t.howBn && t.matEn && t.sizeEn, 'type missing field: ' + t.id);
  }
});

// 6. Troupes: 7, unique ids, districts, Royal Bina + Dhaka PT details
check('troupes: 7 unique ids, districts, Royal Bina 30 puppets, Dhaka PT 2002', () => {
  eq(D.troupes.length, 7);
  const ids = new Set(D.troupes.map(t => t.id));
  eq(ids.size, 7, 'troupe ids must be unique');
  const dists = new Set(D.troupes.map(t => t.district));
  ok(dists.has('Brahmanbaria') && dists.has('Dinajpur') && dists.has('Dhaka') && dists.has('Satkhira') && dists.has('Bikrampur'), 'all 5 districts present');
  eq(D.troupes.filter(t => t.district === 'Brahmanbaria').length, 2, '2 Brahmanbaria troupes');
  eq(D.troupes.filter(t => t.district === 'Dhaka').length, 2, '2 Dhaka troupes');
  const royal = D.troupes.find(t => t.id === 'royal-bina');
  ok(/30 puppets/.test(royal.detailEn), 'Royal Bina has 30 puppets');
  ok(/horse race/.test(royal.showsEn.toLowerCase()), 'Royal Bina signature acts include horse race');
  ok(/violin player/.test(royal.showsEn.toLowerCase()), 'Royal Bina signature acts include violin player');
  const dpt = D.troupes.find(t => t.id === 'dhaka-pt');
  eq(dpt.founded, '2002');
  ok(/6 months\u20131 year/.test(dpt.detailEn), 'puppet build time 6 months-1 year');
  ok(/2,000/.test(dpt.detailEn), 'per-show fee about 2,000 taka');
  ok(/Kathuriya Jolpori/.test(dpt.detailEn), 'first productions named');
  const shonar = D.troupes.find(t => t.id === 'shonar');
  ok(/16 members/.test(shonar.detailEn), 'Shonar Bangla 16 members');
  ok(/28 years/.test(shonar.founderEn), 'Monir Hossain 28 years');
  const tulai = D.troupes.find(t => t.id === 'tulai');
  ok(/New China Putul Nach/.test(tulai.detailEn), 'Tulai formerly New China');
});

// 7. Masters: 6, Monwar + Balaram details
check('masters: 6, Monwar 29 June 2026 aged 90, Balaram age 11', () => {
  eq(D.masters.length, 6);
  const monwar = D.masters.find(m => m.id === 'monwar');
  ok(/29 June 2026/.test(monwar.bioEn), 'Monwar died 29 June 2026');
  ok(/aged 90/.test(monwar.bioEn), 'Monwar aged 90');
  ok(/about 12 years/.test(monwar.bioEn), 'Parul/Bagha/Mini about 12 years');
  const balaram = D.masters.find(m => m.id === 'balaram');
  ok(/age 11/.test(balaram.roleEn), 'Balaram started at age 11');
  ok(/5\u20136 shows a year/.test(balaram.bioEn), 'Balaram 5-6 shows a year');
  ok(/Kartik to Chaitra Sankranti/.test(balaram.bioEn), 'Balaram tour Kartik-Chaitra');
  const bipin = D.masters.find(m => m.id === 'bipin');
  ok(/Brahmanbaria/.test(bipin.bioEn), 'Bipin Majhi brought putul nach to Brahmanbaria');
  const harun = D.masters.find(m => m.id === 'harun');
  ok(/Jahangirnagar University/.test(harun.roleEn), 'Rashid Harun at JU');
});

// 8. Stories: 12, theme counts 5/5/1/1
check('stories: 12, mythology 5, folk 5, liberation 1, social 1', () => {
  eq(D.stories.length, 12);
  eq(D.stories.filter(s => s.theme === 'mythology').length, 5);
  eq(D.stories.filter(s => s.theme === 'folk').length, 5);
  eq(D.stories.filter(s => s.theme === 'liberation').length, 1);
  eq(D.stories.filter(s => s.theme === 'social').length, 1);
  ok(D.stories.some(s => s.id === 'ekatur'), 'Ekaturer Pala present');
  ok(/education, family planning/.test(D.stories.find(s => s.id === 'social').noteEn.toLowerCase()), 'social plays cover education + family planning');
  for (const s of D.stories) ok(s.en && s.bn && s.noteEn && s.noteBn, 'story missing field: ' + s.id);
});

// 9. EPDC: 11 shows
check('epdc: 11 shows incl. Momer Putul + Shantir Payra', () => {
  eq(D.epdc.length, 11);
  const names = D.epdc.map(s => s.en).join(',');
  ok(/Momer Putul/.test(names) && /Shantir Payra/.test(names) && /Pandit O Majhi/.test(names), 'EPDC names present');
  for (const s of D.epdc) ok(s.en && s.bn, 'EPDC show bilingual');
});

// 10. DIY: 2 paths, 6 steps + 6 materials each, EN/BN match
check('diy: sock + string, 6 steps and 6 materials each', () => {
  eq(Object.keys(D.diy).length, 2);
  for (const key of ['sock', 'string']) {
    const p = D.diy[key];
    eq(p.stepsEn.length, 6, key + ' 6 EN steps');
    eq(p.stepsBn.length, 6, key + ' 6 BN steps');
    eq(p.materials.length, 6, key + ' 6 materials');
    ok(p.introEn && p.introBn, key + ' intro bilingual');
  }
  const allMats = D.diy.sock.materials.concat(D.diy.string.materials);
  eq(allMats.length, 12, '12 materials total');
  eq(new Set(allMats.map(m => m.id)).size, 12, 'material ids unique');
});

// 11. Quiz: 10 questions, 4 options, answers vary, facts
check('quiz: 10 questions, 4 options each, varied answers, facts', () => {
  eq(D.quiz.length, 10);
  for (const q of D.quiz) {
    eq(q.optsEn.length, 4, '4 EN options');
    eq(q.optsBn.length, 4, '4 BN options');
    ok(q.a >= 0 && q.a < 4, 'answer index in range');
    ok(q.factEn && q.factBn, 'fact present');
    ok(q.qEn && q.qBn, 'question bilingual');
  }
  const answers = D.quiz.map(q => q.a);
  ok(new Set(answers).size >= 3, 'answers vary, not all the same slot: ' + answers.join(','));
  eq(D.quiz[0].optsEn[D.quiz[0].a], 'At least 1,000 years');
  eq(D.quiz[2].optsEn[D.quiz[2].a], 'Four');
  eq(D.quiz[3].optsEn[D.quiz[3].a], '0.3\u20131 m');
  eq(D.quiz[7].optsEn[D.quiz[7].a], 'Parul, Bagha and Mini');
  eq(D.quiz[9].optsEn[D.quiz[9].a], 'About 50\u201360');
  ok(/three forms are common/.test(D.quiz[2].factEn), 'Q3 fact discloses the 3-vs-4 difference');
});

// 12. Show-log validation
check('validateShow: future date / bad troupe / empty place', () => {
  const ids = D.troupes.map(t => t.id);
  const good = { date: '2026-12-10', troupe: 'royal-bina', place: 'Charukola fair' };
  eq(L.validateShow(good, '2026-12-11', ids).length, 0);
  ok(L.validateShow({ ...good, date: '2026-12-12' }, '2026-12-11', ids).includes('invalidDate'));
  ok(L.validateShow({ ...good, troupe: '' }, '2026-12-11', ids).includes('invalidTroupe'));
  ok(L.validateShow({ ...good, troupe: 'nope' }, '2026-12-11', ids).includes('invalidTroupe'));
  ok(L.validateShow({ ...good, place: '  ' }, '2026-12-11', ids).includes('invalidPlace'));
});

// 13. Note validation
check('validateNote: empty / >200 chars / ok', () => {
  eq(L.validateNote(''), 'invalidNote');
  eq(L.validateNote('   '), 'invalidNote');
  eq(L.validateNote('x'.repeat(201)), 'invalidNote');
  eq(L.validateNote('x'.repeat(200)), null, '200-char note ok');
  eq(L.validateNote('Great show'), null);
});

// 14. Import validation
check('validateImport: wrong app / bad shape / valid', () => {
  eq(L.validateImport({ app: 'papaya-bd', state: {} }), 'wrongApp');
  eq(L.validateImport({ state: {} }), 'importBad');
  eq(L.validateImport(null), 'importBad');
  eq(L.validateImport({ app: 'putul-bd', state: { favourites: [], shows: [], notes: [] } }), null);
  eq(L.validateImport({ app: 'putul-bd', state: { shows: [{ date: 'x' }] } }), 'importBad');
  eq(L.validateImport({ app: 'putul-bd', state: { shows: [{ date: '2026-08-01', troupe: 'royal-bina', place: 'Fair' }] } }), null);
  eq(L.validateImport({ app: 'putul-bd', state: { notes: [{ text: 'hi' }] } }), null);
  eq(L.validateImport({ app: 'putul-bd', state: { notes: [{ noText: 1 }] } }), 'importBad');
});

// 15. Troupe search/filter
check('filterTroupes: Brahmanbaria -> 2, Dhaka filter -> 2, fav-only, Bangla search', () => {
  eq(L.filterTroupes(D.troupes, 'Brahmanbaria', 'all', false, []).length, 2);
  eq(L.filterTroupes(D.troupes, '', 'Dhaka', false, []).length, 2);
  eq(L.filterTroupes(D.troupes, '', 'all', true, ['royal-bina']).length, 1);
  eq(L.filterTroupes(D.troupes, 'zzz', 'all', false, []).length, 0);
  eq(L.filterTroupes(D.troupes, '\u09a2\u09be\u0995\u09be', 'all', false, []).length, 2, 'Bangla search Dhaka matches 2');
  eq(L.filterTroupes(D.troupes, 'Dutta', 'all', false, []).length, 1, 'founder search works');
});

// 16. Story theme filter
check('filterStories: mythology 5, folk 5, liberation 1, all 12', () => {
  eq(L.filterStories(D.stories, 'mythology').length, 5);
  eq(L.filterStories(D.stories, 'folk').length, 5);
  eq(L.filterStories(D.stories, 'liberation').length, 1);
  eq(L.filterStories(D.stories, 'social').length, 1);
  eq(L.filterStories(D.stories, 'all').length, 12);
});

// 17. DIY progress + checklist verdict bands (12 materials)
check('diyProgress + checklistVerdict: 12/12 ready, 8/12 almost, 2/12 plan', () => {
  eq(L.diyProgress(12, 12).pct, 100);
  eq(L.diyProgress(6, 12).pct, 50);
  eq(L.diyProgress(0, 12).pct, 0);
  eq(L.checklistVerdict(12, 12), 'ready');
  eq(L.checklistVerdict(8, 12), 'almost');
  eq(L.checklistVerdict(7, 12), 'plan');
  eq(L.checklistVerdict(2, 12), 'plan');
  eq(L.checklistVerdict(0, 12), 'plan');
});

// 18. Bengali digits
check('bnDigits: 123 -> \u09e7\u09e8\u09e9, fmtNum respects lang', () => {
  eq(L.bnDigits('123'), '\u09e7\u09e8\u09e9');
  eq(L.bnDigits('0.3\u20131'), '\u09e6.\u09e9\u2013\u09e7');
  eq(L.fmtNum(201, 'bn'), '\u09e8\u09e6\u09e7');
  eq(L.fmtNum(201, 'en'), '201');
});

// 19. Shuffle keeps all elements, returns a copy
check('shuffle: same elements, new array', () => {
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const s = L.shuffle(a);
  eq(s.length, 10);
  assert.deepStrictEqual(s.slice().sort((x, y) => x - y), a);
  ok(s !== a, 'returns a copy');
});

console.log('\n' + n + ' checks, ' + asserts + ' assertions, ' + (process.exitCode ? 'FAILURES' : 'ALL PASS'));
