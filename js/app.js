// putul-bd \u2014 UI wiring. DATA / I18N / LOGIC are loaded before this file.
(function () {
  'use strict';
  var KEY = 'putul-bd-v1';
  var state = { lang: 'en', favourites: [], shows: [], notes: [], checklist: {}, quizBest: 0, quiz: null };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var s = JSON.parse(raw); if (s && typeof s === 'object') state = Object.assign(state, s); }
  } catch (e) { /* fresh start */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function t(k) { return (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k; }
  function L() { return state.lang; }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return LOGIC.fmtNum(n, L()); }
  function pick(en, bn) { return L() === 'bn' ? bn : en; }

  // ---- i18n ----
  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    $('langBtn').textContent = L() === 'en' ? '\u09ac\u09be\u0982\u09b2\u09be' : 'English';
    document.documentElement.lang = L() === 'bn' ? 'bn' : 'en';
  }

  // ---- hero stats ----
  function renderHero() {
    $('stats').innerHTML =
      stat(DATA.facts.length, t('statFacts')) +
      stat(DATA.types.length, t('statTypes')) +
      stat(DATA.troupes.length, t('statTroupes')) +
      stat(DATA.quiz.length, t('statQuiz'));
    function stat(v, label) {
      return '<div class="stat"><strong>' + esc(num(v)) + '</strong><span>' + esc(label) + '</span></div>';
    }
  }

  // ---- guide ----
  function renderGuide() {
    $('fact-grid').innerHTML = DATA.facts.map(function (f) {
      return '<div class="fact"><p>' + esc(pick(f.en, f.bn)) + '</p><p class="src"><b>' + esc(t('sourceLabel')) + ':</b> ' + esc(f.src) + '</p></div>';
    }).join('');
    $('timeline').innerHTML = DATA.timeline.map(function (e) {
      return '<div class="tl"><b>' + esc(pick(e.year, e.yearBn)) + '</b><span>' + esc(pick(e.en, e.bn)) + '</span></div>';
    }).join('');
    $('glossary').innerHTML = DATA.glossary.map(function (g) {
      return '<div class="fact"><p><b>' + esc(pick(g.termEn, g.termBn)) + '</b> \u2014 ' + esc(pick(g.defEn, g.defBn)) + '</p></div>';
    }).join('');
  }

  // ---- puppet types ----
  function renderTypes() {
    $('type-body').innerHTML = DATA.types.map(function (ty) {
      return '<tr><td><b>' + esc(pick(ty.en, ty.bn)) + '</b><br><span class="muted">' + esc(pick(ty.noteEn, ty.noteBn)) + '</span></td>' +
        '<td>' + esc(pick(ty.howEn, ty.howBn)) + '</td>' +
        '<td>' + esc(pick(ty.matEn, ty.matBn)) + '</td>' +
        '<td>' + esc(pick(ty.sizeEn, ty.sizeBn)) + '</td></tr>';
    }).join('');
  }

  // ---- troupes ----
  var troupeDistrict = 'all';
  var selectedTroupe = null;
  function troupeById(id) {
    return DATA.troupes.filter(function (x) { return x.id === id; })[0];
  }
  function renderTroupes() {
    var q = $('tr-search').value;
    var favOnly = $('fav-only').checked;
    var list = LOGIC.filterTroupes(DATA.troupes, q, troupeDistrict, favOnly, state.favourites);
    $('tr-nomatch').hidden = list.length !== 0;
    $('tr-grid').innerHTML = list.map(function (tr) {
      var on = state.favourites.includes(tr.id);
      return '<div class="fact troupe' + (selectedTroupe === tr.id ? ' sel' : '') + '">' +
        '<button class="star' + (on ? ' on' : '') + '" data-fav="' + tr.id + '" type="button" aria-label="Favourite ' + esc(tr.en) + '">\u2605</button>' +
        '<h4><button class="linklike" data-troupe="' + tr.id + '" type="button">' + esc(pick(tr.en, tr.bn)) + '</button></h4>' +
        '<p class="sci">' + esc(pick(tr.district, tr.districtBn)) + ' \u00b7 ' + esc(t('foundedLabel')) + ': ' + esc(pick(tr.founded, tr.foundedBn)) + '</p>' +
        '<p>' + esc(pick(tr.detailEn, tr.detailBn)) + '</p></div>';
    }).join('');
    renderTroupeDetail();
    renderFavs();
  }
  function renderTroupeDetail() {
    var box = $('tr-detail');
    if (!selectedTroupe) { box.innerHTML = ''; box.hidden = true; return; }
    var tr = troupeById(selectedTroupe);
    if (!tr) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<h3>' + esc(pick(tr.en, tr.bn)) + '</h3>' +
      '<p><b>' + esc(pick(tr.district, tr.districtBn)) + '</b> \u00b7 ' + esc(t('foundedLabel')) + ': ' + esc(pick(tr.founded, tr.foundedBn)) + '</p>' +
      '<p><b>' + esc(t('founderLabel')) + ':</b> ' + esc(pick(tr.founderEn, tr.founderBn)) + '</p>' +
      '<p>' + esc(pick(tr.detailEn, tr.detailBn)) + '</p>' +
      (pick(tr.showsEn, tr.showsBn) ? '<p><b>' + esc(t('showsLabel')) + ':</b> ' + esc(pick(tr.showsEn, tr.showsBn)) + '</p>' : '');
  }
  function renderFavs() {
    var favs = DATA.troupes.filter(function (tr) { return state.favourites.includes(tr.id); });
    $('fav-empty').hidden = favs.length !== 0;
    $('fav-grid').innerHTML = favs.map(function (tr) {
      return '<div class="fact"><p><b>' + esc(pick(tr.en, tr.bn)) + '</b> <span class="muted">' + esc(pick(tr.district, tr.districtBn)) + '</span></p></div>';
    }).join('');
  }

  // ---- masters ----
  function renderMasters() {
    $('master-grid').innerHTML = DATA.masters.map(function (m) {
      return '<div class="fact"><h4>' + esc(pick(m.en, m.bn)) + '</h4>' +
        '<p class="sci">' + esc(pick(m.roleEn, m.roleBn)) + '</p>' +
        '<p>' + esc(pick(m.bioEn, m.bioBn)) + '</p></div>';
    }).join('');
  }

  // ---- stories ----
  var storyTheme = 'all';
  function renderStories() {
    var list = LOGIC.filterStories(DATA.stories, storyTheme);
    $('story-grid').innerHTML = list.map(function (s) {
      return '<div class="fact"><p><b>' + esc(pick(s.en, s.bn)) + '</b> <span class="tag">' + esc(t('theme' + s.theme.charAt(0).toUpperCase() + s.theme.slice(1))) + '</span></p>' +
        '<p class="muted">' + esc(pick(s.noteEn, s.noteBn)) + '</p></div>';
    }).join('');
    $('epdc-list').innerHTML = DATA.epdc.map(function (s) {
      return '<li>' + esc(pick(s.en, s.bn)) + '</li>';
    }).join('');
  }

  // ---- DIY ----
  var diyMaterials = DATA.diy.sock.materials.concat(DATA.diy.string.materials);
  function renderDIY() {
    $('diy-paths').innerHTML = ['sock', 'string'].map(function (key) {
      var p = DATA.diy[key];
      var steps = (L() === 'bn' ? p.stepsBn : p.stepsEn).map(function (s, i) {
        return '<li>' + esc(s) + '</li>';
      }).join('');
      var mats = p.materials.map(function (m) {
        return '<li>' + esc(pick(m.en, m.bn)) + '</li>';
      }).join('');
      return '<div class="card"><h3>' + esc(pick(p.en, p.bn)) + '</h3>' +
        '<p>' + esc(pick(p.introEn, p.introBn)) + '</p>' +
        '<h3>' + esc(t('materialsTitle')) + '</h3><ul>' + mats + '</ul>' +
        '<h3>' + esc(t('stepsTitle')) + '</h3><ol>' + steps + '</ol></div>';
    }).join('');
    $('diy-list').innerHTML = diyMaterials.map(function (m) {
      var done = !!state.checklist[m.id];
      var path = m.id.indexOf('sock-') === 0 ? DATA.diy.sock : DATA.diy.string;
      return '<label class="check"><input type="checkbox" data-check="' + m.id + '"' + (done ? ' checked' : '') + '><span>' + esc(pick(m.en, m.bn)) + ' <span class="muted">(' + esc(pick(path.en, path.bn)) + ')</span></span></label>';
    }).join('');
    renderDIYVerdict();
  }
  function renderDIYVerdict() {
    var done = diyMaterials.filter(function (m) { return state.checklist[m.id]; }).length;
    var total = diyMaterials.length;
    var v = LOGIC.checklistVerdict(done, total);
    var el = $('diy-verdict');
    el.textContent = num(done) + ' / ' + num(total) + ' ' + t('checklistDone') + ' \u2014 ' + t(v === 'ready' ? 'verdictReady' : v === 'almost' ? 'verdictAlmost' : 'verdictPlan');
    el.className = 'verdict' + (v === 'ready' ? ' good' : '');
  }

  // ---- quiz ----
  function startQuiz() {
    var order = LOGIC.shuffle(DATA.quiz.map(function (q, i) { return i; }));
    state.quiz = { order: order, idx: 0, score: 0, answered: false };
    renderQuizQ();
  }
  function renderQuizQ() {
    var qz = state.quiz;
    var qi = qz.order[qz.idx];
    var q = DATA.quiz[qi];
    var optIdx = LOGIC.shuffle([0, 1, 2, 3]);
    qz.currentOpts = optIdx;
    qz.currentQi = qi;
    $('quiz-box').innerHTML =
      '<p><b>' + num(qz.idx + 1) + '. ' + esc(pick(q.qEn, q.qBn)) + '</b></p>' +
      optIdx.map(function (oi) {
        return '<button class="quiz-opt" data-opt="' + oi + '" type="button">' + esc(pick(q.optsEn[oi], q.optsBn[oi])) + '</button>';
      }).join('') +
      '<div class="quiz-fb" id="quiz-fb" hidden></div>' +
      '<p><button class="btn" id="quiz-next" type="button" disabled>' + esc(t('quizNext')) + '</button></p>';
    document.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () { answerQuiz(parseInt(btn.getAttribute('data-opt'), 10)); });
    });
    $('quiz-next').addEventListener('click', nextQuiz);
  }
  function answerQuiz(oi) {
    var qz = state.quiz;
    if (qz.answered) return;
    qz.answered = true;
    var q = DATA.quiz[qz.currentQi];
    var right = oi === q.a;
    if (right) qz.score++;
    document.querySelectorAll('.quiz-opt').forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-opt'), 10);
      btn.disabled = true;
      if (v === q.a) btn.classList.add('right');
      else if (v === oi) btn.classList.add('wrong-pick');
    });
    var fb = $('quiz-fb');
    fb.hidden = false;
    fb.className = 'quiz-fb' + (right ? '' : ' bad');
    fb.textContent = (right ? t('correct') : t('wrong')) + ' ' + pick(q.factEn, q.factBn);
    $('quiz-next').disabled = false;
    $('quiz-next').textContent = qz.idx + 1 >= qz.order.length ? t('quizScore') : t('quizNext');
  }
  function nextQuiz() {
    var qz = state.quiz;
    qz.idx++;
    qz.answered = false;
    if (qz.idx >= qz.order.length) {
      var best = Math.max(state.quizBest, qz.score);
      state.quizBest = best;
      save();
      $('quiz-best').textContent = num(best) + ' / ' + num(10);
      $('quiz-box').innerHTML =
        '<p><b>' + esc(t('quizScore')) + ': ' + num(qz.score) + ' / ' + num(10) + '</b></p>' +
        '<p>' + esc(t('quizBest')) + ': ' + num(best) + ' / ' + num(10) + '</p>' +
        '<button class="btn" id="quiz-restart" type="button">' + esc(t('quizRestart')) + '</button>';
      $('quiz-restart').addEventListener('click', startQuiz);
      state.quiz = null;
    } else {
      renderQuizQ();
    }
  }

  // ---- my putul ----
  function renderShows() {
    var list = state.shows;
    $('show-empty').hidden = list.length !== 0;
    $('show-list').innerHTML = list.map(function (s, i) {
      var tr = troupeById(s.troupe);
      return '<div class="list-row"><div><b>' + esc(s.date) + '</b> \u2014 ' + esc(tr ? pick(tr.en, tr.bn) : s.troupe) + '<br><span class="muted">' +
        esc(s.place) + '</span></div>' +
        '<button class="mini-btn" data-del-show="' + i + '" type="button">\u2715</button></div>';
    }).join('');
    document.querySelectorAll('[data-del-show]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.shows.splice(parseInt(btn.getAttribute('data-del-show'), 10), 1);
        save(); renderShows();
        $('show-msg').textContent = t('deleted'); $('show-msg').className = 'msg okm';
      });
    });
  }
  function renderNotes() {
    var list = state.notes;
    $('note-empty').hidden = list.length !== 0;
    $('note-list').innerHTML = list.map(function (n, i) {
      return '<div class="list-row"><div><span class="muted">' + esc(n.date) + '</span><br>' + esc(n.text) + '</div>' +
        '<button class="mini-btn" data-del-note="' + i + '" type="button">\u2715</button></div>';
    }).join('');
    document.querySelectorAll('[data-del-note]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.notes.splice(parseInt(btn.getAttribute('data-del-note'), 10), 1);
        save(); renderNotes();
        $('note-msg').textContent = t('deleted'); $('note-msg').className = 'msg okm';
      });
    });
  }
  function renderAll() {
    applyI18n();
    renderHero();
    renderGuide();
    renderTypes();
    renderTroupes();
    renderMasters();
    renderStories();
    renderDIY();
    renderShows();
    renderNotes();
    $('quiz-best').textContent = num(state.quizBest) + ' / ' + num(10);
    var st = $('show-troupe');
    st.innerHTML = '<option value="">\u2014</option>' + DATA.troupes.map(function (tr) {
      return '<option value="' + tr.id + '">' + esc(pick(tr.en, tr.bn)) + '</option>';
    }).join('');
  }

  // ---- events ----
  document.querySelectorAll('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
      $('tab-' + btn.getAttribute('data-tab')).classList.add('active');
    });
  });
  $('langBtn').addEventListener('click', function () {
    state.lang = state.lang === 'en' ? 'bn' : 'en';
    save(); renderAll();
  });
  $('tr-search').addEventListener('input', renderTroupes);
  $('fav-only').addEventListener('change', renderTroupes);
  document.querySelectorAll('[data-district]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-district]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      troupeDistrict = btn.getAttribute('data-district');
      renderTroupes();
    });
  });
  document.querySelectorAll('[data-theme]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-theme]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      storyTheme = btn.getAttribute('data-theme');
      renderStories();
    });
  });
  document.addEventListener('click', function (e) {
    var star = e.target.closest ? e.target.closest('[data-fav]') : null;
    if (star) {
      var id = star.getAttribute('data-fav');
      var i = state.favourites.indexOf(id);
      if (i >= 0) state.favourites.splice(i, 1); else state.favourites.push(id);
      save(); renderTroupes();
      return;
    }
    var trBtn = e.target.closest ? e.target.closest('[data-troupe]') : null;
    if (trBtn) {
      var tid = trBtn.getAttribute('data-troupe');
      selectedTroupe = selectedTroupe === tid ? null : tid;
      renderTroupes();
    }
  });
  $('diy-list').addEventListener('change', function (e) {
    var cb = e.target.closest ? e.target.closest('[data-check]') : null;
    if (!cb) return;
    state.checklist[cb.getAttribute('data-check')] = cb.checked;
    save(); renderDIYVerdict();
  });
  $('diy-reset').addEventListener('click', function () {
    state.checklist = {}; save(); renderDIY();
  });
  $('quiz-start').addEventListener('click', startQuiz);
  $('show-add').addEventListener('click', function () {
    var msg = $('show-msg');
    var today = new Date();
    var todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    var s = {
      date: $('show-date').value,
      troupe: $('show-troupe').value,
      place: $('show-place').value.trim()
    };
    var errs = LOGIC.validateShow(s, todayStr, DATA.troupes.map(function (x) { return x.id; }));
    if (errs.length) {
      msg.textContent = errs.map(function (k) { return t(k); }).join(' ');
      msg.className = 'msg err';
      return;
    }
    state.shows.unshift(s);
    save(); renderShows();
    $('show-place').value = '';
    msg.textContent = t('added'); msg.className = 'msg okm';
  });
  $('note-add').addEventListener('click', function () {
    var msg = $('note-msg');
    var text = $('note-text').value.trim();
    var bad = LOGIC.validateNote(text);
    if (bad) {
      msg.textContent = t(bad); msg.className = 'msg err'; return;
    }
    var today = new Date();
    var todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    state.notes.unshift({ date: todayStr, text: text });
    save(); renderNotes();
    $('note-text').value = '';
    msg.textContent = t('added'); msg.className = 'msg okm';
  });
  $('my-export').addEventListener('click', function () {
    var msg = $('io-msg');
    if (!state.shows.length && !state.favourites.length && !state.notes.length) {
      msg.textContent = t('exportEmpty'); msg.className = 'msg err'; return;
    }
    $('io-box').value = JSON.stringify({ app: DATA.app, exported: new Date().toISOString().slice(0, 10), state: { favourites: state.favourites, shows: state.shows, notes: state.notes, checklist: state.checklist, quizBest: state.quizBest } }, null, 2);
    msg.textContent = ''; msg.className = 'msg';
  });
  $('my-import').addEventListener('click', function () {
    var msg = $('io-msg');
    var obj;
    try { obj = JSON.parse($('io-box').value); } catch (e) { msg.textContent = t('importBad'); msg.className = 'msg err'; return; }
    var bad = LOGIC.validateImport(obj);
    if (bad) { msg.textContent = t(bad); msg.className = 'msg err'; return; }
    var st = obj.state;
    state.favourites = st.favourites || [];
    state.shows = st.shows || [];
    state.notes = st.notes || [];
    state.checklist = st.checklist || {};
    if (typeof st.quizBest === 'number') state.quizBest = st.quizBest;
    save(); renderAll();
    msg.textContent = t('importOk'); msg.className = 'msg okm';
  });
  $('my-erase').addEventListener('click', function () {
    var msg = $('io-msg');
    var ans = window.prompt(t('eraseConfirm'), '');
    if (ans === null) return;
    if (ans.trim() !== 'DELETE') { msg.textContent = t('eraseConfirm'); msg.className = 'msg err'; return; }
    state = { lang: state.lang, favourites: [], shows: [], notes: [], checklist: {}, quizBest: 0, quiz: null };
    save(); renderAll();
    $('io-box').value = '';
    msg.textContent = t('deleted'); msg.className = 'msg okm';
  });

  renderAll();
})();
