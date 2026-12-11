// putul-bd \u2014 pure logic (no DOM). Testable in Node; also used by app.js.
const LOGIC = {
  // Bengali digits 0-9
  bnDigits(s) {
    return String(s).replace(/[0-9]/g, d => '\u09e6\u09e7\u09e8\u09e9\u09ea\u09eb\u09ec\u09ed\u09ee\u09ef'[+d]);
  },
  fmtNum(n, lang) {
    return lang === 'bn' ? LOGIC.bnDigits(n) : String(n);
  },
  // Shuffle a copy (Fisher-Yates)
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  // Show-log validation. Returns an array of error keys (empty = valid).
  validateShow(s, todayStr, troupeIds) {
    const errs = [];
    if (!s.date || s.date > todayStr) errs.push('invalidDate');
    if (!s.troupe || !troupeIds.includes(s.troupe)) errs.push('invalidTroupe');
    if (!s.place || !String(s.place).trim()) errs.push('invalidPlace');
    return errs;
  },
  // Note validation (max 200 chars, non-empty)
  validateNote(text) {
    if (!text || !String(text).trim()) return 'invalidNote';
    if (String(text).length > 200) return 'invalidNote';
    return null;
  },
  // Strict import validation for putul-bd exports
  validateImport(obj) {
    if (!obj || typeof obj !== 'object') return 'importBad';
    if (obj.app !== 'putul-bd') return obj.app ? 'wrongApp' : 'importBad';
    const st = obj.state;
    if (!st || typeof st !== 'object') return 'importBad';
    if (st.favourites && !Array.isArray(st.favourites)) return 'importBad';
    if (st.shows && !Array.isArray(st.shows)) return 'importBad';
    if (st.notes && !Array.isArray(st.notes)) return 'importBad';
    if (st.checklist && typeof st.checklist !== 'object') return 'importBad';
    if (st.shows) {
      for (const s of st.shows) {
        if (!s || typeof s !== 'object' || !s.date || !s.troupe || !s.place) return 'importBad';
      }
    }
    if (st.notes) {
      for (const n of st.notes) {
        if (!n || typeof n !== 'object' || typeof n.text !== 'string') return 'importBad';
      }
    }
    return null;
  },
  // Search troupes in EN/BN/district, plus district filter + favourites-only
  filterTroupes(troupes, q, district, favOnly, favs) {
    const needle = (q || '').trim().toLowerCase();
    return troupes.filter(tr => {
      if (district && district !== 'all' && tr.district !== district) return false;
      if (favOnly && !favs.includes(tr.id)) return false;
      if (!needle) return true;
      const hay = (tr.en + ' ' + tr.bn + ' ' + tr.district + ' ' + tr.districtBn + ' ' + tr.founderEn).toLowerCase();
      return hay.includes(needle);
    });
  },
  // Filter stories by theme (mythology / folk / liberation / social)
  filterStories(stories, theme) {
    if (!theme || theme === 'all') return stories.slice();
    return stories.filter(s => s.theme === theme);
  },
  // Materials checklist progress
  diyProgress(done, total) {
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  },
  // Checklist verdict bands
  checklistVerdict(done, total) {
    if (done === total) return 'ready';
    if (done >= Math.ceil(total * 0.6)) return 'almost';
    return 'plan';
  }
};
if (typeof module !== 'undefined') module.exports = LOGIC;
