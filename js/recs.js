/* ארכיון כל ההקלטות – כרגע מוסתר, רק למנהל. השרת בודק הרשאת מנהל גם לרשימה וגם לכל קובץ. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var sec = $('recArchive'); if (!sec) return;
  var API = null, TAPES = [], ALL = [], cur = -1, loading = false, retried = false;
  var COV = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 10: 1, 12: 1, 13: 1, 14: 1, 16: 1, 17: 1 };
  var a = new Audio(); a.preload = 'auto';
  (window.__nigunAudios = window.__nigunAudios || []).push(a);
  var heard = {}; try { heard = JSON.parse(localStorage.getItem('nigun_rec_heard') || '{}') || {}; } catch (e) {}
  function el(t, o) { var e = document.createElement(t); o = o || {}; Object.keys(o).forEach(function (k) { if (k === 'text') e.textContent = o[k]; else if (k === 'cls') e.className = o[k]; else e.setAttribute(k, o[k]); }); for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]); return e; }
  function fmt(s) { if (!isFinite(s)) return ''; s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function cover(t) { return t && COV[t.n] ? 'img/covers/' + ('0' + t.n).slice(-2) + '.jpg?v=2' : ''; }
  function stopOthers() { Array.prototype.slice.call(document.querySelectorAll('audio')).concat(window.__nigunAudios || []).forEach(function (x) { if (x && x !== a && !x.paused) x.pause(); }); }
  var T = function () { return window.nigunTools; };
  function item(r) { var t = TAPES[r.ti]; return { arch: true, n: 0, title: r.title, tape: t.name, tapeName: t.name, i: r.i, of: r.of, audio: 'audio/x/' + r.id + '.mp3', player: a }; }
  function acts() {
    var r = ALL[cur], tl = T(); if (!r || !tl) return; var w = item(r), ly = tl.hasLyrics(w), pf = tl.hasPerf(w);
    $('recLy').hidden = !ly; $('recKar').hidden = !ly; $('recPrint').hidden = !ly; $('recPerf').hidden = !pf;
    $('recNoLy').hidden = ly || !tl.lyReady();
    if (!tl.lyReady()) setTimeout(acts, 1500);
  }
  function tapeLabel(t) { return t.n === 999 ? t.name : 'קלטת ' + t.n + ' · ' + t.name; }

  window.nigunRecs = { init: function (api) {
    API = api; var on = !!api;
    sec.hidden = !on; var nv = $('navRec'); if (nv) nv.hidden = !on;
    if (!on) { a.pause(); a.removeAttribute('src'); return; }
    if (TAPES.length) return;
    $('recShelf').replaceChildren(el('p', { cls: 'rec-msg', text: 'טוען את רשימת ההקלטות…' }));
    api('catalog').then(function (j) {
      if (!j || !j.ok) { $('recShelf').replaceChildren(el('p', { cls: 'rec-msg', text: 'אין גישה לארכיון.' })); return; }
      TAPES = (j.tapes || []).filter(function (t) { return t.n !== 999; }); ALL = [];
      TAPES.forEach(function (t, ti) { t.tracks.forEach(function (r) { r.ti = ti; r.of = t.tracks.length; ALL.push(r); }); });
      $('recCount').textContent = TAPES.length + ' קלטות · ' + ALL.length + ' ניגונים';
      drawShelf();
      var last = ''; try { last = localStorage.getItem('nigun_rec_last') || ''; } catch (e) {}
      var k = ALL.findIndex(function (r) { return r.id === last; });
      select(k >= 0 ? k : 0, false);
    }).catch(function () { $('recShelf').replaceChildren(el('p', { cls: 'rec-msg', text: 'אין חיבור לשרת. נסו לרענן.' })); });
  } };

  var openTape = -1;
  function drawShelf() {
    var sh = $('recShelf'); sh.replaceChildren();
    TAPES.forEach(function (t, ti) {
      var c = cover(t), done = t.tracks.filter(function (r) { return heard[r.id]; }).length;
      var card = el('button', { cls: 'rec-tape' + (ti === openTape ? ' open' : '') + (ALL[cur] && ALL[cur].ti === ti ? ' playing' : ''), type: 'button', 'aria-expanded': ti === openTape ? 'true' : 'false' },
        c ? el('img', { src: c, alt: '', loading: 'lazy' }) : el('span', { cls: 'rec-cass', 'aria-hidden': 'true' }, el('b', { text: t.n === 999 ? '♪' : String(t.n) }), el('i'), el('i')),
        el('span', { cls: 'rec-tn', text: t.n === 999 ? 'נוספים' : 'קלטת ' + t.n }),
        el('span', { cls: 'rec-tt', text: t.name }),
        el('span', { cls: 'rec-tc', text: t.tracks.length + ' ניגונים' + (done ? ' · 🎧 ' + done : '') }));
      card.addEventListener('click', function () { openTape = openTape === ti ? -1 : ti; drawShelf(); drawList(); if (openTape >= 0) $('recList').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
      sh.append(card);
    });
  }
  function row(r, showTape) {
    var k = ALL.indexOf(r), t = TAPES[r.ti];
    var b = el('button', { cls: 'rec-row' + (k === cur ? ' rec-on' : '') + (heard[r.id] ? ' heard' : ''), type: 'button' },
      el('span', { cls: 'rec-i', text: String(r.i || '') }),
      el('span', { cls: 'eq', 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('i')),
      el('span', { cls: 'rec-rt' }, el('b', { text: r.title }), showTape ? el('small', { text: tapeLabel(t) }) : null, k === cur ? el('i', { cls: 'rec-pb' }, el('b', { id: 'recRowFill' })) : null),
      el('span', { cls: 'rec-h', text: (T() && T().hasLyrics(item(r)) ? '📖' : '') + (heard[r.id] ? ' 🎧' : '') }),
      el('span', { cls: 'rec-go', 'aria-hidden': 'true', text: k === cur && !a.paused ? '❚❚' : '▶' }));
    b.addEventListener('click', function () { if (k === cur) toggle(); else select(k, true); });
    return b;
  }
  function drawList() {
    var L = $('recList'), q = $('recSearch').value.trim();
    L.replaceChildren();
    if (q) {
      var hits = ALL.filter(function (r) { return (r.title + ' ' + TAPES[r.ti].name).indexOf(q) >= 0; });
      L.append(el('h3', { cls: 'serif rec-lh', text: hits.length ? 'נמצאו ' + hits.length + ' ניגונים' : 'לא נמצא ניגון בשם הזה' }));
      hits.slice(0, 80).forEach(function (r) { L.append(row(r, true)); });
      return;
    }
    if (openTape < 0) return;
    var t = TAPES[openTape];
    L.append(el('h3', { cls: 'serif rec-lh', text: tapeLabel(t) }),
      el('button', { cls: 'btn btn-gold btn-sm rec-all', type: 'button', text: '▶ לנגן את כל הקלטת' }));
    L.querySelector('.rec-all').addEventListener('click', function () { select(ALL.indexOf(t.tracks[0]), true); });
    t.tracks.forEach(function (r) { L.append(row(r, false)); });
  }
  $('recSearch').addEventListener('input', drawList);

  function select(k, play) {
    var r = ALL[k]; if (!r) return;
    cur = k; retried = false; var t = TAPES[r.ti];
    try { localStorage.setItem('nigun_rec_last', r.id); } catch (e) {}
    $('recTag').textContent = tapeLabel(t);
    $('recTitle').textContent = r.title;
    $('recIntro').textContent = 'ניגון ' + r.i + ' מתוך ' + r.of + (t.part ? ' · ' + t.part.replace('יידיש', 'אידיש') : '');
    $('recTrack').textContent = r.title;
    var c = cover(t), cv = $('recCover'); cv.replaceChildren(); if (c) cv.append(el('img', { cls: 'cover cover-hero', src: c, alt: 'עטיפת ' + tapeLabel(t) })); cv.style.display = c ? '' : 'none';
    $('recLabel').style.backgroundImage = 'url("' + (c || 'zeide.jpg') + '")';
    $('recFill').style.width = '0%'; $('recCur').textContent = '0:00'; $('recDur').textContent = '';
    a.pause(); a.src = 'audio/x/' + r.id + '.mp3';
    if (play) go(); else ui();
    drawShelf(); drawList(); acts();
  }
  function go() { stopOthers(); loading = true; ui(); a.play().catch(function () { loading = false; ui(); }); }
  function toggle() { if (cur < 0) return; if (a.paused) go(); else a.pause(); }
  function step(d) {
    if (!ALL.length) return;
    if ($('recShuffle').classList.contains('on') && d > 0) { select(Math.floor(Math.random() * ALL.length), true); return; }
    select((cur + d + ALL.length) % ALL.length, true);
  }
  function ui() {
    var on = !a.paused;
    $('recPlay').textContent = on ? '❚❚' : '▶';
    $('recPlay').classList.toggle('loading', loading && on);
    $('recBox').classList.toggle('spinning', on && !loading);
    sec.querySelectorAll('.rec-row').forEach(function (b) { if (b.classList.contains('rec-on')) b.querySelector('.rec-go').textContent = on ? '❚❚' : '▶'; });
    if (window.__nigunPlaying) window.__nigunPlaying();
  }
  $('recLy').addEventListener('click', function () { var r = ALL[cur]; if (r && T()) T().reader(item(r)); });
  $('recKar').addEventListener('click', function () { var r = ALL[cur]; if (r && T()) { a.pause(); T().karaoke(item(r)); } });
  $('recPerf').addEventListener('click', function () { var r = ALL[cur]; if (r && T()) T().perf(item(r)); });
  $('recPrint').addEventListener('click', function () { var r = ALL[cur]; if (r && T()) T().print(item(r)); });
  $('recSp').addEventListener('click', function () { var r = ALL[cur]; if (r && window.nigunSpecial) { var t = TAPES[r.ti]; window.nigunSpecial.add({ id: r.id, title: r.title, tape: t.name, i: r.i, of: r.of }).then(function (ok) { if (ok) alert('נוסף לעניינא דיומא ✓'); }); } });
  $('recPlay').addEventListener('click', toggle);
  $('recVinyl').addEventListener('click', toggle);
  $('recPrev').addEventListener('click', function () { if (a.currentTime > 4) a.currentTime = 0; else step(-1); });
  $('recNext').addEventListener('click', function () { step(1); });
  ['recAuto', 'recShuffle'].forEach(function (id) { $(id).addEventListener('click', function () { var b = $(id); b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false'); }); });
  a.addEventListener('play', function () { stopOthers(); ui(); });
  a.addEventListener('playing', function () { loading = false; ui(); });
  a.addEventListener('pause', ui);
  a.addEventListener('loadedmetadata', function () { $('recDur').textContent = fmt(a.duration); });
  a.addEventListener('timeupdate', function () { if (T()) T().sync();
    if (!a.duration) return;
    var pc = (a.currentTime / a.duration * 100) + '%'; $('recFill').style.width = pc; var rf = $('recRowFill'); if (rf) rf.style.width = pc; $('recCur').textContent = fmt(a.currentTime);
    var r = ALL[cur]; if (r && !heard[r.id] && a.currentTime > Math.min(60, a.duration * .6)) { heard[r.id] = 1; try { localStorage.setItem('nigun_rec_heard', JSON.stringify(heard)); } catch (e) {} drawShelf(); }
  });
  a.addEventListener('ended', function () { ui(); if ($('recAuto').classList.contains('on')) step(1); });
  a.addEventListener('error', function () {
    if (cur < 0 || !a.getAttribute('src')) return;
    if (!retried) { retried = true; var s = a.src; a.src = s; a.play().catch(function () {}); return; }
    loading = false; ui(); $('recTrack').textContent = 'לא הצלחנו לטעון את ההקלטה. נסו שוב בעוד רגע.';
  });
  var bar = $('recBar');
  bar.addEventListener('click', function (e) { if (!a.duration) return; var r = bar.getBoundingClientRect(); a.currentTime = ((r.right - e.clientX) / r.width) * a.duration; });
  bar.addEventListener('keydown', function (e) { if (!a.duration) return; var st = { ArrowLeft: 5, ArrowRight: -5, ArrowUp: 5, ArrowDown: -5 }[e.key]; if (st) { e.preventDefault(); a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + st)); } });
})();
