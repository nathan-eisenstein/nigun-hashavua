/* ניגון השבוע – לוגיקה ראשית */
(function () {
  'use strict';
  var CFG = window.NIGUN_CONFIG || {};
  var READY = /^https:\/\//.test(CFG.API_URL || '') && !!CFG.CLIENT_ID;
  var $ = function (id) { return document.getElementById(id); };
  function el(t, a) {
    var e = document.createElement(t); a = a || {};
    Object.keys(a).forEach(function (k) {
      if (k === 'on') e.addEventListener('click', a[k]);
      else if (k === 'cls') e.className = a[k];
      else if (k === 'text') e.textContent = a[k];
      else e.setAttribute(k, a[k]);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) e.append(c); }
    return e;
  }
  function lines(arr) { var f = document.createDocumentFragment(); arr.forEach(function (l, i) { if (i) f.append(el('br')); f.append(l); }); return f; }

  /* ---------- weeks ---------- */
  var weeks = (window.BASE_WEEKS || []).slice();
  function cur() { return weeks[weeks.length - 1]; }
  /* סבב חדש: מניגון 15 (פרשת שמות תשפ"ז) המספור מתחיל מ-1. הסבב הקודם מוצג רק למי שסימן בו */
  var START = (window.CFG && CFG.ROUND_START) || 15;
  function dn(n) { return n >= START ? n - START + 1 : n; }
  function NW() { return weeks.filter(function (w) { return w.n >= START; }); }
  function hasOld() { if (admin) return true; var s = me && me.sang || {}; return Object.keys(s).some(function (k) { var v = s[k]; return +k < START && (v === true || v === 1 || v === 2); }); }
  function byN(n) { if (n && typeof n === 'object') return n; return weeks.find(function (w) { return w.n === n; }); }
  function setWeeks(list) {
    var m = {};
    weeks.forEach(function (w) { m[w.n] = w; });
    (list || []).forEach(function (w) { if (w && w.n) m[w.n] = Object.assign({}, m[w.n] || {}, w, { audio: w.audio || (m[w.n] || {}).audio }); });
    weeks = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.n - b.n; });
    drawAll(); if (typeof drawWho === "function") { drawWho(); drawStories(); }
  }
  function pageTxt(w) { return w.page ? 'אוצרות הניגונים' + (w.part ? ' חלק ' + w.part + "'" : '') + ' עמ\' ' + w.page : ''; }

  /* ---------- lyrics ---------- */
  var LY = null, EDITS = {};
  function loadLyrics(tries) { if (LY && Object.keys(LY).length) return; LY = LY || {}; tries = tries || 0; fetch('lyrics.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { LY = j; }).catch(function () { if (tries < 6) setTimeout(function () { loadLyrics(tries + 1); }, 1500 * (tries + 1)); }); }
  /* קלטות שאין להן מילים בכלל */
  var NO_LYRICS_TAPES = ['למנצח בנגינות', 'קול מבשר'];
  function noLyTape(w) { var t = String((w && (w.tapeName || w.tape)) || '').replace(/["'״׳]/g, ''); return NO_LYRICS_TAPES.some(function (x) { return t.indexOf(x) >= 0; }); }
  function blocksOf(w) {
    if (noLyTape(w)) return null;
    if (w.lyrics) return String(w.lyrics).split(/\n\s*\n/).map(function (p) { return ['s', p.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)]; });
    if (EDITS['ly:' + w.title] != null) return txtToBlocks(EDITS['ly:' + w.title]);
    var k = lyKey(w); return k ? LY[k].b : null;
  }

  function nrm(t) { return String(t || '').replace(/^דעם /, 'דער ').replace(/["'״׳\s\-–,.]/g, ''); }
  function lyKey(w) { if (!LY) return null; if (LY[w.title]) return w.title; var nt = nrm(w.title), best = null; Object.keys(LY).forEach(function (k) { if (nrm(k) === nt && (!best || (w.tapeName && nrm(LY[k].tape).indexOf(nrm(w.tapeName)) >= 0))) best = k; }); return best; }
  function blocksToTxt(b) { return (b || []).map(function (x) { return x[0] === 'l' ? '## ' + x[1] : x[0] === 'p' ? '> ' + x[1] : x[1].join('\n'); }).join('\n\n'); }
  function txtToBlocks(t) { return String(t).split(/\n\s*\n/).map(function (p) { p = p.trim(); if (!p) return null; if (p.indexOf('## ') === 0) return ['l', p.slice(3).trim()]; if (p.indexOf('> ') === 0) return ['p', p.slice(2).trim()]; return ['s', p.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)]; }).filter(Boolean); }
  /* ---------- hero + audio ---------- */
  var audio = new Audio(); audio.preload = 'none';
  var fmt = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* ביצועים יפים (מתיקיית הדרייב) לפי שם הניגון */
  var PERF = {}; /* נטען מהשרת אחרי הכניסה */
  function perfOf(w) { if (!w) return null; var pk = PERF[w.title] ? w.title : Object.keys(PERF).find(function (k) { return nrm(k) === nrm(w.title); }); return (pk && PERF[pk]) || (w.perf ? [['ביצוע יפה', w.perf]] : null); }
  function stopOthers(keep) { Array.prototype.slice.call(document.querySelectorAll('audio')).concat(window.__nigunAudios || []).forEach(function (a) { if (a && a !== keep && !a.paused) a.pause(); }); }
  document.addEventListener('play', function (e) { if (e.target && e.target.tagName === 'AUDIO') stopOthers(e.target); }, true);
  function perfBox(w, box) {
    var P = perfOf(w); if (!P) { box.hidden = true; box.replaceChildren(); return; }
    box.replaceChildren(el('h3', { text: '🎻 לשמיעת המנגינה בביצוע יפה' }), el('p', { cls: 'sub', text: 'אותו ניגון של זיידי, בביצוע מוזיקלי מלא' + (P.length > 1 ? ' · ' + P.length + ' ביצועים' : '') }));
    P.forEach(function (x) { var a = el('audio', { controls: '', preload: 'none', src: x[1] }); a.addEventListener('play', function () { stopOthers(a); }); box.append(el('div', { cls: 'it' }, el('b', { text: x[0] }), a)); });
    box.hidden = false;
  }
  function openPerf(n) { var w = byN(n); if (!w) return; $('perfTitle').textContent = w.title; perfBox(w, $('perfBody')); openM('perfModal'); }
  function drawHero() {
    var w = cur(); if (!w) return;
    $('heroTag').textContent = 'ניגון השבוע ' + dn(w.n) + ' · פרשת ' + w.parsha + (w.date ? ' · ' + w.date : '');
    $('heroTitle').textContent = w.title;
    var hcv = coverImg(w.tape, 'cover-hero'); $('heroIntro').replaceChildren(); $('heroCover').replaceChildren(); if (hcv) $('heroCover').append(hcv); $('heroCover').style.display = hcv ? '' : 'none'; fitCover(); if (hcv) hcv.addEventListener('load', fitCover); $('heroIntro').append(el('span', { text: 'קלטת ' + w.tape + ' · ניגון ' + w.i + ' מתוך ' + w.of + (w.page ? ' · ' + pageTxt(w) : '') + (w.i === 1 ? ' · הניגון הראשון בקלטת' : w.i === w.of ? ' · הניגון האחרון בקלטת' : '') }));
    $('trackTitle').textContent = w.title + ' (ניגון ' + dn(w.n) + ')';
    $('factCount').textContent = NW().length + ' ניגונים';
    $('factTape').textContent = w.tape;
    var has = !!w.audio;
    $('heroKaraokeBtn').style.display = has ? '' : 'none';
    delete $('trackSub').dataset.o; $('trackSub').textContent = has ? 'ר\' יום טוב עהרליך זצ"ל · הקלטה מקורית' : 'ההקלטה תעלה בקרוב';
    if (has && audio.getAttribute('src') !== w.audio) { audio.setAttribute('src', w.audio); }
    if (!has) { audio.removeAttribute('src'); $('timeDuration').textContent = ''; }
    perfBox(w, $('heroPerf'));
    $('vinylLabel').style.backgroundImage = 'url("' + (coverOf(w.tape) || 'zeide.jpg') + '")';
    drawBehind();
    var P = perfOf(w), la = $('learnAudio');
    $('learnBox').hidden = !P;
    $('heroPerfBtn').style.display = P ? '' : 'none';
    if (P && la.getAttribute('src') !== P[0][1]) { la.pause(); la.setAttribute('src', P[0][1]); learnUi(); }
  }
  function learnUi() { var la = $('learnAudio'), b = $('learnBtn'), on = !la.paused; b.classList.toggle('on', on); b.textContent = on ? '⏸ עצירה' : '🔁 לשמוע שוב ושוב'; }
  $('learnBtn').addEventListener('click', function () { var la = $('learnAudio'); if (la.paused) { stopOthers(la); la.play().catch(function () {}); } else la.pause(); });
  ['play', 'pause'].forEach(function (ev) { $('learnAudio').addEventListener(ev, learnUi); });
  $('learnAudio').addEventListener('ended', function () { var la = $('learnAudio'); la.currentTime = 0; la.play().catch(function () {}); });
  $('learnAudio').addEventListener('play', function () { stopOthers($('learnAudio')); });
  $('heroPerfBtn').addEventListener('click', function () { openPerf(cur().n); });
  $('learnAudio').addEventListener('loadedmetadata', function () { $('learnDur').textContent = fmt($('learnAudio').duration); });
  $('learnAudio').addEventListener('timeupdate', function () { var la = $('learnAudio'); if (!la.duration) return; $('learnFill').style.width = (la.currentTime / la.duration * 100) + '%'; $('learnCur').textContent = fmt(la.currentTime); });
  $('learnBar').addEventListener('click', function (e) { var la = $('learnAudio'); if (!la.duration) return; var r = e.currentTarget.getBoundingClientRect(); la.currentTime = ((r.right - e.clientX) / r.width) * la.duration; });
  $('playBtn').addEventListener('click', function () {
    if (!audio.getAttribute('src')) { $('trackSub').textContent = 'ההקלטה של הניגון הזה תעלה בקרוב'; return; }
    if (audio.paused) audio.play().catch(function () {}); else audio.pause();
  });
  window.__nigunAudios = [audio];
  audio.addEventListener('play', function () { stopOthers(audio); });
  function playState() { var on = audio && !audio.paused; document.querySelector('.player-box').classList.toggle('spinning', on); if (window.__nigunPlaying) window.__nigunPlaying(); }
  ['play', 'pause', 'ended'].forEach(function (ev) { audio.addEventListener(ev, playState); });
  $('vinyl').addEventListener('click', function () { $('playBtn').click(); });
  /* גלי קול */
  var vctx = null, vAn = null, vData = null, vRaf = 0;
  function sameOrigin(u) { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } }
  function vizInit() {
    if (vctx || !window.AudioContext && !window.webkitAudioContext) return;
    if (!sameOrigin(audio.currentSrc || audio.src)) return;
    try { vctx = new (window.AudioContext || window.webkitAudioContext)(); var src = vctx.createMediaElementSource(audio); vAn = vctx.createAnalyser(); vAn.fftSize = 128; vAn.smoothingTimeConstant = .8; src.connect(vAn); vAn.connect(vctx.destination); vData = new Uint8Array(vAn.frequencyBinCount); } catch (e) { vctx = null; vAn = null; }
  }
  function vizDraw() {
    var c = $('viz'), g = c.getContext('2d'), W = c.width = c.clientWidth * (window.devicePixelRatio || 1), H = c.height = 46 * (window.devicePixelRatio || 1);
    g.clearRect(0, 0, W, H); var N = 40, bw = W / N, t = performance.now() / 1000;
    if (vAn) vAn.getByteFrequencyData(vData);
    var grd = g.createLinearGradient(0, H, 0, 0); grd.addColorStop(0, '#b07d1a'); grd.addColorStop(1, '#f6dfa0'); g.fillStyle = grd;
    for (var i = 0; i < N; i++) {
      var k = Math.abs(i - N / 2) / (N / 2), v;
      if (vAn) v = vData[Math.floor(k * vData.length * .7)] / 255; else v = (Math.sin(t * 5 + i * .7) * .5 + .5) * (Math.sin(t * 2.3 + i * .31) * .3 + .6);
      var h = Math.max(2, v * H * .95); g.globalAlpha = .55 + v * .45;
      var x = i * bw + bw * .2, r = Math.min(3, bw * .3); g.beginPath(); if (g.roundRect) g.roundRect(x, H - h, bw * .6, h, r); else g.rect(x, H - h, bw * .6, h); g.fill();
    }
    if (!audio.paused) vRaf = requestAnimationFrame(vizDraw); else { cancelAnimationFrame(vRaf); }
  }
  audio.addEventListener('play', function () { vizInit(); if (vctx && vctx.state === 'suspended') vctx.resume(); cancelAnimationFrame(vRaf); vRaf = requestAnimationFrame(vizDraw); });
  audio.addEventListener('play', function () { $('playBtn').textContent = '❚❚'; });
  audio.addEventListener('pause', function () { $('playBtn').textContent = '▶'; });
  audio.addEventListener('loadedmetadata', function () { $('timeDuration').textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) return;
    $('progressFill').style.width = (audio.currentTime / audio.duration * 100) + '%';
    $('timeCurrent').textContent = fmt(audio.currentTime);
  });
  function sliderKeys(bar, getA, label) {
    bar.setAttribute('role', 'slider'); bar.setAttribute('tabindex', '0'); bar.setAttribute('aria-label', label); bar.setAttribute('aria-valuemin', '0');
    bar.addEventListener('keydown', function (e) { var a = getA(); if (!a || !a.duration) return; var st = { ArrowLeft: 5, ArrowRight: -5, ArrowUp: 5, ArrowDown: -5, PageUp: 30, PageDown: -30 }[e.key];
      if (e.key === 'Home') a.currentTime = 0; else if (e.key === 'End') a.currentTime = a.duration - 1; else if (st) a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + st)); else return; e.preventDefault(); });
    var upd = function () { var a = getA(); if (!a || !a.duration) return; bar.setAttribute('aria-valuemax', String(Math.round(a.duration))); bar.setAttribute('aria-valuenow', String(Math.round(a.currentTime))); bar.setAttribute('aria-valuetext', fmt(a.currentTime) + ' מתוך ' + fmt(a.duration)); };
    var a0 = getA(); if (a0) a0.addEventListener('timeupdate', upd);
  }
  sliderKeys($('progressBar'), function () { return audio; }, 'מיקום בהקלטה');
  sliderKeys($('learnBar'), function () { return $('learnAudio'); }, 'מיקום בהשמעה החוזרת');
  $('progressBar').addEventListener('click', function (e) {
    if (!audio.duration) return;
    var r = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((r.right - e.clientX) / r.width) * audio.duration;
  });
  function playWeek(w) {
    audio.setAttribute('src', w.audio); $('trackTitle').textContent = w.title + ' (ניגון ' + dn(w.n) + ')';
    delete $('trackSub').dataset.o; $('trackSub').textContent = 'קלטת ' + w.tape + ' · הקלטה מקורית'; audio.play().catch(function () {});
    $('hero').scrollIntoView({ behavior: 'smooth' });
  }
  $('heroLyricsBtn').addEventListener('click', function () { openReader(cur().n); });
  $('heroKaraokeBtn').addEventListener('click', function () { openKaraoke(cur().n); });

  /* ---------- modals ---------- */
  var lastFocus = null;
  function openM(id) { lastFocus = document.activeElement; $(id).hidden = false; document.body.style.overflow = 'hidden'; $(id).querySelector('.modal-close-btn').focus(); }
  function closeM(id) { $(id).hidden = true; document.body.style.overflow = ''; if (id === 'karaokeModal') { kAudio.pause(); kMark = null; $('karaokeModal').classList.remove('marking'); } if (id === 'perfModal') stopOthers(null); if (lastFocus) lastFocus.focus(); }
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeM(b.getAttribute('data-close')); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ['readerModal', 'karaokeModal', 'nudgeModal', 'nameModal', 'printModal', 'perfModal', 'markModal', 'cheerModal'].forEach(function (id) { if (!$(id).hidden) closeM(id); }); });
  ['contextmenu', 'copy'].forEach(function (ev) { $('readerBody').addEventListener(ev, function (e) { if (!editing) e.preventDefault(); }); });
  /* בלי הורדות: אין תפריט לחיצה ימנית, העתקה או גרירה של מילים, הקלטות ותמונות */
  document.addEventListener('contextmenu', function (e) { if (editing) return; var t = e.target; if (t.closest && t.closest('input,textarea,[contenteditable="true"]')) return; e.preventDefault(); });
  ['copy', 'cut'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (editing) return; var t = e.target; if (t && t.closest && t.closest('input,textarea')) return; if (t && t.closest && t.closest('.modal-overlay,.karaoke-stage,#readerBody,.song-card,.hero,.rec-archive,.sp-section')) e.preventDefault(); }); });
  document.addEventListener('dragstart', function (e) { if (e.target && (e.target.tagName === 'IMG' || e.target.tagName === 'AUDIO')) e.preventDefault(); });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) e.preventDefault(); });
  [audio].concat(window.__nigunAudios || []).forEach(function (x) { try { x.setAttribute('controlsList', 'nodownload'); } catch (e) {} });

  var RC = [], RW = null, RLast = -1;
  function RA() { return (RW && RW.player) || audio; }
  function rTimes() {
    var tot = RC.reduce(function (a, c) { return a + c.querySelectorAll('br').length + 1; }, 0) || 1, acc = 0, TM = null;
    try { TM = JSON.parse(EDITS['tm:' + RW.title] || 'null'); } catch (e) {}
    return RC.map(function (c, i) { var t = (TM && TM.length === RC.length) ? TM[i] : acc / tot * (RA().duration || 0); acc += c.querySelectorAll('br').length + 1; return t; });
  }
  function rSync() {
    if ($('readerModal').hidden || !RW || !RC.length || RA().getAttribute('src') !== RW.audio) return;
    var T = rTimes(), t = RA().currentTime, idx = -1; for (var i = 0; i < T.length; i++) if (t >= T[i]) idx = i;
    if (idx === RLast) return; RLast = idx;
    RC.forEach(function (c, i) { c.classList.toggle('now', i === idx); c.classList.toggle('past', i < idx); });
    if (idx >= 0 && !RA().paused) RC[idx].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  RA().addEventListener('timeupdate', rSync);
  $('readerBody').addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.ly-chunk'); if (!c || editing || !RW || !RW.audio) return;
    var i = +c.getAttribute('data-i'), go = function () { var T = rTimes(); RA().currentTime = (T[i] || 0) + 0.05; RLast = -2; RA().play().catch(function () {}); };
    if (RA().getAttribute('src') !== RW.audio) { RA().setAttribute('src', RW.audio); RA().addEventListener('loadedmetadata', go, { once: true }); RA().load(); } else if (RA().readyState >= 1) go(); else RA().addEventListener('loadedmetadata', go, { once: true });
  });
  function openReader(n) {
    var w = byN(n); if (!w) return;
    var b = blocksOf(w); RC = []; RW = w;
    $('readerTitle').textContent = w.title;
    var body = [el('p', { cls: 'note-small', text: (w.arch ? '' : 'ניגון ' + dn(w.n) + ' · ') + 'קלטת ' + w.tape + ' · ניגון ' + w.i + ' בקלטת' + (w.page ? ' · ' + pageTxt(w) : '') })];
    if (!b) body.push(el('p', { text: 'המילים של הניגון הזה עוד לא הועלו.' }));
    else b.forEach(function (x) {
      if (x[0] === 'p') body.push(el('p', { style: 'font-style:italic;color:var(--mute);font-size:15px;line-height:1.8' }, lines(String(x[1]).split(/\s*\/\s*/).filter(Boolean))));
      else if (x[0] === 'l') body.push(el('h4', { style: 'margin:20px 0 4px;color:var(--wine)', text: x[1] }));
      else { var st = el('div', { cls: 'lyrics-stanza' }); for (var ci = 0; ci < x[1].length; ci += 8) { var ch = el('div', { cls: 'ly-chunk', 'data-i': String(RC.length) }, lines(x[1].slice(ci, ci + 8))); RC.push(ch); st.append(ch); } body.push(st); }
    });
    if (b && w.audio && RC.length) body.splice(1, 0, el('p', { cls: 'ly-live-hint', text: '🎵 כשהניגון מתנגן, הבית שמושרים עכשיו מודגש בזהב. לחיצה על בית מקפיצה אליו.' }));
    if (editing) {
      var ta = el('textarea', { cls: 'ly-edit' }); ta.value = blocksToTxt(b);
      var st = el('span', { cls: 'note-small' });
      body = [body[0], el('p', { cls: 'ly-help', text: 'מצב עריכה: כל שורה בנפרד, שורה ריקה בין בתים. שורה שמתחילה ב-## היא כותרת (למשל ## א.), ושורה שמתחילה ב-> היא פסקת הקדמה.' }), ta,
        el('div', { style: 'margin-top:10px;display:flex;gap:10px;align-items:center' },
          el('button', { cls: 'btn btn-gold btn-sm', on: function () { st.textContent = 'שומר…'; saveEdit('ly:' + w.title, ta.value).then(function (ok) { st.textContent = ok ? 'נשמר ✓ כולם יראו את התיקון' : 'השמירה נכשלה'; }); } }, '💾 שמירת המילים'), st)];
    } else if (w.audio) body.push(el('button', { cls: 'btn btn-gold btn-sm', on: function () { closeM('readerModal'); openKaraoke(n); } }, '🎤 לשיר עם המילים'));
    $('readerBody').replaceChildren.apply($('readerBody'), body);
    openM('readerModal'); $('readerBody').scrollTop = 0;
  }

  /* ---------- karaoke ---------- */
  var kAudio = new Audio(), VS = [], kCur = -1, kW = null, kMark = null;
  window.__nigunAudios.push(kAudio); kAudio.addEventListener('play', function () { stopOthers(kAudio); if (window.__nigunPlaying) window.__nigunPlaying(); }); ['pause', 'ended'].forEach(function (ev) { kAudio.addEventListener(ev, function () { if (window.__nigunPlaying) window.__nigunPlaying(); }); });
  function openKaraoke(n) {
    var w = byN(n); if (!w) return;
    if (!w.audio) { openReader(n); return; }
    var st = (blocksOf(w) || []).filter(function (x) { return x[0] === 's'; }).map(function (x) { return x[1]; });
    var chunks = [];
    st.forEach(function (s) { for (var i = 0; i < s.length; i += 8) chunks.push(s.slice(i, i + 8)); });
    var tot = chunks.reduce(function (a, c) { return a + c.length; }, 0) || 1, acc = 0;
    VS = chunks.map(function (c) { var o = { lines: c, start: acc / tot }; acc += c.length; return o; });
    kW = w; var TM = null; try { TM = JSON.parse(EDITS['tm:' + w.title] || 'null'); } catch (e) {}
    if (TM && TM.length === VS.length) VS.forEach(function (v, i) { v.t = TM[i]; });
    kMark = null; $('kMarkUi').hidden = true; $('kAdmin').hidden = !admin;
    $('kTmState').textContent = (TM && TM.length === VS.length) ? '✓ הזמנים בניגון הזה סומנו ידנית' : 'הזמנים בניגון הזה משוערים (עוד לא סומנו)';
    $('karaokeTitle').textContent = 'לשיר עם המילים · ' + w.title;
    audio.pause();
    if (kAudio.getAttribute('src') !== w.audio) kAudio.setAttribute('src', w.audio);
    kAudio.currentTime = 0; kCur = -1; showK(0);
    openM('karaokeModal'); fitK(); kAudio.play().catch(function () {});
  }
  function showK(i) {
    if (i === kCur) return; kCur = i;
    var s = VS[i], nx = VS[i + 1];
    $('kNow').replaceChildren(s ? lines(s.lines) : '');
    $('kNext').replaceChildren(nx ? lines(nx.lines.slice(0, 2)) : '');
    fitK();
  }
  function fitK() {
    var st = document.querySelector('#karaokeModal .karaoke-stage'), now = $('kNow'); if (!st || $('karaokeModal').classList.contains('marking')) { now.style.fontSize = ''; return; }
    var nx = $('kNext'); nx.style.display = ''; var mob = window.innerWidth < 600, f = mob ? 34 : 44, lo = mob ? 22 : 28; now.style.fontSize = f + 'px';
    while (f > lo && st.scrollHeight > st.clientHeight + 1) { f -= 1; now.style.fontSize = f + 'px'; }
    if (st.scrollHeight > st.clientHeight + 1) { nx.style.display = 'none'; f = mob ? 34 : 44; now.style.fontSize = f + 'px'; while (f > 15 && st.scrollHeight > st.clientHeight + 1) { f -= 1; now.style.fontSize = f + 'px'; } }
  }
  window.addEventListener('resize', function () { if (!$('karaokeModal').hidden) fitK(); });
  kAudio.addEventListener('timeupdate', function () {
    if (!kAudio.duration) return;
    var f = kAudio.currentTime / kAudio.duration; $('kFill').style.width = f * 100 + '%';
    if (kMark) return;
    var t = kAudio.currentTime, i = 0; while (i + 1 < VS.length && kSec(i + 1) <= t) i++; showK(i);
  });
  function kSec(i) { var v = VS[i]; return v.t != null ? v.t : v.start * (kAudio.duration || 0); }
  kAudio.addEventListener('play', function () { $('kPlay').textContent = '❚❚ השהיה'; });
  kAudio.addEventListener('pause', function () { $('kPlay').textContent = '▶ נגן'; });
  $('kPlay').addEventListener('click', function () { if (kAudio.paused) kAudio.play().catch(function () {}); else kAudio.pause(); });
  function seekK(d) { var i = Math.max(0, Math.min(VS.length - 1, kCur + d)); if (kAudio.duration && VS[i]) kAudio.currentTime = kSec(i) + 0.05; showK(i); }
  /* סימון זמנים (מנהל) */
  function markUi() {
    var n = kMark.length, tot = VS.length, done = n >= tot; $('karaokeModal').classList.add('marking');
    kCur = -1;
    $('kNow').replaceChildren(n ? lines(VS[n - 1].lines) : el('span', { style: 'opacity:.6', text: '(פתיחה מוזיקלית)' }));
    $('kNext').replaceChildren(done ? el('b', { text: 'סימנתם את כל הבתים ✓' }) : lines(VS[n].lines.slice(0, 3)));
    $('kMarkBtn').style.display = done ? 'none' : '';
    $('kMarkBtn').textContent = '▶ עכשיו מתחיל בית ' + (n + 1) + ' מתוך ' + tot;
    $('kMarkCount').textContent = 'סומנו ' + n + ' מתוך ' + tot;
    $('kMarkSave').style.display = done ? '' : 'none';
    $('kMarkUndo').disabled = !n;
  }
  function markTap() { if (!kMark || kMark.length >= VS.length) return; kMark.push(Math.round(kAudio.currentTime * 100) / 100); markUi(); }
  $('kMarkStart').addEventListener('click', function () {
    kMark = []; $('kMarkUi').hidden = false; $('kMarkMsg').textContent = '';
    kAudio.currentTime = 0; kAudio.play().catch(function () {}); markUi(); $('kMarkBtn').focus();
  });
  $('kMarkBtn').addEventListener('click', markTap);
  $('kMarkUndo').addEventListener('click', function () { if (!kMark || !kMark.length) return; kMark.pop(); var back = kMark.length ? kMark[kMark.length - 1] : 0; kAudio.currentTime = Math.max(0, back - 1); markUi(); });
  $('kMarkCancel').addEventListener('click', function () { kMark = null; $('karaokeModal').classList.remove('marking'); $('kMarkUi').hidden = true; kCur = -1; showK(0); });
  $('kMarkSave').addEventListener('click', function () {
    var arr = kMark.slice(); $('kMarkMsg').textContent = 'שומר…';
    saveEdit('tm:' + kW.title, JSON.stringify(arr)).then(function (ok) {
      if (!ok) { $('kMarkMsg').textContent = 'השמירה נכשלה, נסו שוב.'; return; }
      VS.forEach(function (v, i) { v.t = arr[i]; }); kMark = null; $('karaokeModal').classList.remove('marking'); $('kMarkUi').hidden = true;
      $('kTmState').textContent = '✓ נשמר! מעכשיו אצל כולם המילים מתחלפות לפי הזמנים שסימנתם';
      kAudio.currentTime = 0; kCur = -1; showK(0); kAudio.play().catch(function () {});
    });
  });
  document.addEventListener('keydown', function (e) { if (kMark && !$('karaokeModal').hidden && (e.code === 'Space' || e.key === ' ') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { e.preventDefault(); markTap(); } });
  $('kPrev').addEventListener('click', function () { seekK(-1); });
  $('kNextBtn').addEventListener('click', function () { seekK(1); });
  sliderKeys($('kBar'), function () { return kAudio; }, 'מיקום בשירה עם המילים');
  $('kBar').addEventListener('click', function (e) { if (!kAudio.duration) return; var r = e.currentTarget.getBoundingClientRect(); kAudio.currentTime = ((r.right - e.clientX) / r.width) * kAudio.duration; });

  /* ---------- archive ---------- */
  var tapeFilter = 'all';
  var COVERS = [['אידיש נחת','01'],['יידיש נחת','01'],['תורה','02'],['תשובה','03'],['שמע בני','04'],['אמעריטשקע','05'],['אמריטשקע','05'],['אמונה','06'],['שבת','07'],['לוקסוס','08'],['חבלי משיח','10'],['שבחי ירושלים','12'],['מדות','13'],['די','14'],['למנצח בנגינות','16'],['קול מבשר','17']];
  function coverOf(t) { var n = String(t || '').replace(/מידות/g, 'מדות').replace(/["'״׳]/g, '').trim(); for (var i = 0; i < COVERS.length; i++) { var k = COVERS[i][0]; if (k === 'די' ? n === 'די' : n.indexOf(k) >= 0) return 'img/covers/' + COVERS[i][1] + '.jpg?v=2'; } return ''; }
  function coverImg(t, cls) { var c = coverOf(t); if (!c) return null; var im = el('img', { cls: 'cover ' + (cls || ''), src: c, alt: 'עטיפת קלטת ' + t + ' (לחצו להגדלה)', loading: 'lazy', title: 'לחצו להגדלה', role: 'button', tabindex: '0' }); im.addEventListener('click', function (e) { e.stopPropagation(); showCover(c, t); }); im.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showCover(c, t); } }); return im; }
  function showCover(c, t) { if (window.nigunLightbox) window.nigunLightbox(c, 'קלטת ' + t); }
  function fitCover() { var c = $('heroCover'), t = document.querySelector('.hero-head-txt'); if (!c || !t || c.style.display === 'none') return; var row = c.parentNode.offsetWidth; if (!row) return; var cap = row * (row < 560 ? 0.3 : 0.42), w = 120; for (var k = 0; k < 4; k++) { c.style.width = c.style.height = Math.round(w) + 'px'; w = Math.min(t.offsetHeight, cap); } c.style.width = c.style.height = Math.max(90, Math.round(w)) + 'px'; }
  window.addEventListener('resize', function () { fitCover(); });
  function drawArchive() {
    var q = $('archiveSearchInput').value.trim();
    var AW = weeks.filter(function (w) { return w.n >= START || hasOld(); });
    var tapes = []; AW.forEach(function (w) { if (tapes.indexOf(w.tape) < 0) tapes.push(w.tape); });
    tapes.reverse();
    $('tapeFilters').replaceChildren.apply($('tapeFilters'), [el('button', { cls: 'filter-chip' + (tapeFilter === 'all' ? ' active' : ''), on: function () { tapeFilter = 'all'; drawArchive(); } }, 'כל הניגונים')].concat(tapes.map(function (t) {
      return el('button', { cls: 'filter-chip' + (tapeFilter === t ? ' active' : ''), on: function () { tapeFilter = t; drawArchive(); } }, t);
    })));
    var r = AW.filter(function (w) { return (tapeFilter === 'all' || w.tape === tapeFilter) && (!q || (w.title + w.parsha + w.tape + dn(w.n)).indexOf(q) >= 0); });
    var wrap = $('songsWrap');
    if (!r.length) { wrap.replaceChildren(el('p', { text: 'לא נמצאו ניגונים' })); return; }
    var out = [];
    var oldHead = false;
    tapes.forEach(function (t) {
      var ws = r.filter(function (w) { return w.tape === t; }).reverse(); if (!ws.length) return;
      var all = AW.filter(function (w) { return w.tape === t; });
      if (ws[0].n < START && !oldHead) { oldHead = true; out.push(el('h3', { cls: 'serif old-round-h', text: '📜 הסבב הקודם' }), el('p', { cls: 'note-small', text: 'הניגונים ששרנו לפני שהתחלנו את המספור מחדש. מופיע רק למי שסימן בו.' })); }
      var done = all.length >= all[0].of;
      var mine = me && me.sang ? all.filter(function (w) { var v = me.sang[w.n]; return v === true || v === 1 || v === 2; }).length : -1, msc = mine >= 0 && all.length ? Math.round(mine * 100 / all.length) : null;
      out.push(el('h3', { cls: 'serif tape-title', style: 'color:var(--wine);font-size:24px;margin:28px 0 12px' }, coverImg(t, 'cover-arch') || '', 'קלטת ' + t + ' ', el('span', { cls: 'note-small', text: '· ' + all[0].of + ' ניגונים · ' + (done ? 'הושלמה' : 'בתהליך') })));
      if (msc !== null && (ws[0].n < START || mine > 0)) out.push(el('p', { cls: 'my-tape' }, 'הציון שלכם בקלטת: ', el('span', { cls: 'tape-score' + (msc >= 80 ? ' hi' : msc >= 50 ? ' mid' : '') }, msc + '%'), ' · ' + mine + ' מתוך ' + all.length + ' ניגונים'));
      out.push(el('div', { cls: 'songs-grid' }, fragOf(ws.map(card))));
    });
    wrap.replaceChildren.apply(wrap, out);
  }
  function fragOf(a) { var f = document.createDocumentFragment(); a.forEach(function (x) { f.append(x); }); return f; }
  function myV(w) { return me && me.sang ? me.sang[w.n] : undefined; }
  function card(w) {
    var v = myV(w), st = v === 2 || v === true ? 'full' : v === 1 ? 'half' : v === false ? 'no' : '';
    return el('div', { cls: 'song-card' + (me ? ' my-' + (st || 'none') : '') },
      el('span', { cls: 'num', text: w.n < START ? 'קודם · ' + w.n : '#' + dn(w.n) }),
      me ? el('span', { cls: 'my-st', text: st === 'full' ? '🌳 שרתם – אזוי ווי ס\'דארף צו זיין' : st === 'half' ? '🌿 שרתם – צו יוצא זיין' : st === 'no' ? '⏳ עדיין לא שרתם' : '◻️ לא סומן' }) : null,
      el('h3', { text: w.title }),
      el('div', { cls: 'meta' }, el('span', { text: 'פרשת ' + w.parsha + (w.date ? ' · ' + w.date : '') }), el('span', { text: 'ניגון ' + w.i + ' מתוך ' + w.of + (w.page ? ' · ' + pageTxt(w) : '') })),
      el('div', { cls: 'song-card-actions' },
        w.audio ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { playWeek(w); } }, '🔊 לשמוע') : el('span', { cls: 'soon', text: '🎙️ ההקלטה של זיידי תעלה בקרוב' }),
        el('button', { cls: 'btn btn-wine btn-sm', on: function () { openReader(w.n); } }, '📖 מילים'),
        w.audio ? el('button', { cls: 'btn btn-gold btn-sm', on: function () { openKaraoke(w.n); } }, '🎤 לשיר עם המילים') : null,
        perfOf(w) ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { openPerf(w.n); } }, '🎻 ביצוע יפה') : null));
  }
  $('archiveSearchInput').addEventListener('input', drawArchive);

  /* ---------- auth + tracking ---------- */
  var tok = null, me = null, admin = false, approved = false, pending = false, loaded = false, busy = false, email = '';
  var box = $('trackBox');
  function raffleAd(force) {
    if (!RAFFLE.on) return; var c = 0; try { c = +localStorage.getItem('nigun_rf_ad') || 0; } catch (e) {}
    if (!force) { if (c >= 2 || sessionStorage.getItem('nigun_rf_ad_s')) return; try { localStorage.setItem('nigun_rf_ad', c + 1); sessionStorage.setItem('nigun_rf_ad_s', '1'); } catch (e) {} }
    var reg = !!me, got = reg ? raffleCnt(me.sang) : 0;
    $('raffleAdCta').textContent = !reg ? '✍️ להרשמה למעקב – ולהשתתפות בהגרלה' : (got >= RAFFLE.need ? '🎟️ יש לכם כרטיס! לראות את ההתקדמות' : '🎯 לראות כמה נשאר לי לכרטיס');
    openM('raffleAdModal');
  }
  window.nigunRaffleAd = raffleAd;
  document.addEventListener('nigun-unlocked', function () { setTimeout(function () { if (document.querySelector('.modal-overlay:not([hidden])')) { setTimeout(function () { raffleAd(false); }, 20000); return; } raffleAd(false); }, 7000); });
  function lock(on) { document.body.classList.toggle('locked', !!on); if (!on) { loadLyrics(); requestAnimationFrame(fitCover); setTimeout(fitCover, 400); document.dispatchEvent(new Event('nigun-unlocked')); } }
  function msg(t) { var m = box.querySelector('.tmsg'); if (m) m.textContent = t; }
  function api(action, data) {
    return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, idToken: tok }, data || {})) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok && j.error === 'auth') { signOut(true); throw new Error('auth'); } return j; });
  }
  function call(action, data) {
    if (busy) return Promise.resolve(null); busy = true; msg('שומר…');
    return api(action, data).then(function (j) { busy = false; if (j && j.who) { WHO = j.who; drawWho(); } if (!j.ok) { msg(j.error === 'notapproved' ? 'הכתובת הזו עוד לא מורשית. פנו למנהל האתר.' : j.error === 'locked' ? lockTxt() : j.error === 'fullname' ? NAME_RULE : 'השמירה נכשלה, נסו שוב.'); return null; } msg('נשמר ✓'); return j; })
      .catch(function (e) { busy = false; if (e.message !== 'auth') msg('אין חיבור. נסו שוב.'); return null; });
  }
  function signOut(silent) {
    try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ clear: true }); } catch (e) {}
    document.body.classList.remove('needreg'); tok = null; me = null; admin = false; approved = false; pending = false; loaded = false; lock(true); try { localStorage.removeItem('nigun_weeks'); } catch (e) {}
    try { sessionStorage.removeItem('nigun_tok'); localStorage.removeItem('nigun_sess'); localStorage.removeItem('nigun_ok'); if (!silent) localStorage.removeItem('nigun_known'); } catch (e) {}
    document.body.classList.remove('connecting'); setEditing(false); $('editToggle').style.display = 'none';
    $('userBadgeContainer').style.display = 'none'; $('adminSection').style.display = 'none'; if (window.nigunRecs) window.nigunRecs.init(null); if (window.nigunSpecial) window.nigunSpecial.draw();
    if (!silent && window.google && google.accounts) google.accounts.id.disableAutoSelect();
    drawTrack();
  }
  $('logoutBtn').addEventListener('click', function () { signOut(); });
  var gisReady = false;
  function gis(cb) {
    (function go() {
      if (!window.google || !google.accounts) { setTimeout(go, 300); return; }
      if (!gisReady) { gisReady = true; google.accounts.id.initialize({ client_id: CFG.CLIENT_ID, auto_select: true, callback: function (r) { tok = r.credential; try { sessionStorage.setItem('nigun_tok', tok); } catch (e) {} load(); } }); }
      cb();
    })();
  }
  function gButton(holder) { gis(function () { google.accounts.id.renderButton(holder, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', locale: 'he' }); }); }
  function signInView() {
    var holder = el('div', { style: 'margin-top:10px' });
    box.replaceChildren(el('h3', { cls: 'serif', style: 'margin:0;color:var(--wine)', text: 'כניסה עם חשבון Google' }),
      steps(1, false), el('p', { text: 'נכנסים עם חשבון Google ושולחים בקשת כניסה לאתר. אחרי האישור יש שלב נוסף ונפרד: הרשמה למעקב.' }), holder, el('p', { cls: 'tmsg note-small' }));
    gButton(holder);
  }
  /* מסך הכניסה (למי שעוד לא אושר) */
  if (READY) { gButton($('gateSignin')); gis(function () { try { google.accounts.id.prompt(); } catch (e) {} }); }
  $('joinForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var nm = $('joinName').value.trim(), em = $('joinEmail').value.trim();
    if (!nm || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('joinMsg').textContent = 'נא למלא שם וכתובת מייל תקינה.'; return; }
    $('joinMsg').textContent = 'שולח…';
    fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'joinForm', name: nm, email: em }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) { $('joinMsg').textContent = 'השליחה נכשלה. בדקו את הפרטים ונסו שוב.'; return; }
        $('joinForm').reset();
        $('joinMsg').textContent = 'קיבלנו ✓ אם הכתובת שייכת למשפחה, יגיע אליכם מייל. אם כבר קיבלתם אישור, היכנסו עם Google למטה.';
      })
      .catch(function () { $('joinMsg').textContent = 'אין חיבור. נסו שוב.'; });
  });
  $('gateReg').addEventListener('submit', function (e) {
    e.preventDefault(); var n = $('gateRegName').value.trim(), m = $('gateRegMsg');
    if (!n) { m.textContent = 'כתבו שם'; return; } if (busy) return; busy = true; m.textContent = 'נרשמים…';
    api('register', { name: n, anon: $('gateRegAnon').checked }).then(function (j) {
      busy = false; if (!j.ok) { m.textContent = 'ההרשמה נכשלה, נסו שוב.'; return; }
      me = j.me; m.textContent = '✅ נרשמתם ואושרתם! ברוכים הבאים לאתר…'; if ($('gateRegNews').checked) api('prefs', { weekly: true, remind: !!me.remind, anon: !!me.anon }).then(function (k) { if (k && k.ok) me = k.me; }).catch(function () {});
      setTimeout(function () { document.body.classList.remove('needreg'); lock(false); $('userNameDisplay').textContent = me.name; drawTrack(); nudge(); window.scrollTo(0, 0); }, 1800);
    }).catch(function (e) { busy = false; if (e.message !== 'auth') m.textContent = 'אין חיבור. נסו שוב.'; });
  });
  function load() {
    box.replaceChildren(el('p', { text: 'טוען…' }));
    api('me').then(function (j) {
      if (!j.ok) { box.replaceChildren(el('p', { text: 'אין חיבור לשרת. נסו לרענן.' })); return; }
      if ((j.weeks && j.weeks.length) || (j.oldWeeks && j.oldWeeks.length)) { var nw = (j.weeks || []).concat(j.oldWeeks || []); setTimeout(function () { setWeeks(nw); }, 0); try { if (j.weeks && j.weeks.length) localStorage.setItem('nigun_weeks', JSON.stringify({ weeks: j.weeks, texts: {} })); } catch (e) {} } me = j.me; admin = !!j.admin; (function () { var rs = document.querySelector('.raffle-strip'); if (rs) { rs.hidden = !(RAFFLE.on || admin); if (admin && !RAFFLE.on && !rs.querySelector('.rs-adm')) rs.appendChild(el('span', { cls: 'rs-adm', text: '👁 רק אתה רואה' })); } })(); approved = !!j.approved; pending = !!j.pending; email = j.email || ''; loaded = true; setTimeout(drawArchive, 0); if (window.nigunSpecial) setTimeout(window.nigunSpecial.draw, 0); var needReg = approved && !admin && !me; document.body.classList.toggle('needreg', needReg); if (needReg) { $('gateRegWho').textContent = 'נכנסתם עם ' + (j.email || ''); $('gateRegMsg').textContent = ''; } lock(!(approved || admin) || needReg); document.body.classList.remove('connecting'); try { if (email) localStorage.setItem('nigun_known', '1'); } catch (e) {}
      if (j.perf) { PERF = j.perf; drawHero(); }
      if (approved && j.sess) swTok(j.sess);
      try { if (j.sess) { tok = j.sess; localStorage.setItem('nigun_sess', j.sess); localStorage.setItem('nigun_ok', '1'); } else { localStorage.removeItem('nigun_sess'); localStorage.removeItem('nigun_ok'); } } catch (e) {}
      EDITS = j.edits || {}; applyEdits(); WHO = j.who || null; drawWho(); STORIES = j.stories || []; drawStories(); $('editToggle').style.display = admin ? '' : 'none';

      if (!(approved || admin)) $('gateMsg').textContent = 'נכנסתם עם ' + email + '. ' + (pending ? 'הבקשה שלכם ממתינה לאישור מנהל.' : 'הכתובת הזו עוד לא אושרה. מלאו למעלה בקשת הצטרפות.');
      $('userBadgeContainer').style.display = '';
      $('userNameDisplay').textContent = (me && me.name) || email;
      $('userRoleTag').style.display = admin ? '' : 'none';
      drawTrack(); nudge();
      if (admin) { $('adminSection').style.display = ''; loadBoard(); loadApproved(); prefillWeek(); setTimeout(prepPrints, 4000); } if (window.nigunRecs) window.nigunRecs.init(admin ? api : null);
      if (approved || admin) startPing();
    }).catch(function (e) { if (e.message !== 'auth') box.replaceChildren(el('p', { text: 'אין חיבור לשרת. נסו לרענן.' })); });
  }
  /* שלבי ההצטרפות: 1 כניסה לאתר, 2 הרשמה למעקב */
  function steps(active, done1) {
    var st = function (n, t, sub, on, ok) {
      return el('div', { style: 'flex:1;min-width:180px;padding:12px 14px;border-radius:12px;border:2px solid ' + (on ? 'var(--gold)' : ok ? '#4a8a5a' : 'rgba(91,26,46,.18)') + ';background:' + (on ? 'rgba(226,179,60,.14)' : ok ? 'rgba(74,138,90,.08)' : 'transparent') },
        el('div', { style: 'font-weight:bold;color:var(--wine)', text: (ok ? '✓ ' : 'שלב ' + n + ': ') + t }), el('div', { cls: 'note-small', text: sub }));
    };
    return el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px' },
      st(1, 'כניסה לאתר', done1 ? 'אושרתם' : 'בקשה + אישור מנהל', active === 1, done1),
      st(2, 'הרשמה למעקב', 'נפרד! בלי זה לא נספר מה שרתם', active === 2, false));
  }
  function warn(t) { return el('div', { style: 'background:#fff4d6;border-inline-start:5px solid var(--gold);padding:12px 14px;border-radius:8px;margin:12px 0;font-size:16px' }, el('strong', { text: '⚠ שימו לב: ' }), t); }
  /* שם פרטי ושם משפחה בלבד */
  var NAME_RULE = 'נא לכתוב שם פרטי ושם משפחה בלבד, למשל: יוחנן אייזנשטיין (לא "משפחת…")';
  function nameErr(n) { var w = String(n || '').trim().split(/\s+/).filter(String); if (!w.length) return 'כתבו שם פרטי ושם משפחה';
    if (/משפחת/.test(n) || /^משפ['׳"]?$/.test(w[0])) return 'בלי "משפחת". ' + NAME_RULE; if (/^(בית|לבית|ב"ב|ללא)$/.test(w[0])) return NAME_RULE;
    if (w.length < 2) return 'חסר שם משפחה. ' + NAME_RULE; if (w.length > 4 || /[0-9@]/.test(n)) return NAME_RULE; return ''; }
  var nameAsked = false;
  function nameAsk() {
    if (nameAsked || !me || !approved || !nameErr(me.name)) return; nameAsked = true;
    var k = 'nigun_nameask_' + new Date().toDateString(); try { if (localStorage.getItem(k)) return; } catch (e) {}
    $('nameNow').textContent = me.name; setTimeout(function () { if (me && nameErr(me.name) && $('nameModal').hidden && document.querySelectorAll('.modal-overlay:not([hidden])').length === 0) { try { localStorage.setItem(k, '1'); } catch (e) {} openM('nameModal'); } else nameAsked = false; }, 1500);
  }
  function nudge() {
    nameAsk();
    var b = $('trackNudge'); if (!b) return;
    var show = !!(tok && loaded && approved && !me);
    b.style.display = show ? 'block' : 'none';
    if (show && !nudgeShown && !nudgeOff()) { nudgeShown = true; setTimeout(function () { if ($('nudgeModal').hidden && approved && !me) openM('nudgeModal'); }, 1200); }
  }
  var nudgeShown = false;
  function nudgeKey() { return 'nigun_nudge_off_' + email; }
  function nudgeOff() { try { return localStorage.getItem(nudgeKey()) === '1'; } catch (e) { return false; } }
  $('nudgeGo').addEventListener('click', function () { closeM('nudgeModal'); $('tracking').scrollIntoView({ behavior: 'smooth' }); setTimeout(function () { var i = $('regName'); if (i) i.focus(); }, 600); });
  $('nameGo').addEventListener('click', function () { closeM('nameModal'); $('tracking').scrollIntoView({ behavior: 'smooth' }); setTimeout(function () { var b = $('editNameBtn'); if (b) b.click(); }, 700); });
  $('nameLater').addEventListener('click', function () { closeM('nameModal'); });
  $('nudgeNever').addEventListener('click', function () { try { localStorage.setItem(nudgeKey(), '1'); } catch (e) {} closeM('nudgeModal'); });
  function drawTrack() {
    try { drawArchive(); } catch (e) {}
    nudge();
    if (!READY) { box.replaceChildren(el('p', { text: 'ההרשמה והמעקב ייפתחו בקרוב.' })); return; }
    if (!tok) { signInView(); return; }
    if (!loaded) return;
    var W = cur().n;
    if (!approved) {
      if (pending) {
        box.replaceChildren(steps(1, false), el('h3', { cls: 'serif', style: 'margin:0;color:var(--wine)', text: 'בקשת הכניסה לאתר התקבלה ✓' }),
          el('p', { text: 'ביקשתם להצטרף עם ' + email + '. נשלח לכם מייל כשמנהל האתר יאשר.' }),
          warn('זה רק אישור כניסה לאתר. אחרי האישור צריך לחזור לכאן ולהירשם גם למעקב (שלב 2), אחרת לא נספר מה שרתם.'),
          el('button', { cls: 'btn btn-outline btn-sm', on: function () { load(); } }, 'בדיקה אם אושרתי'), ' ',
          el('button', { cls: 'btn btn-ghost btn-sm', on: function () { signOut(); } }, 'כניסה עם חשבון אחר'));
        return;
      }
      var jn = el('input', { cls: 'archive-search', placeholder: 'שם מלא, למשל: יוחנן אייזנשטיין', maxlength: '40', 'aria-label': 'השם שלכם' });
      var jnote = el('input', { cls: 'archive-search', placeholder: 'מאיזה ענף במשפחה? (לא חובה)', maxlength: '120', 'aria-label': 'הערה' });
      var jf = el('form', { style: 'display:flex;flex-direction:column;gap:10px;max-width:460px' }, jn, jnote, el('button', { cls: 'btn btn-gold', type: 'submit' }, 'שליחת בקשת הצטרפות'));
      jf.addEventListener('submit', function (e) { e.preventDefault(); var n = jn.value.trim(); if (!n) { msg('כתבו שם'); return; }
        busy = false; api('requestJoin', { name: n, note: jnote.value.trim() }).then(function (j) { if (j.ok) { if (j.approved) load(); else { pending = true; drawTrack(); } } else msg('השליחה נכשלה, נסו שוב.'); }).catch(function () { msg('אין חיבור. נסו שוב.'); }); });
      box.replaceChildren(steps(1, false), el('h3', { cls: 'serif', style: 'margin:0 0 6px;color:var(--wine)', text: 'שלב 1: בקשת כניסה לאתר' }),
        el('p', { text: 'נכנסתם עם ' + email + '. כתבו את שמכם ושלחו בקשה. מנהל האתר יאשר.' }),
        warn('זו רק הרשמה לכניסה לאתר. כדי שהמעקב יעבוד (סימון "שרנו" וההיסטוריה שלכם) צריך אחרי האישור להירשם גם למעקב, בנפרד.'), jf, el('p', { cls: 'tmsg note-small' }),
        el('button', { cls: 'btn btn-ghost btn-sm', on: function () { signOut(); } }, 'כניסה עם חשבון אחר'));
      return;
    }
    if (!me) {
      var teaser = RAFFLE.on ? el('div', { cls: 'raffle-box', style: 'margin:0 0 16px' }, el('div', { cls: 'rf-head' }, el('span', { cls: 'rf-gift', text: '🎁' }), el('div', {}, el('div', { cls: 'rf-title serif', text: 'נרשמים למעקב – ומשתתפים בהגרלה!' }), el('div', { cls: 'rf-sub', text: 'מי ששר לפחות ' + RAFFLE.need + ' מתוך ' + RAFFLE.of + ' ניגוני קלטת ' + RAFFLE.tape + ' נכנס להגרלה על ' + RAFFLE.prize + '. ההרשמה לוקחת 5 שניות:' })))) : '';
      var inp = el('input', { cls: 'archive-search', id: 'regName', placeholder: 'שם פרטי ושם משפחה, למשל: יוחנן אייזנשטיין', maxlength: '40', 'aria-label': 'שם פרטי ושם משפחה' });
      var rN = el('input', { type: 'radio', name: 'anonPick', value: '0' }); rN.checked = true;
      var rA = el('input', { type: 'radio', name: 'anonPick', value: '1' });
      var pick = el('div', { style: 'flex-basis:100%;display:flex;flex-direction:column;gap:6px;margin:4px 0' },
        el('div', { style: 'font-weight:bold', text: 'ברשימת "מי שר השבוע" שכולם רואים, יופיע:' }),
        el('label', { cls: 'pref-toggle', style: 'margin:0' }, rN, el('span', { text: 'השם שלנו' })),
        el('label', { cls: 'pref-toggle', style: 'margin:0' }, rA, el('span', { text: 'בלי שם (יופיע "ללא שם" ומספר). נספרים, אבל השם לא מוצג' })));
      var rNews = el('input', { type: 'checkbox' });
      var newsL = el('label', { cls: 'pref-toggle', style: 'flex-basis:100%;margin:0' }, rNews, el('span', { text: '📬 האם תרצו לקבל מייל כשעולה תוכן מעניין לאתר? (חוץ מהניגון השבועי והמילים)' }));
      var f = el('form', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, el('div', { style: 'flex-basis:100%;font-weight:bold;color:var(--wine)', text: '✍️ ' + NAME_RULE }), inp, pick, newsL, el('button', { cls: 'btn btn-gold', type: 'submit' }, 'הרשמה למעקב'));
      f.addEventListener('submit', function (e) { e.preventDefault(); var n = inp.value.trim().replace(/\s+/g, ' '); var er = nameErr(n); if (er) { msg(er); inp.focus(); return; } call('register', { name: n, anon: rA.checked }).then(function (j) { if (j) { me = j.me; $('userNameDisplay').textContent = me.name; if (rNews.checked) call('prefs', { weekly: true, remind: !!me.remind, anon: !!me.anon }).then(function (k) { if (k) { me = k.me; drawTrack(); } }); drawTrack(); } }); });
      box.replaceChildren(steps(2, true), teaser, el('h3', { cls: 'serif', style: 'margin:0 0 6px;color:var(--wine)', text: 'שלב 2: הרשמה למעקב' }),
        el('p', { text: 'אושרתם לכניסה לאתר ✓. עכשיו עוד צעד אחד, נפרד: הרשמה למעקב.' }),
        warn('עד שלא נרשמים כאן, לא נספר מה שרתם ולא תופיע ההיסטוריה שלכם. ההרשמה לוקחת 5 שניות.'), f, el('p', { cls: 'tmsg note-small' }));
      return;
    }
    var sang = me.sang || {}, c = sang[W];
    var cnt = NW().filter(function (w) { return sang[w.n] === true || sang[w.n] === 1 || sang[w.n] === 2; }).length;
    var set = function (n, v) { if (markLocked(n)) { msg(LOCK_TXT); return; } var nv = sang[n] === v ? null : v; call('mark', { n: n, v: nv }).then(function (j) { if (j) { me = j.me; drawTrack(); if (admin) loadBoard(); if (n === W && (nv === 1 || nv === 2 || nv === true)) cheer(); } }); };
    var cb1 = el('input', { type: 'checkbox', id: 'prefWeekly' }); cb1.checked = !!me.weekly;
    var cb2 = el('input', { type: 'checkbox', id: 'prefRemind' }); cb2.checked = !!me.remind;
    var cb3 = el('input', { type: 'checkbox', id: 'prefAnon' }); cb3.checked = !!me.anon;
    cb3.addEventListener('change', function () { savePrefs(); });
    var savePrefs = function () { call('prefs', { weekly: cb1.checked, remind: cb2.checked, anon: cb3.checked }).then(function (j) { if (j) me = j.me; }); };
    cb1.addEventListener('change', savePrefs); cb2.addEventListener('change', savePrefs);
    var tapes = [], oldT = []; weeks.forEach(function (w) { if (w.n < START) { if (hasOld()) { var ot = oldT.filter(function (x) { return x.k === (w.tape || 'אחר'); })[0]; if (!ot) { ot = { k: w.tape || 'אחר', ws: [] }; oldT.push(ot); } ot.ws.push(w); } return; } var k = w.tape || 'אחר', t = tapes.filter(function (x) { return x.k === k; })[0]; if (!t) { t = { k: k, ws: [] }; tapes.push(t); } t.ws.push(w); });
    tapes.forEach(function (t) { var isS = function (v) { return v === true || v === 1 || v === 2; }; var cw = t.ws.filter(function (w) { return w.n !== W || isS(sang[w.n]); }); t.yes = cw.filter(function (w) { return isS(sang[w.n]); }).length; t.of = cw.length; t.score = cw.length ? Math.round(t.yes * 100 / cw.length) : null; });
    oldT.forEach(function (t) { var isS = function (v) { return v === true || v === 1 || v === 2; }; t.yes = t.ws.filter(function (w) { return isS(sang[w.n]); }).length; t.of = t.ws.length; t.score = t.of ? Math.round(t.yes * 100 / t.of) : null; });
    var oSc = oldT.filter(function (t) { return t.score !== null; }), oAvg = oSc.length ? Math.round(oSc.reduce(function (a, t) { return a + t.score; }, 0) / oSc.length) : 0, oCnt = oldT.reduce(function (a, t) { return a + t.yes; }, 0), oAll = oldT.reduce(function (a, t) { return a + t.of; }, 0);
    var tHead = function (t) { return el('div', { cls: 'tape-head' }, coverImg(t.k, 'cover-hist') || '', el('h5', { cls: 'serif', text: 'קלטת ' + t.k }),
      el('span', { cls: 'tape-score' + (t.score === null ? '' : t.score >= 80 ? ' hi' : t.score >= 50 ? ' mid' : '') }, t.score === null ? 'עוד לא נספר' : t.score + '%'), t.score === null ? '' : el('span', { cls: 'tape-of', text: t.yes + ' מתוך ' + t.of + ' ניגונים' })); };
    var sc = tapes.filter(function (t) { return t.score !== null; }), avg = sc.length ? Math.round(sc.reduce(function (a, t) { return a + t.score; }, 0) / sc.length) : 0;
    var card = function (w) {
      var v = sang[w.n];
      var isSang = (v === 1 || v === 2 || v === true);
      var lbl = (v === 2 || v === true) ? '✓ אזוי ווי ס\'דארף צו זיין' : (v === 1 ? '✓ צו יוצא זיין' : (v === false ? 'עדיין לא' : 'לא סומן'));
      if (markLocked(w.n)) return el('div', { cls: 'history-card st-lock' }, el('strong', { text: 'ניגון ' + dn(w.n) }), el('br'), w.title, el('br'), el('small', { text: '🔒 לסימון ממוצאי שבת' }));
      return el('button', { cls: 'history-card' + (v === 1 ? ' st-half' : isSang ? ' st-full' : v === false ? ' st-no' : ''), 'aria-label': 'סימון ניגון ' + dn(w.n) + ' ' + w.title, on: function () { pickMark(w, v, set); } },
        el('strong', { text: w.sp ? '🕯️ ' + w.occ : (w.n < START ? 'קודם ' : 'ניגון ') + dn(w.n) }), el('br'), w.title, el('br'), v === undefined || v === null ? el('span', { cls: 'tap', text: '👆 לחצו לסמן' }) : el('small', { text: lbl }));
    };
    var hist = tapes.slice().reverse().map(function (t) {
      return el('div', { cls: 'tape-group' },
        el('div', { cls: 'tape-head' }, coverImg(t.k, 'cover-hist') || '', el('h5', { cls: 'serif', text: 'קלטת ' + t.k }),
          el('span', { cls: 'tape-score' + (t.score === null ? '' : t.score >= 80 ? ' hi' : t.score >= 50 ? ' mid' : '') }, t.score === null ? 'עוד לא נספר' : t.score + '%'), t.score === null ? '' : el('span', { cls: 'tape-of', text: t.yes + ' מתוך ' + t.of + ' ניגונים' })),
        el('div', { cls: 'history-grid' }, fragOf(t.ws.slice().reverse().map(card))));
    });
    box.replaceChildren(
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px' },
        (function () {
          var wrap = el('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' });
          var show = function () {
            wrap.replaceChildren(el('h3', { cls: 'serif', style: 'margin:0;font-size:24px;color:var(--wine)', text: 'שלום, ' + me.name }),
              el('button', { cls: 'btn btn-outline btn-sm', id: 'editNameBtn', on: edit }, '✏️ שינוי השם'));
          };
          var edit = function () {
            var inp = el('input', { cls: 'archive-search', maxlength: '40', value: me.name, placeholder: 'שם פרטי ושם משפחה', 'aria-label': 'שם פרטי ושם משפחה', style: 'max-width:260px' });
            var save = function () { var n = inp.value.trim().replace(/\s+/g, ' '); var er = nameErr(n); if (er) { msg(er); inp.focus(); return; }
              call('register', { name: n, anon: !!me.anon }).then(function (j) { if (j) { me = j.me; $('userNameDisplay').textContent = me.name; drawTrack(); } }); };
            inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); if (e.key === 'Escape') show(); });
            wrap.replaceChildren(el('div', { style: 'flex-basis:100%;font-size:15px;color:var(--wine);font-weight:bold', text: NAME_RULE }), inp, el('button', { cls: 'btn btn-gold btn-sm', on: save }, 'שמירה'), el('button', { cls: 'btn btn-outline btn-sm', on: show }, 'ביטול')); setTimeout(function () { inp.focus(); inp.select(); }, 50);
            inp.focus(); inp.select();
          };
          show(); return wrap;
        })(),
        el('span', { cls: 'note-small', text: 'ניגון ' + dn(W) + ': "' + cur().title + '" · פרשת ' + cur().parsha })),
      el('p', { style: 'margin:12px 0 6px', text: 'שרתם השבוע את ניגון השבוע?' }),
      markLocked(W) ? el('div', { cls: 'lock-note', text: lockTxt() + ' – אחרי ששרים בשבת סביב השולחן 🕯️' }) : '',
      el('div', { cls: 'level-picker' + (markLocked(W) ? ' is-locked' : ''), style: 'grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin: 14px 0;' },
        el('button', {
          cls: 'level-btn' + (c === false ? ' selected-no' : ''),
          style: 'background:' + (c === false ? '#e2e8f0' : '#f8fafc') + ';border:' + (c === false ? '3px solid #64748b' : '2px solid #cbd5e1') + ';color:' + (c === false ? '#1e293b' : '#475569') + ';font-weight:bold;cursor:pointer;padding:16px 10px;border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:6px;transition:all .2s;box-shadow:' + (c === false ? '0 2px 8px rgba(100,116,139,0.3)' : 'none') + ';',
          'aria-pressed': String(c === false),
          on: function () { set(W, c === false ? null : false); }
        }, el('span', { cls: 'lvl-icon', style: 'font-size:24px', text: '⏳' }), el('span', { cls: 'lvl-title', style: 'font-size:15px;font-weight:bold', text: 'עדיין לא שרנו' })),
        el('button', {
          cls: 'level-btn' + (c === 1 ? ' selected-1' : ''),
          style: 'background:' + (c === 1 ? '#fde68a' : '#fffbeb') + ';border:' + (c === 1 ? '3px solid #d97706' : '2px solid #f59e0b') + ';color:#92400e;font-weight:bold;cursor:pointer;padding:16px 10px;border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:6px;transition:all .2s;box-shadow:' + (c === 1 ? '0 2px 8px rgba(217,119,6,0.3)' : 'none') + ';',
          'aria-pressed': String(c === 1),
          on: function () { set(W, c === 1 ? null : 1); }
        }, el('span', { cls: 'lvl-icon', style: 'font-size:24px', text: '🌿' }), el('span', { cls: 'lvl-title', style: 'font-size:15px;font-weight:bold', text: 'שרנו – צו יוצא זיין' })),
        el('button', {
          cls: 'level-btn' + (c === 2 || c === true ? ' selected-2' : ''),
          style: 'background:' + ((c === 2 || c === true) ? '#a7f3d0' : '#ecfdf5') + ';border:' + ((c === 2 || c === true) ? '3px solid #059669' : '2px solid #10b981') + ';color:#065f46;font-weight:bold;cursor:pointer;padding:16px 10px;border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:6px;transition:all .2s;box-shadow:' + ((c === 2 || c === true) ? '0 2px 8px rgba(5,150,105,0.3)' : 'none') + ';',
          'aria-pressed': String(c === 2 || c === true),
          on: function () { set(W, (c === 2 || c === true) ? null : 2); }
        }, el('span', { cls: 'lvl-icon', style: 'font-size:24px', text: '🌳' }), el('span', { cls: 'lvl-title', style: 'font-size:15px;font-weight:bold', text: 'שרנו – אזוי ווי ס\'דארף צו זיין' }))),
      el('p', { cls: 'tmsg note-small', style: 'min-height:1.4em' }),
      raffleBox(sang),
      el('div', { cls: 'stats-bar' },
        el('div', {}, el('div', { cls: 'stat-big', text: cnt + ' מתוך ' + NW().length }), el('div', { cls: 'note-small', text: 'ניגונים ששרתם' })),
        el('div', {}, el('div', { cls: 'stat-big', text: String(avg) }), el('div', { cls: 'note-small', text: 'הציון הממוצע שלכם (ממוצע ציוני הקלטות)' })),
        el('div', {}, el('div', { cls: 'stat-big', text: '🔥 ' + streakOf(sang) }), el('div', { cls: 'note-small', text: 'שבתות ברצף' }))),
      el('h4', { style: 'margin:28px 0 10px;font-size:18px', text: 'ההיסטוריה שלי' }),
      el('div', { cls: 'hist-hint' }, el('strong', { text: '👇 שרתם ניגון מהשבועות הקודמים? ' }), 'לחצו על הריבוע שלו ועדכנו ששרתם!'),
      el('div', { cls: 'hist-legend' },
        el('span', {}, el('i', { style: 'background:#d1fae5;border:2px solid #10b981' }), 'שרנו – אזוי ווי ס\'דארף צו זיין'),
        el('span', {}, el('i', { style: 'background:#fef3c7;border:2px solid #f59e0b' }), 'שרנו – צו יוצא זיין'),
        el('span', {}, el('i', { style: 'background:#f1f5f9;border:1px dashed #94a3b8' }), 'עדיין לא')),
      fragOf(hist),
      oldT.length ? el('h4', { cls: 'old-hist-h', text: '📜 ההיסטוריה שלי מהסבב הקודם' }) : '',
      oldT.length ? el('div', { cls: 'stats-bar' },
        el('div', {}, el('div', { cls: 'stat-big', text: oCnt + ' מתוך ' + oAll }), el('div', { cls: 'note-small', text: 'ניגונים ששרתם בסבב הקודם' })),
        el('div', {}, el('div', { cls: 'stat-big', text: String(oAvg) }), el('div', { cls: 'note-small', text: 'הציון הממוצע שלכם בסבב הקודם (ממוצע ציוני הקלטות)' }))) : '',
      fragOf(oldT.slice().reverse().map(function (t) { return el('div', { cls: 'tape-group' }, tHead(t), el('div', { cls: 'history-grid' }, fragOf(t.ws.slice().reverse().map(card)))); })),
      (function () { var L = window.nigunSpecial ? window.nigunSpecial.list() : []; if (!L.length) return ''; var y = L.filter(function (w) { return isSung(sang[w.n]); }).length;
        return el('div', { cls: 'tape-group sp-track' }, el('div', { cls: 'tape-head' }, el('h5', { cls: 'serif', text: '🕯️ עניינא דיומא' }), el('span', { cls: 'tape-of', text: y + ' מתוך ' + L.length + ' · לא נכנס לציון ולממוצע' })), el('div', { cls: 'history-grid' }, fragOf(L.slice().reverse().map(card)))); })(),
      el('div', { cls: 'prefs-box' },
        el('h4', { style: 'margin:0 0 6px;font-size:18px', text: 'מיילים אישיים' }),
        el('p', { cls: 'note-small', style: 'margin:0 0 10px', text: 'ניגון השבוע נשלח לכל המשפחה בקבוצת המייל המשפחתית. כאן אפשר לבקש בנוסף:' }),
        el('label', { cls: 'pref-toggle' }, cb2, el('span', {}, el('strong', { text: 'מוצאי שבת: ' }), 'תזכורת אישית עם קישור לעדכן אם שרנו')),
        el('label', { cls: 'pref-toggle' }, cb1, el('span', {}, el('strong', { text: '📬 תוכן חדש: ' }), 'האם תרצו לקבל מייל כשעולה תוכן מעניין לאתר? (חוץ מהניגון השבועי והמילים)')),
        el('p', { cls: 'note-small', text: 'המיילים נשלחים ל־' + email + '. אפשר לבטל בכל עת.' }),
        el('h4', { style: 'margin:18px 0 6px;font-size:18px', text: 'רשימת "מי שר השבוע"' }),
        el('label', { cls: 'pref-toggle' }, cb3, el('span', { text: 'להופיע בלי שם (יופיע "ללא שם" ומספר). נספרים, אבל השם לא מוצג' }))));
  }

  /* ---------- דף להדפסה לשבת ---------- */
  /* דף ההדפסה נשמר אחרי שהוכן פעם אחת – בזיכרון ובדפדפן – ולא מוכן מחדש */
  var PRC = {};
  function hashStr(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; }
  function prDb() { return new Promise(function (res, rej) { try { var r = indexedDB.open('nigun_print', 1); r.onupgradeneeded = function () { r.result.createObjectStore('p'); }; r.onsuccess = function () { res(r.result); }; r.onerror = rej; } catch (e) { rej(e); } }); }
  function idbGet(k) { return prDb().then(function (db) { return new Promise(function (res) { var q = db.transaction('p').objectStore('p').get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function idbPut(k, v) { prDb().then(function (db) { try { db.transaction('p', 'readwrite').objectStore('p').put(v, k); } catch (e) {} }).catch(function () {}); }
  function paintCached(win, cc) {
    var d = win.document, pg = d.querySelector('.pg'); if (pg) pg.remove();
    var cv = d.createElement('canvas'); cv.width = cc.width; cv.height = cc.height; cv.getContext('2d').drawImage(cc, 0, 0);
    cv.style.cssText = 'display:block;width:210mm;height:297mm;margin:0 auto;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,.15)';
    d.body.appendChild(cv); d.body.classList.remove('prep');
    var st = d.createElement('style'); st.textContent = '@page{size:A4;margin:0}@media print{body{padding:0!important;background:#fff!important}canvas{box-shadow:none!important}}'; d.head.appendChild(st);
    setTimeout(function () { win.print(); }, 300);
  }
  function printSheet(n, sp, opts) {
    var w = byN(n) || cur(); if (!w) return;
    loadLyrics();
    var b = blocksOf(w);
    if (!b) { if (LY && !Object.keys(LY).length) { setTimeout(function () { printSheet(n, sp, opts); }, 700); return; } if (opts) { opts.onCanvas(null); return; } alert('המילים של הניגון הזה עוד לא הועלו.'); return; }
    var sb = sp ? blocksOf(sp) : null; if (sp && !sb) sp = null;
    var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var body = b.map(function (x) {
      if (x[0] === 'l') return '<h3>' + E(x[1]) + '</h3>';
      if (x[0] === 'p') return '<p class="pr">' + String(x[1]).split(/\s*\/\s*/).filter(Boolean).map(E).join('<br>') + '</p>';
      return '<p class="st">' + x[1].map(E).join('<br>') + '</p>';
    }).join('');
    if (sp) { var mk = function (bb) { return bb.map(function (x) { if (x[0] === 'l') return '<h3>' + E(x[1]) + '</h3>'; if (x[0] === 'p') return '<p class="pr">' + String(x[1]).split(/\s*\/\s*/).filter(Boolean).map(E).join('<br>') + '</p>'; return '<p class="st">' + x[1].map(E).join('<br>') + '</p>'; }).join(''); };
      body = '<h2 class="sec">🎵 ניגון השבוע: ' + E(w.title) + '</h2>' + body + '<h2 class="sec sp">🕯️ עניינא דיומא' + (sp.occ ? ' · ' + E(sp.occ) : '') + ': ' + E(sp.title) + '</h2>' + mk(sb); }
    var base = location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
    var html = '<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>' + E(w.title) + ' – דף לשבת</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;900&display=swap" rel="stylesheet"><style>' +
      '@page{size:A4;margin:9mm}*{box-sizing:border-box}html,body{margin:0;background:#fff}body{font-family:"Frank Ruhl Libre","David",serif;color:#22141a;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.pg{width:192mm;height:278mm;margin:0 auto;display:flex;flex-direction:column;overflow:hidden}' +
      '.hd{position:relative;display:flex;align-items:center;gap:14px;padding:12px 18px;border-radius:14px 14px 0 0;background:linear-gradient(135deg,#6b2038,#3a0f1d);color:#fff}' +
      '.hd img{width:78px;height:78px;border-radius:50%;object-fit:cover;border:3px solid #e2b33c;flex:none}' +
      '.hd .mid{flex:1;text-align:center}.hd .k{font-size:13px;letter-spacing:1px;color:#e9cf8a}.hd h1{margin:2px 0;font-size:34px;font-weight:900;color:#f3cf6a;line-height:1.1}.hd .s{font-size:15px;color:#f6e9ee}' +
      '.hd .tp{flex:none;width:175px;font-size:12px;line-height:1.5;text-align:center;border:1px solid rgba(226,179,60,.7);border-radius:10px;padding:6px 8px;color:#f6e9ee}.hd .tp b{display:block;color:#f3cf6a;font-size:15px}.hd .tpc{display:block;width:70px;height:70px;object-fit:cover;border-radius:6px;margin:0 auto 4px;border:1px solid rgba(226,179,60,.7)}' +
      '.rule{height:6px;background:linear-gradient(90deg,#b8862a,#f3cf6a,#b8862a);border-radius:0 0 6px 6px;margin-bottom:10px}' +
      '.bd{flex:1;column-gap:18px;column-rule:1px solid #e2c27a;text-align:center;line-height:1.45;overflow:hidden}' +
      '.bd h3{break-after:avoid;margin:0 0 4px;padding-bottom:2px;font-size:1.15em;color:#5b1a2e;border-bottom:1.5px solid #e2b33c;display:inline-block}' +
      '.bd .st{margin:0 0 .7em;break-inside:avoid}.bd .pr{margin:0 0 .6em;font-size:.82em;font-style:italic;color:#6d5a60;break-inside:avoid}' +
      '.sec{column-span:none;break-after:avoid;margin:0 0 6px;padding:3px 8px;font-size:1.05em;background:#5b1a2e;color:#f3cf6a;border-radius:6px;text-align:center}.sec.sp{background:#6b4a10;color:#fff6dc;margin-top:6px}' +
      '.ft .yn{display:flex;align-items:center;gap:6px;text-align:right}.ft .yn img{width:34px;height:34px;object-fit:contain;border-radius:6px;background:#fff;border:1px solid #e2b33c}' +
      '.ft{display:flex;justify-content:space-between;align-items:center;border-top:2px solid #e2b33c;padding-top:5px;margin-top:6px;font-size:12px;color:#6d5a60}.ft b{color:#5b1a2e;font-size:15px}' +
      'body{-webkit-user-select:none;user-select:none}.prep .pg{visibility:hidden}.prep .bar button{display:none}.prep .bar:after{content:"מכינים את הדף להדפסה…";font-size:18px;color:#5b1a2e}'+'@media screen{body{background:#eee;padding:16px}.pg{background:#fff;box-shadow:0 4px 20px rgba(0,0,0,.15);padding:9mm;width:210mm;height:297mm}.bar{text-align:center;margin-bottom:12px}.bar button{font:inherit;font-size:16px;padding:8px 22px;border-radius:999px;border:0;background:#e2b33c;color:#5b1a2e;font-weight:700;cursor:pointer}}@media print{.bar{display:none}}' +
      '</style></head><body><div class="bar"><button onclick="print()">🖨️ הדפסה</button></div><div class="pg">' +
      '<div class="hd"><img src="' + base + 'zeide.jpg" alt=""><div class="mid"><div class="k">' + (w.sp ? '🕯️ עניינא דיומא' : w.arch ? 'מניגוני זיידי' : 'ניגון השבוע · ' + dn(w.n)) + '</div><h1>' + E(w.title) + '</h1><div class="s">' + (w.sp ? E(w.occ || '') + (w.date ? ' · ' + E(w.date) : '') : w.arch ? 'ר\' יום טוב עהרליך זצ"ל' : 'פרשת ' + E(w.parsha) + (w.date ? ' · ' + E(w.date) : '')) + '</div></div>' +
      '<div class="tp">' + (coverOf(w.tape) ? '<img class="tpc" src="' + new URL(coverOf(w.tape), location.href).href + '" alt="">' : '') + '<b>קלטת ' + E(w.tape) + '</b>ניגון ' + E(w.i) + ' מתוך ' + E(w.of) + (w.page ? '<br>' + E(pageTxt(w)) : '') + '</div></div><div class="rule"></div>' +
      '<div class="bd" id="bd">' + body + '</div>' +
      '<div class="ft"><span class="yn"><img src="' + base + 'yiddish-nachas-logo.jpg" alt=""><span>באדיבות מכון יידיש נחת<br>MYN0036@gmail.com</span></span><b>שבת שלום ומבורך!</b><span>ניגוני ר\' יום טוב עהרליך זצ"ל<br>ניגון השבוע · אתר המשפחה</span></div></div>' +
      '</body></html>';
    var ifr = null; if (opts) { ifr = document.createElement('iframe'); ifr.style.cssText = 'position:fixed;left:-10000px;top:0;width:900px;height:1300px;border:0;visibility:hidden'; document.body.appendChild(ifr); }
    var win = ifr ? ifr.contentWindow : window.open('', '_blank');
    var fin = function (cv) { if (!opts) return false; try { opts.onCanvas(cv, key); } catch (e) {} setTimeout(function () { if (ifr) ifr.remove(); }, 50); return true; };
    if (!win) { alert('הדפדפן חסם את החלון. אפשרו חלונות קופצים לאתר ונסו שוב.'); return; }
    win.document.open(); win.document.write(html); win.document.close();
    var fit = function () {
      var d = win.document, bd = d.getElementById('bd'); if (!bd) return;
      var fits = function () { return bd.scrollHeight <= bd.clientHeight + 1 && bd.scrollWidth <= bd.clientWidth + 1; }, best = null;
      for (var c = sp ? 3 : 1; c <= 3 && !best; c++) { bd.style.columnCount = c; for (var f = 20; f >= 9; f -= 0.5) { bd.style.fontSize = f + 'px'; if (fits()) { if (c === 1 && f < 15) break; best = [c, f]; break; } } }
      if (!best) { bd.style.columnCount = 3; bd.style.fontSize = '9px'; }
    };
    /* הדף מודפס כתמונה בלבד, כדי שגם PDF שנשמר ממנו לא יכיל טקסט שאפשר להעתיק */
    var toData = function (u) { return fetch(u).then(function (r) { return r.blob(); }).then(function (bl) { return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(bl); }); }); };
    var raster = function () {
      var d = win.document, pg = d.querySelector('.pg'); if (!pg) return;
      var css = d.querySelector('style').textContent, chars = Array.from(new Set(pg.textContent.replace(/\s/g, ''))).join('');
      var fontP = fetch('https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;900&display=block&text=' + encodeURIComponent(chars + ' ')).then(function (r) { return r.text(); }).then(function (t) {
        var us = t.match(/url\([^)]+\)/g) || [];
        return Promise.all(us.map(function (u) { return toData(u.slice(4, -1).replace(/['"]/g, '')).then(function (du) { return [u, 'url(' + du + ')']; }); })).then(function (ps) { ps.forEach(function (x) { t = t.split(x[0]).join(x[1]); }); return t; });
      }).catch(function () { return ''; });
      var cl = pg.cloneNode(true), ims = Array.prototype.slice.call(cl.querySelectorAll('img'));
      var imgP = Promise.all(ims.map(function (im) { return toData(im.src).then(function (du) { im.setAttribute('src', du); }).catch(function () { im.remove(); }); }));
      Promise.all([fontP, imgP]).then(function (r) {
        var X = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" dir="rtl" lang="he" style="margin:0;font-family:\'Frank Ruhl Libre\',David,serif;color:#22141a"><style>' + X(r[0] + css + '.pg{box-shadow:none!important;margin:0!important;visibility:visible!important}') + '</style>' + new XMLSerializer().serializeToString(cl) + '</div></foreignObject></svg>';
        var img = new Image();
        img.onload = function () {
          setTimeout(function () {
            if (done) return; done = true;
            var S = 3, cv = d.createElement('canvas'); cv.width = 794 * S; cv.height = 1123 * S;
            var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.scale(S, S); cx.drawImage(img, 0, 0);
            cv.style.cssText = 'display:block;width:210mm;height:297mm;margin:0 auto;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,.15)';
            pg.remove(); d.body.appendChild(cv); d.body.classList.remove('prep');
            try { var cc = document.createElement('canvas'); cc.width = cv.width; cc.height = cv.height; cc.getContext('2d').drawImage(cv, 0, 0); PRC[key] = cc; cv.toBlob(function (bl) { if (bl) idbPut(key, bl); }, 'image/jpeg', 0.92); } catch (e) {}
            if (fin(cv)) return;
            var st = d.createElement('style'); st.textContent = '@page{size:A4;margin:0}@media print{body{padding:0!important;background:#fff!important}canvas{box-shadow:none!important}}'; d.head.appendChild(st);
            setTimeout(function () { win.print(); }, 300);
          }, 250);
        };
        img.onerror = function () { pg.remove(); d.body.classList.remove('prep'); d.querySelector('.bar').textContent = 'לא הצלחנו להכין את הדף בדפדפן הזה. נסו בכרום.'; };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    };
    win.document.body.classList.add('prep');
    ['contextmenu', 'selectstart', 'dragstart', 'copy'].forEach(function (ev) { win.document.addEventListener(ev, function (e) { e.preventDefault(); }); });
    var key = 'pr2|' + hashStr(html), done = false;
    var useC = function (cc) { if (done || !cc) return; done = true; if (fin(cc)) return; paintCached(win, cc); };
    if (PRC[key]) useC(PRC[key]); else idbGet(key).then(function (bl) { if (!bl || done) return; var im = new Image(); im.onload = function () { var cc = document.createElement('canvas'); cc.width = im.naturalWidth; cc.height = im.naturalHeight; cc.getContext('2d').drawImage(im, 0, 0); PRC[key] = cc; useC(cc); }; im.src = URL.createObjectURL(bl); });
    var tries = 0, go = function () { if (done) return; fit(); var im = win.document.images[0], ready = !im || im.complete; if (++tries < 3 || (!ready && tries < 10)) setTimeout(go, 500); else raster(); };
    setTimeout(go, 300);
  }
  /* מנהל: הכנה מראש של דפי ההדפסה לשבוע הבא, כדי שיצורפו למייל המשפחתי של יום ראשון */
  var prepBusy = false;
  function loadJsPdf() { return window.jspdf ? Promise.resolve(window.jspdf) : new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; sc.onload = function () { res(window.jspdf); }; sc.onerror = rej; document.head.appendChild(sc); }); }
  function prepPrints() {
    if (prepBusy || !admin) return; prepBusy = true;
    api('prState').then(function (j) {
      if (!j || !j.ok || !j.w) { prepBusy = false; return; }
      loadLyrics();
      var w = j.w, have = j.have || {}, L = window.nigunSpecial ? window.nigunSpecial.list() : [], sp = null;
      if (j.sp) sp = L.filter(function (x) { return x.title === j.sp.title; })[0] || null;
      var jobs = [['weekly', w, null]]; if (sp) { jobs.push(['both', w, sp]); jobs.push(['sp', sp, null]); }
      var made = 0;
      var step = function (i) {
        if (i >= jobs.length) { prepBusy = false; if (made) toastA('🖨️ דפי ההדפסה לשבוע הבא (' + w.title + ') הוכנו למייל של יום ראשון ✓'); return; }
        var jb = jobs[i];
        if (!LY || !Object.keys(LY).length) { setTimeout(function () { step(i); }, 1500); return; }
        printSheet(jb[1], jb[2], { onCanvas: function (cv, key) {
          if (!cv) { step(i + 1); return; }
          if (have[jb[0]] && have[jb[0]].hash === key && have[jb[0]].title === w.title) { step(i + 1); return; }
          loadJsPdf().then(function (jp) {
            var c2 = document.createElement('canvas'), sc = Math.min(1, 1654 / cv.width); c2.width = Math.round(cv.width * sc); c2.height = Math.round(cv.height * sc); c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height);
            var doc = new jp.jsPDF({ unit: 'mm', format: 'a4' }); doc.addImage(c2.toDataURL('image/jpeg', 0.82), 'JPEG', 0, 0, 210, 297);
            var b64 = doc.output('datauristring').split(',')[1];
            return api('prUp', { n: w.n, kind: jb[0], title: w.title, sp: sp ? sp.title : '', hash: key, b64: b64 });
          }).then(function (r) { if (r && r.ok) made++; step(i + 1); }).catch(function () { step(i + 1); });
        } });
      };
      step(0);
    }).catch(function () { prepBusy = false; });
  }
  function toastA(t) { var d = el('div', { style: 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#5b1a2e;color:#fff;padding:10px 18px;border-radius:999px;z-index:9999;font-size:15px;box-shadow:0 6px 18px rgba(0,0,0,.3)', text: t }); document.body.append(d); setTimeout(function () { d.remove(); }, 6000); }
  $('heroPrintBtn').addEventListener('click', function () {
    var L = window.nigunSpecial ? window.nigunSpecial.list() : [], sp = L.filter(function (x) { return x.cur; })[0] || L[L.length - 1];
    if (!sp || !blocksOf(sp)) { printSheet(cur().n); return; }
    $('prSpT').textContent = sp.title; openM('printModal');
    $('prOnly').onclick = function () { closeM('printModal'); printSheet(cur().n); };
    $('prBoth').onclick = function () { closeM('printModal'); printSheet(cur().n, sp); };
    $('prSpT2').textContent = sp.title; $('prSpOnly').onclick = function () { closeM('printModal'); printSheet(sp); };
  });
  window.nigunTools = { reader: openReader, karaoke: openKaraoke, perf: openPerf, print: printSheet, sync: rSync, hasLyrics: function (w) { loadLyrics(); return !!blocksOf(w); }, noLyrics: noLyTape, hasPerf: function (w) { return !!perfOf(w); }, lyReady: function () { return !!(LY && Object.keys(LY).length); }, cover: coverOf };

  /* ---------- בחירת רמה לניגון מההיסטוריה ---------- */
  function pickMark(w, v, set) {
    $('markTitle').textContent = (w.sp ? w.occ : 'ניגון ' + dn(w.n)) + ': "' + w.title + '"';
    var opt = function (cls, icon, txt, val, on) { return el('button', { cls: 'mp ' + cls + (on ? ' sel' : ''), on: function () { closeM('markModal'); if (!on) set(w.n, val); } }, el('span', { text: icon }), txt); };
    $('markBody').replaceChildren(
      el('p', { style: 'margin:0 0 4px;color:var(--mute)', text: 'שרתם את הניגון הזה? בחרו:' }),
      opt('full', '🌳', 'שרנו – אזוי ווי ס\'דארף צו זיין', 2, v === 2 || v === true),
      opt('half', '🌿', 'שרנו – צו יוצא זיין', 1, v === 1),
      opt('no', '⏳', 'עדיין לא שרנו', false, v === false),
      (v === undefined || v === null) ? '' : el('button', { cls: 'mp-clear', on: function () { closeM('markModal'); set(w.n, v); } }, 'ניקוי הסימון'));
    openM('markModal');
  }

  /* ---------- קצב השמעה (לכל רצועה) ---------- */
  var RATES = [0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.2, 1.25, 1.35, 1.5, 1.75, 2], RATE = 1, curA = null;
  try { RATE = parseFloat(localStorage.getItem('nigun_rate')) || 1; } catch (e) {}
  function applyRate(a) { if (!a) return; try { a.playbackRate = RATE; a.preservesPitch = true; a.mozPreservesPitch = true; a.webkitPreservesPitch = true; } catch (e) {} }
  function spUi() { $('spVal').textContent = (Math.round(RATE * 100) / 100) + '×'; $('speedBar').hidden = !(curA && !curA.paused); }
  function setRate(r) { RATE = r; try { localStorage.setItem('nigun_rate', String(r)); } catch (e) {} document.querySelectorAll('audio').forEach(applyRate); [audio, kAudio].forEach(applyRate); spUi(); }
  function step(d) { var i = RATES.indexOf(RATE); if (i < 0) i = RATES.indexOf(1); i = Math.max(0, Math.min(RATES.length - 1, i + d)); setRate(RATES[i]); }
  function watch(a) { a.addEventListener('play', function () { curA = a; applyRate(a); spUi(); }); a.addEventListener('pause', function () { setTimeout(spUi, 50); }); a.addEventListener('ended', function () { setTimeout(spUi, 50); }); a.addEventListener('ratechange', function () { if (Math.abs(a.playbackRate - RATE) > 0.001 && a === curA && !a.paused) applyRate(a); }); }
  watch(audio); watch(kAudio);
  window.nigunWatch = watch; window.nigunSliderKeys = sliderKeys;
  /* בטלפון תיבת הקרדיט עוברת אל מתחת לנגן, כדי שכפתור הניגון ייראה במסך הראשון */
  (function () {
    var cr = $('heroCredit'); if (!cr) return; var home = cr.parentNode, nxt = cr.nextSibling, pb = document.querySelector('#hero .player-box'); if (!pb) return;
    var mq = window.matchMedia('(max-width: 600px)');
    var mv = function () { if (mq.matches) { if (cr.previousSibling !== pb) pb.parentNode.insertBefore(cr, pb.nextSibling); cr.classList.add('under'); } else if (cr.parentNode !== home) { home.insertBefore(cr, nxt); cr.classList.remove('under'); } };
    mv(); if (mq.addEventListener) mq.addEventListener('change', mv); else mq.addListener(mv);
  })();
  /* בחלון "לשיר עם המילים" סרגל הקצב עובר לשורה משלו מתחת לכפתורים, כדי שלא יכסה אותם */
  (function () {
    var sb = $('speedBar'), home = sb.parentNode, km = $('karaokeModal'), ctl = km.querySelector('.karaoke-controls');
    var place = function () { if (!km.hidden) { if (sb.parentNode !== km.querySelector('.modal-container')) ctl.parentNode.insertBefore(sb, ctl.nextSibling); sb.classList.add('in-modal'); } else if (sb.parentNode !== home) { home.appendChild(sb); sb.classList.remove('in-modal'); } };
    new MutationObserver(place).observe(km, { attributes: true, attributeFilter: ['hidden'] });
  })();
  /* כשחלון פתוח – מסתירים את הסרגל התחתון, כפתור הנגישות וכפתור החזרה למעלה */
  (function () {
    var ms = Array.prototype.slice.call(document.querySelectorAll('.modal-overlay'));
    var upd = function () { document.body.classList.toggle('modal-open', ms.some(function (m) { return !m.hidden; })); };
    var mo = new MutationObserver(upd); ms.forEach(function (m) { mo.observe(m, { attributes: true, attributeFilter: ['hidden'] }); });
  })();
  document.addEventListener('play', function (e) { if (e.target && e.target.tagName === 'AUDIO') { curA = e.target; applyRate(e.target); spUi(); } }, true);
  document.addEventListener('pause', function (e) { if (e.target && e.target.tagName === 'AUDIO') setTimeout(spUi, 50); }, true);
  $('spSlow').addEventListener('click', function () { step(-1); });
  $('spFast').addEventListener('click', function () { step(1); });
  $('spReset').addEventListener('click', function () { setRate(1); });

  /* ---------- רצף וחגיגה ---------- */
  function isSung(v) { return v === true || v === 1 || v === 2; }
  var RAFFLE = (window.CFG && CFG.RAFFLE) || { on: true, tape: 'מידות', need: 8, of: 9, from: 15, prize: 'זכות לקניית ספרים ב־100 ש"ח (לבחירה חופשית)' };
  function raffleWs() { return weeks.filter(function (w) { return w.n >= RAFFLE.from && String(w.tape || '').trim() === RAFFLE.tape; }); }
  function raffleCnt(sang) { return raffleWs().filter(function (w) { return isSung((sang || {})[w.n]); }).length; }
  function raffleBox(sang) {
    if (!RAFFLE.on && !admin) return '';
    var ws = raffleWs(), got = raffleCnt(sang), left = Math.max(0, RAFFLE.need - got), ok = got >= RAFFLE.need;
    var dots = []; for (var i = 0; i < RAFFLE.of; i++) { var w = ws[i], st = w ? (isSung(sang[w.n]) ? 'on' : 'miss') : 'future';
      dots.push(el('span', { cls: 'rf-dot rf-' + st + (i === RAFFLE.need - 1 ? ' rf-goal' : ''), title: w ? w.title : 'ניגון שעוד יגיע' }, st === 'on' ? '♪' : (i === RAFFLE.need - 1 ? '🎟️' : ''))); }
    try { if (ok && !localStorage.getItem('nigun_rf_ok')) { localStorage.setItem('nigun_rf_ok', '1'); setTimeout(function () { $('cheerTitle').textContent = '🎟️ נכנסתם להגרלה!'; $('cheerText').textContent = 'שרתם ' + got + ' מניגוני קלטת ' + RAFFLE.tape + '. אתם משתתפים בהגרלה על ' + RAFFLE.prize + '. בהצלחה!'; $('cheerBadge').replaceChildren(); openM('cheerModal'); }, 900); } } catch (e) {}
    return el('div', { cls: 'raffle-box' + (ok ? ' rf-win' : '') },
      !RAFFLE.on ? el('div', { cls: 'rs-adm', style: 'position:absolute;top:8px;left:10px', text: '👁 עדיין מוסתר – רק אתה רואה' }) : '',
      el('div', { cls: 'rf-head' }, el('span', { cls: 'rf-gift', text: '🎁' }), el('div', {}, el('div', { cls: 'rf-title serif', text: 'הגרלה לסיום קלטת ' + RAFFLE.tape + '!' }),
        el('div', { cls: 'rf-sub', text: 'מי ששר לפחות ' + RAFFLE.need + ' מתוך ' + RAFFLE.of + ' ניגוני הקלטת (80%) נכנס להגרלה על ' + RAFFLE.prize + ', בזכות תורם נדיב.' }))),
      el('div', { cls: 'rf-dots' }, fragOf(dots)),
      el('div', { cls: 'rf-status' }, ok ? '🎟️ יש לכם כרטיס להגרלה! המשיכו לשיר עד סוף הקלטת.' : (got ? 'שרתם ' + got + ' · עוד ' + left + ' ניגונים לכרטיס 🎟️' : 'עוד ' + left + ' ניגונים לכרטיס 🎟️ · מתחילים השבוע!')),
      el('div', { cls: 'rf-count', text: (RAFFLE.of - ws.length > 0 ? '⏳ עוד ' + (RAFFLE.of - ws.length) + ' שבתות לסיום הקלטת וההגרלה' : '🏁 הקלטת הסתיימה – ההגרלה בקרוב!') }),
      el('div', { cls: 'note-small', style: 'margin-top:6px' }, 'שכחתם לסמן שבוע? אפשר לעדכן בהיסטוריה למטה. ', el('a', { href: '#', on: function (e) { e.preventDefault(); raffleAd(true); }, text: '📜 למודעה המלאה' })));
  }
  function streakOf(sang) { // שבתות רצופות אחורה מהשבוע הנוכחי (אם עוד לא סומן השבוע, מתחילים משבוע שעבר)
    var ns = NW().map(function (w) { return w.n; }).sort(function (a, b) { return b - a; }), i = 0, c = 0;
    if (ns.length && !isSung(sang[ns[0]])) i = 1;
    for (; i < ns.length && isSung(sang[ns[i]]); i++) c++;
    return c;
  }
  function cheer() {
    if (!me) return; var sang = me.sang || {}, st = streakOf(sang), w = cur();
    var tape = weeks.filter(function (x) { return x.tape === w.tape; }), yes = tape.filter(function (x) { return isSung(sang[x.n]); }).length;
    var last = w.i && w.of && w.i >= w.of, score = tape.length ? Math.round(yes * 100 / tape.length) : 0;
    $('cheerTitle').textContent = st > 1 ? st + ' שבתות ברצף!' : 'יישר כח!';
    $('cheerText').textContent = st > 1 ? 'שרתם את "' + w.title + '", וזו השבת ה-' + st + ' ברציפות שאתם שרים את ניגון השבוע. שבת שלום!' : 'שרתם את "' + w.title + '". נתראה בשבת הבאה עם הניגון הבא!';
    $('cheerBadge').replaceChildren(last ? el('div', { cls: 'cheer-badge' }, el('div', { text: '🏅 קלטת ' + w.tape + ' הסתיימה!' }), el('div', { style: 'font-size:30px;margin-top:4px', text: 'הציון שלכם: ' + score }), el('div', { style: 'font-weight:400;font-size:14px', text: 'שרתם ' + yes + ' מתוך ' + tape.length + ' ניגונים בקלטת' + (yes === tape.length ? ' – כולם!' : '') })) : '');
    openM('cheerModal');
  }

  /* ---------- מי שר השבוע ---------- */
  var WHO = null, WHO_START = 15;
  function gem(s) { var v = { 'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400 }, t = 0;
    String(s).replace(/["'״׳]/g, '').split('').forEach(function (c) { t += v[c] || 0; }); return t; }
  var MON = { 'חשוון': 'חשון', 'סיוון': 'סיון', 'מרחשוון': 'חשון' };
  var HD = null;
  function hebKey(day, mon, yr) { mon = String(mon).replace(/["'״׳\s]/g, ''); return day + '|' + (MON[mon] || mon) + '|' + yr; }
  function hebDate(str) { // "כ"ג טבת תשפ"ז" -> YYYY-MM-DD
    try {
      if (!HD) { HD = {}; var f = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), t0 = Date.now();
        for (var i = -500; i <= 200; i++) { var d = new Date(t0 + i * 864e5), p = f.formatToParts(d), o = {};
          p.forEach(function (x) { o[x.type] = x.value; }); var m = String(o.month || '').replace(/^ב/, '');
          HD[hebKey(parseInt(o.day, 10), m, parseInt(o.year, 10))] = d.toISOString().slice(0, 10); } }
      var t = String(str).trim().split(/\s+/); if (t.length < 3) return null;
      var day = gem(t[0]), yr = gem(t[t.length - 1]) + 5000, mon = t.slice(1, -1).join('');
      return HD[hebKey(day, mon, yr)] || null;
    } catch (e) { return null; }
  }
  function nowIL() { var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { d: p.year + '-' + p.month + '-' + p.day, h: parseInt(p.hour, 10) }; }
  /* צאת השבת לפי מקום המגורים (לפי אזור הזמן במכשיר) – שעה אחרי השקיעה */
  var PLACES = { 'Asia/Jerusalem': [31.78, 35.22], 'Asia/Tel_Aviv': [32.08, 34.78], 'America/New_York': [40.68, -73.94], 'America/Toronto': [43.7, -79.42], 'America/Montreal': [45.5, -73.57], 'America/Chicago': [41.88, -87.63], 'America/Los_Angeles': [34.05, -118.24], 'Europe/London': [51.57, -0.07], 'Europe/Brussels': [51.22, 4.40], 'Europe/Paris': [48.86, 2.35], 'Europe/Zurich': [47.37, 8.54], 'Europe/Vienna': [48.21, 16.37], 'Australia/Melbourne': [-37.87, 145.0] };
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jerusalem'; } catch (e) { return 'Asia/Jerusalem'; } })();
  var NIGHT_MIN = 60;
  function sunsetMs(iso, lat, lon) {
    var p = iso.split('-').map(Number), rad = Math.PI / 180, J = Date.UTC(p[0], p[1] - 1, p[2], 12) / 864e5 + 2440587.5;
    var n = Math.round(J - 2451545.0 + 0.0008), Js = n - lon / 360, M = (357.5291 + 0.98560028 * Js) % 360;
    var C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad), L = (M + C + 180 + 102.9372) % 360;
    var Jt = 2451545 + Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad), dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    var cw = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    var w = Math.acos(Math.max(-1, Math.min(1, cw))) / rad; return (Jt + w / 360 - 2440587.5) * 864e5;
  }
  function motzashMs(iso) { var pl = PLACES[TZ] || PLACES['Asia/Jerusalem']; return sunsetMs(iso, pl[0], pl[1]) + NIGHT_MIN * 60000; }
  function motzashTxt(iso) { try { return new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', timeZone: PLACES[TZ] ? TZ : 'Asia/Jerusalem' }).format(new Date(motzashMs(iso))); } catch (e) { return ''; } }
  function markLocked(num) { var w = weeks.filter(function (x) { return x.n === num; })[0]; if (!w) return false; var d = hebDate(w.date); if (!d) return false; return Date.now() < motzashMs(d); }
  var LOCK_TXT = '🔒 אפשר לסמן את ניגון השבוע רק ממוצאי שבת';
  function lockTxt() { var w = cur(), d = w && hebDate(w.date), t = d && motzashTxt(d); return LOCK_TXT + (t ? ' (בערך ' + t + ')' : ''); }
  function shownWeek() { // השבת האחרונה שכבר יצאה
    var best = null, now = Date.now();
    weeks.forEach(function (w) { var d = hebDate(w.date); if (!d) return; if (now >= motzashMs(d)) best = w; });
    return best || (weeks.length > 1 ? weeks[weeks.length - 2] : cur());
  }
  function anonLbl(n) { return String(n).replace(/^משפחה (\d+)$/, 'ללא שם $1'); }
  function isAnon(n) { return /^ללא שם \d+$/.test(n); }
  function chip(n) { return el('li', { cls: isAnon(n) ? 'anon' : '', text: n }); }
  function drawWho() {
    var b = $('whoSang'); if (!b) return;
    if (!WHO || !weeks.length) { b.hidden = true; return; }
    var w = shownWeek(); if (!w) { b.hidden = true; return; }
    var names = (WHO.sang && WHO.sang[w.n]) || [], tot = WHO.total || 0, c = names.length, pct = tot ? Math.round(c * 100 / tot) : 0;
    if (w.n < WHO_START) { // עד שמתחילים: רק מי שנרשם
      var reg = (WHO.reg || []).map(anonLbl), na = reg.filter(isAnon).length; for (var ai = reg.length; ai < tot; ai++) reg.push('ללא שם ' + (++na));
      b.replaceChildren(
        el('p', { cls: 'ws-when', text: 'המעקב המשפחתי' }),
        el('p', { cls: 'ws-big' }, el('b', { text: String(tot) }), ' ' + (tot === 1 ? 'משפחה נרשמה' : 'משפחות נרשמו') + ' למעקב'),
        reg.length ? el('ul', { cls: 'ws-names', style: 'margin-top:12px' }, fragOf(reg.map(chip))) : '',
        el('p', { cls: 'ws-empty' }, 'מהשבת הקרובה יופיע כאן מי שר את ניגון השבוע. ', me ? '' : el('a', { href: '#tracking', text: 'להרשמה למעקב' })));
      b.hidden = false; return;
    }
    var isCur = w.n === cur().n;
    b.replaceChildren(
      el('p', { cls: 'ws-when', text: (isCur ? 'השבת' : 'בשבת שעברה') + ' · פרשת ' + w.parsha + ' · ניגון ' + dn(w.n) + ': "' + w.title + '"' }),
      el('p', { cls: 'ws-big' }, el('b', { text: String(c) }), ' ' + (c === 1 ? 'משפחה שרה' : 'משפחות שרו') + ' מתוך ' + tot + ' שנרשמו'),
      el('div', { cls: 'ws-bar', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, el('i', { style: 'width:' + pct + '%' })),
      c ? el('ul', { cls: 'ws-names' }, fragOf(names.map(anonLbl).map(chip)))
        : el('p', { cls: 'ws-empty' }, 'עוד אף משפחה לא סימנה. ', el('a', { href: '#tracking', text: 'שרתם? סמנו כאן' })));
    b.hidden = false;
  }

  /* ---------- זיכרונות ---------- */
  var STORIES = [];
  function drawStories() {
    var box = $('storiesBox'); if (!box || !weeks.length) return;
    var byN = {}; STORIES.forEach(function (s) { (byN[s.n] = byN[s.n] || []).push(s); });
    var order = weeks.slice().reverse().filter(function (w) { return byN[w.n]; });
    var groups = order.map(function (w) {
      return el('div', { cls: 'st-group' },
        el('h3', { cls: 'serif' }, 'ניגון ' + dn(w.n) + ': "' + w.title + '"', w.n === cur().n ? el('span', { cls: 'now', text: 'ניגון השבוע' }) : ''),
        fragOf(byN[w.n].map(function (s) {
          var it = el('div', { cls: 'st-item' + (s.ok ? '' : ' st-pend') }, s.text, el('span', { cls: 'st-by', text: '— ' + s.name + (s.ok ? '' : ' · ממתין לאישור') }));
          if (admin) it.append(el('div', { cls: 'st-adm' },
            s.ok ? el('button', { cls: 'btn btn-ghost btn-sm', on: function () { modStory({ id: s.id, ok: false }); } }, 'הסתרה') : el('button', { cls: 'btn btn-gold btn-sm', on: function () { modStory({ id: s.id, ok: true }); } }, '✓ אישור'),
            el('button', { cls: 'btn btn-ghost btn-sm', on: function () { var t = prompt('תיקון הנוסח:', s.text); if (t != null && t.trim()) modStory({ id: s.id, text: t.trim() }); } }, '✏️ עריכה'),
            el('button', { cls: 'btn btn-ghost btn-sm', on: function () { if (confirm('למחוק?')) modStory({ id: s.id, del: true }); } }, 'מחיקה')));
          return it;
        })));
    });
    var ta = el('textarea', { maxlength: '3000', placeholder: 'כתבו כאן…', 'aria-label': 'ההארה שלכם' });
    var nm = el('input', { cls: 'archive-search', maxlength: '40', placeholder: 'השם שיופיע, למשל: יוחנן אייזנשטיין', 'aria-label': 'השם שיופיע' }); nm.value = (me && me.name) || '';
    var out = el('p', { cls: 'note-small', style: 'min-height:1.3em;margin:0' });
    var f = el('form', { cls: 'st-form' }, el('div', { cls: 'note-small', text: 'על ניגון ' + dn(cur().n) + ': "' + cur().title + '"' }), ta, nm, el('button', { cls: 'btn btn-gold', type: 'submit' }, 'שליחה'), out);
    f.addEventListener('submit', function (e) { e.preventDefault(); var t = ta.value.trim(); if (t.length < 5) { out.textContent = 'כתבו קצת יותר.'; return; }
      out.textContent = 'שולח…'; api('addStory', { n: cur().n, text: t, name: nm.value.trim() }).then(function (j) {
        if (!j.ok) { out.textContent = 'השליחה נכשלה, נסו שוב.'; return; } STORIES = j.stories || STORIES; drawStories();
        var o2 = $('storiesBox').querySelector('.st-form .note-small:last-child'); if (o2) o2.textContent = admin ? 'נוסף ✓' : 'תודה! זה יופיע כאן אחרי אישור ✓'; }).catch(function () { out.textContent = 'אין חיבור. נסו שוב.'; }); });
    box.replaceChildren(f, groups.length ? el('div', { style: 'margin-top:26px' }, fragOf(groups)) : el('p', { cls: 'note-small', style: 'margin:18px 0 0', text: 'עוד אין הארות. היו הראשונים!' }));
  }
  function modStory(d) { api('modStory', d).then(function (j) { if (j.ok) { STORIES = j.stories || []; drawStories(); } }); }

  /* ---------- admin ---------- */
  var members = [];
  document.querySelectorAll('.admin-tab-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.admin-tab-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      ['family', 'approved', 'add-week', 'emails', 'online'].forEach(function (t) { $('tab-' + t).style.display = b.getAttribute('data-tab') === t ? '' : 'none'; });
      if (b.getAttribute('data-tab') === 'emails') loadEmailTexts();
      if (b.getAttribute('data-tab') === 'online') loadOnline();
    });
  });
  var newsWired = false;
  function wireNews() {
    if (newsWired || !$('newsSend')) return; newsWired = true;
    var go = function (test) {
      var sj = $('newsSubj').value.trim(), bd = $('newsBody').value.trim(), m = $('newsMsg');
      if (!sj || !bd) { m.textContent = 'צריך למלא נושא ותוכן.'; return; }
      var n = (members || []).filter(function (r) { return r && r.weekly; }).length;
      if (!test) { if (!n) { m.textContent = 'עדיין אף אחד לא ביקש מייל על תוכן חדש.'; return; } if (!confirm('לשלוח את ההודעה "' + sj + '" ל־' + n + ' נרשמים?')) return; }
      m.textContent = 'שולח…'; $('newsSend').disabled = $('newsTest').disabled = true;
      api('newsSend', { subject: sj, body: bd, test: !!test }).then(function (j) {
        $('newsSend').disabled = $('newsTest').disabled = false;
        if (!j.ok) { m.textContent = 'השליחה נכשלה' + (j.error ? ' (' + j.error + ')' : '') + '.'; return; }
        m.textContent = test ? '✓ נשלח מייל ניסיון אליך. בדוק איך הוא נראה.' : '✓ נשלח ל־' + j.sent + ' נרשמים' + (j.failed ? ' (' + j.failed + ' נכשלו)' : '') + '.';
        if (!test) { $('newsSubj').value = ''; $('newsBody').value = ''; }
      }).catch(function () { $('newsSend').disabled = $('newsTest').disabled = false; m.textContent = 'אין חיבור. נסו שוב.'; });
    };
    $('newsTest').addEventListener('click', function () { go(true); });
    $('newsSend').addEventListener('click', function () { go(false); });
  }
  function loadBoard() { api('board').then(function (j) { if (j.ok) { members = j.members; drawBoard(); } }).catch(function () {}); }
  function drawBoard() {
    var W = cur().n;
    var rows = (members || []).filter(function (m) { return m && m.name; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'he'); });
    var isS = function (v) { return v === true || v === 1 || v === 2; }; var yes = rows.filter(function (r) { return isS((r.sang || {})[W]); }).length;
    var nws = rows.filter(function (r) { return r.weekly; }).length;
    if ($('raffleAdm')) { var el2 = rows.filter(function (r) { return raffleCnt(r.sang) >= RAFFLE.need; });
      $('raffleElig').textContent = el2.length ? el2.map(function (r) { return r.name; }).join(' · ') : 'עדיין אין זכאים';
      $('raffleCount').textContent = el2.length; $('raffleDraw').onclick = function () {
        if (!el2.length) { $('raffleWin').textContent = 'אין עדיין משתתפים בהגרלה.'; return; }
        var t = 0, n = 26 + Math.floor(Math.random() * el2.length), w = $('raffleWin'); w.classList.add('spin');
        (function step() { w.textContent = '🎲 ' + el2[t % el2.length].name; t++; if (t < n) setTimeout(step, 60 + t * 6); else { var win = el2[Math.floor(Math.random() * el2.length)]; w.textContent = '🏆 הזוכה: ' + win.name + '!'; w.classList.remove('spin'); } })(); }; } if ($('newsCount')) $('newsCount').textContent = nws; wireNews();
    $('boardTitle').textContent = 'לוח המשפחה · ' + rows.length + ' נרשמים · ' + yes + ' שרו השבוע · 📬 ' + nws + ' רוצים מייל על תוכן חדש';
    $('boardWeekHead').textContent = 'ניגון ' + dn(W) + ': ' + cur().title;
    var tb = $('familyBoardTableBody');
    if (!rows.length) { tb.replaceChildren(el('tr', {}, el('td', { colspan: '3', text: 'עדיין אין נרשמים' }))); return; }
    tb.replaceChildren(fragOf(rows.map(function (r) {
      var v = (r.sang || {})[W];
      return el('tr', {}, el('td', { text: String(r.name) + (r.weekly ? ' 📬' : '') }), el('td', { text: (v === true || v === 2) ? '✓ אזוי ווי ס\'דארף צו זיין' : v === 1 ? '✓ צו יוצא זיין' : v === false ? 'עדיין לא' : '—' }),
        el('td', { text: String(NW().filter(function (w) { return isS((r.sang || {})[w.n]); }).length) }));
    })));
  }
  function loadApproved() {
    api('approvedList').then(function (j) {
      if (!j.ok) return;
      var sel = $('newApprovedHist'); if (sel && j.historyNames) { sel.replaceChildren(el('option', { value: '', text: 'שורה בטבלת ההיסטוריה (לא חובה)' })); j.historyNames.forEach(function (n) { sel.append(el('option', { value: n, text: n })); }); }
      loadPending();
      $('approvedTableBody').replaceChildren(fragOf(j.list.map(function (a) {
        return el('tr', {}, el('td', { dir: 'ltr', text: a.email }), el('td', { text: a.name || '' }), el('td', { text: (a.role === 'admin' ? 'מנהל' : 'בן משפחה') + (a.histName ? ' · היסטוריה: ' + a.histName : '') }),
          el('td', {}, a.email === email ? null : el('button', { cls: 'btn btn-ghost btn-sm', on: function () { if (!confirmRemove(a.email)) return; api('removeApproved', { email: a.email }).then(loadApproved); } }, 'הסרה')));
      })));
    }).catch(function () {});
  }
  function loadPending() {
    api('pendingList').then(function (j) {
      if (!j.ok) return;
      var n = j.list.length; $('pendingCount').textContent = n ? ' (' + n + ')' : '';
      $('pendingWrap').style.display = n ? '' : 'none';
      $('pendingTableBody').replaceChildren(fragOf(j.list.map(function (p) {
        var sel = el('select', { cls: 'admin-input', 'aria-label': 'שורה בהיסטוריה' }, el('option', { value: '', text: 'היסטוריה: ללא' }));
        Array.prototype.forEach.call($('newApprovedHist').options, function (o) { if (o.value) sel.append(el('option', { value: o.value, text: o.value })); });
        return el('tr', {}, el('td', { dir: 'ltr', text: p.email }), el('td', { text: p.name + (p.note ? ' · ' + p.note : '') }), el('td', {}, sel),
          el('td', {}, el('button', { cls: 'btn btn-gold btn-sm', on: function () { api('addApproved', { email: p.email, name: p.name, role: 'member', histName: sel.value }).then(function () { loadApproved(); }); } }, 'אישור'), ' ',
            el('button', { cls: 'btn btn-ghost btn-sm', on: function () { if (window.confirm && !window.confirm('לדחות את הבקשה של ' + p.email + '?')) return; api('rejectPending', { email: p.email }).then(loadPending); } }, 'דחייה')));
      })));
    }).catch(function () {});
  }
  function confirmRemove(addr) { return window.confirm ? window.confirm('להסיר את ' + addr + ' מרשימת המורשים?') : true; }
  $('addApprovedForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var em = $('newApprovedEmail').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('approvedMsg').textContent = 'כתובת לא תקינה'; return; }
    $('approvedMsg').textContent = 'שומר…';
    api('addApproved', { email: em, name: $('newApprovedName').value.trim(), role: $('newApprovedAdmin').checked ? 'admin' : 'member', histName: $('newApprovedHist').value })
      .then(function (j) { $('approvedMsg').textContent = j.ok ? 'נוסף ✓' : 'השמירה נכשלה'; if (j.ok) { e.target.reset(); loadApproved(); } }).catch(function () { $('approvedMsg').textContent = 'אין חיבור'; });
  });
  function prefillWeek() {
    var p = cur(), nx = p.i < p.of;
    $('wN').value = p.n + 1; $('wTape').value = nx ? p.tape : ''; $('wI').value = nx ? p.i + 1 : 1; $('wOf').value = nx ? p.of : ''; $('wPart').value = nx ? (p.part || '') : '';
  }
  $('addWeekForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { return $(id).value.trim(); };
    $('weekMsg').textContent = 'שומר…';
    api('addWeek', { week: { n: v('wN'), title: v('wTitle'), parsha: v('wParsha').replace(/^פרשת\s+/, ''), date: v('wDate'), tape: v('wTape'), i: v('wI'), of: v('wOf'), part: v('wPart'), page: v('wPage'), audio: v('wAudio'), lyrics: v('wLyrics'), g: hebDate(v('wDate')) || '' } })
      .then(function (j) { if (j.ok) { $('weekMsg').textContent = 'פורסם ✓'; setWeeks(j.weeks); e.target.reset(); prefillWeek(); } else $('weekMsg').textContent = 'השמירה נכשלה'; })
      .catch(function () { $('weekMsg').textContent = 'אין חיבור'; });
  });

  /* ---------- מצב עריכה (מנהלים) ---------- */
  var editing = false, ORIG = {};
  document.querySelectorAll('[data-edit]').forEach(function (e) { ORIG[e.getAttribute('data-edit')] = e.innerHTML; });
  function drawBehind() {
    var w = cur(), b = $('behindText'); if (!w || !b) return; var k = 'behind' + w.n; b.setAttribute('data-edit', k);
    if (document.activeElement !== b) b.innerHTML = EDITS['tx:' + k] || '';
    $('behindBox').hidden = !(EDITS['tx:' + k] || (admin && editing));
    if (editing) b.setAttribute('contenteditable', 'true');
  }
  function applyEdits() {
    document.querySelectorAll('[data-edit]').forEach(function (e) { var k = 'tx:' + e.getAttribute('data-edit'); if (EDITS[k] != null && document.activeElement !== e) e.innerHTML = EDITS[k]; });
    drawBehind();
  }
  function cleanHtml(h) { var d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('*').forEach(function (x) { if (['B', 'BR', 'STRONG', 'I', 'EM'].indexOf(x.tagName) < 0) x.replaceWith(document.createTextNode(x.textContent)); else Array.from(x.attributes).forEach(function (a) { x.removeAttribute(a.name); }); }); return d.innerHTML.trim(); }
  window.nigunApp = { api: function (a, d) { return api(a, d); }, call: function (a, d) { return call(a, d); }, me: function () { return me; }, setMe: function (m) { me = m; drawTrack(); }, edits: function () { return EDITS; }, setEdits: function (e) { EDITS = e || EDITS; }, saveEdit: function (k, v) { return saveEdit(k, v); }, admin: function () { return admin; }, approved: function () { return approved || admin; }, pickMark: function (w, v, set) { pickMark(w, v, set); }, coverImg: function (t, c) { return coverImg(t, c); } };
  function saveEdit(k, v) { return api('saveEdit', { key: k, value: v }).then(function (j) { if (j && j.ok) { EDITS = j.edits || EDITS; return true; } return false; }).catch(function () { return false; }); }
  function setEditing(on) {
    editing = !!on; document.body.classList.toggle('editing', editing);
    document.querySelectorAll('[data-edit]').forEach(function (e) { if (editing) e.setAttribute('contenteditable', 'true'); else e.removeAttribute('contenteditable'); });
    var t = $('editToggle'); if (t) t.textContent = editing ? '✓ סיום עריכה' : '✏️ מצב עריכה'; drawBehind();
  }
  document.querySelectorAll('[data-edit]').forEach(function (e) {
    e.addEventListener('blur', function () {
      if (!editing) return; var k = 'tx:' + e.getAttribute('data-edit'), v = cleanHtml(e.innerHTML);
      var cur = EDITS[k] != null ? EDITS[k] : cleanHtml(ORIG[e.getAttribute('data-edit')] || ''); if (v === cur) return;
      $('editBar').textContent = 'שומר…'; saveEdit(k, v).then(function (ok) { $('editBar').textContent = ok ? 'נשמר ✓ · מצב עריכה: לחצו על טקסט מסומן כדי לתקן. מילים מתקנים בחלון המילים.' : 'השמירה נכשלה, נסו שוב'; });
    });
  });
  $('editToggle').addEventListener('click', function () { if (admin) setEditing(!editing); });

  /* ---------- נוסח המיילים (מנהלים) ---------- */
  /* ---------- מי מחובר ---------- */
  var pingT = null;
  function startPing() {
    if (pingT) return;
    api('ping', { start: true }).then(function (j) { if (admin && j && j.ok) onlineBadge(j.online); }).catch(function () {});
    pingT = setInterval(function () { if (!tok || document.visibilityState !== 'visible') return; api('ping', {}).then(function (j) { if (admin && j && j.ok) onlineBadge(j.online); }).catch(function () {}); }, 60000);
  }
  function onlineBadge(n) { var b = $('onlineCount'); if (b) b.textContent = n ? String(n) : ''; }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000; if (isNaN(s)) return '';
    if (s < 120) return 'עכשיו'; if (s < 3600) return 'לפני ' + Math.round(s / 60) + ' דק\''; if (s < 86400) return 'לפני ' + Math.round(s / 3600) + ' שעות';
    var d = Math.round(s / 86400); return d === 1 ? 'אתמול' : 'לפני ' + d + ' ימים';
  }
  function dt(iso, time) { var d = new Date(iso); if (isNaN(d)) return ''; try { return d.toLocaleString('he-IL', time ? { timeZone: 'Asia/Jerusalem', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' } : { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit' }); } catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); } }
  function loadOnline() {
    var box = $('onlineBox');
    api('visits').then(function (j) {
      if (!j.ok) { box.replaceChildren(el('p', { text: 'לא נטען. נסו שוב.' })); return; }
      var L = (j.list || []).sort(function (a, b) { return new Date(b.last) - new Date(a.last); });
      var now = L.filter(function (x) { return Date.now() - new Date(x.last).getTime() < 150000; });
      var week = L.filter(function (x) { return Date.now() - new Date(x.last).getTime() < 7 * 864e5; });
      onlineBadge(now.length);
      box.replaceChildren(
        el('p', { cls: 'on-now' }, el('span', { cls: 'on-dot' }), el('b', { text: String(now.length) }), ' ' + (now.length === 1 ? 'מחובר' : 'מחוברים') + ' עכשיו' + (now.length ? ': ' + now.map(function (x) { return x.name; }).join(', ') : '')),
        el('p', { cls: 'note-small', style: 'color:#e6d3d9;margin:0', text: week.length + ' נכנסו בשבוע האחרון · ' + L.length + ' נכנסו אי פעם' }),
        el('button', { cls: 'btn btn-outline btn-sm', style: 'margin-top:10px;color:#fff;border-color:rgba(255,255,255,.4)', on: loadOnline }, '↻ רענון'),
        el('table', { cls: 'on-table' },
          el('thead', {}, el('tr', {}, el('th', { text: 'שם' }), el('th', { text: 'כניסה אחרונה' }), el('th', { text: 'מספר כניסות' }), el('th', { text: 'כניסה ראשונה' }))),
          el('tbody', {}, fragOf(L.map(function (x) { var on = Date.now() - new Date(x.last).getTime() < 150000;
            return el('tr', {}, el('td', {}, on ? el('span', { cls: 'on-dot' }) : '', x.name), el('td', { text: ago(x.last) }), el('td', { text: String(x.count || 0) }), el('td', { text: dt(x.first) })); })))),
        el('h4', { style: 'color:var(--gold);margin:22px 0 4px', text: 'יומן כניסות (אחרונות קודם)' }),
        (j.recent && j.recent.length) ? el('table', { cls: 'on-table' },
          el('thead', {}, el('tr', {}, el('th', { text: 'מתי' }), el('th', { text: 'מי' }))),
          el('tbody', {}, fragOf(j.recent.map(function (r) { return el('tr', {}, el('td', { text: dt(r.t, true) }), el('td', { text: r.name })); })))) : el('p', { cls: 'note-small', style: 'color:#e6d3d9', text: 'עוד אין כניסות ביומן.' }));
    }).catch(function () { box.replaceChildren(el('p', { text: 'אין חיבור.' })); });
  }
  function loadEmailTexts() {
    var box = $('emailTextsList'); box.replaceChildren(el('p', { text: 'טוען…' }));
    api('emailTexts').then(function (j) {
      if (!j.ok) { box.replaceChildren(el('p', { text: 'אין הרשאה' })); return; }
      box.replaceChildren.apply(box, j.list.map(function (x) {
        var k = 'em:' + x[0], cur = (j.edits || {})[k];
        var ta = el('textarea', { rows: String(Math.max(2, Math.min(8, String(cur || x[2]).split('\n').length + 1))) }); ta.value = cur != null && cur !== '' ? cur : x[2];
        var st = el('span', { cls: 'note-small', style: 'color:#e2b33c;margin-inline-start:8px' });
        return el('div', { cls: 'em-row' }, el('label', { text: x[1] }), ta,
          el('div', { style: 'margin-top:6px' }, el('button', { cls: 'btn btn-gold btn-sm', type: 'button', on: function () { st.textContent = 'שומר…'; var v = ta.value.trim() === String(x[2]).trim() ? '' : ta.value; saveEdit(k, v).then(function (ok) { st.textContent = ok ? 'נשמר ✓' : 'השמירה נכשלה'; }); } }, 'שמירה'),
            el('button', { cls: 'btn btn-ghost btn-sm', type: 'button', style: 'margin-inline-start:6px', on: function () { ta.value = x[2]; st.textContent = 'הוחזר למקור. לחצו שמירה.'; } }, 'החזרה למקור'), st));
      }));
    }).catch(function () { box.replaceChildren(el('p', { text: 'אין חיבור' })); });
  }
  $('testMailBtn').addEventListener('click', function () { $('testMailMsg').textContent = 'שולח…'; api('testMail').then(function (j) { $('testMailMsg').textContent = j.ok ? 'נשלח ✓ בדקו את תיבת המייל שלכם' : 'השליחה נכשלה'; }).catch(function () { $('testMailMsg').textContent = 'אין חיבור'; }); });

  /* ---------- שומר ההקלטות ---------- */
  function swTok(t) { if (!('serviceWorker' in navigator)) return; navigator.serviceWorker.ready.then(function (r) { (navigator.serviceWorker.controller || r.active).postMessage({ tok: t, api: CFG.API_URL }); setTimeout(function () { var w = cur(); if (w && w.audio && !window.__nigunPre) { window.__nigunPre = 1; fetch(w.audio).then(function (x) { return x.blob(); }).catch(function () { window.__nigunPre = 0; }); } }, 800); }).catch(function () {}); }
  if ('serviceWorker' in navigator && READY) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (tok && localStorage.getItem('nigun_ok') === '1') swTok(tok); });
    try { var t0 = localStorage.getItem('nigun_sess'); if (t0 && localStorage.getItem('nigun_ok') === '1') swTok(t0); } catch (e) {}
  }
  /* מצב טעינה בנגן */
  ['loadstart', 'waiting'].forEach(function (ev) { audio.addEventListener(ev, function () { if (!audio.paused || ev === 'waiting') $('playBtn').classList.add('loading'); }); });
  ['playing', 'pause', 'canplay', 'error'].forEach(function (ev) { audio.addEventListener(ev, function () { $('playBtn').classList.remove('loading'); ldTxt(); }); });
  function ldTxt() { var s = $('trackSub'), on = $('playBtn').classList.contains('loading'); if (on && !s.dataset.o) { s.dataset.o = s.textContent; s.textContent = '⏳ טוען את ההקלטה… רגע אחד'; } else if (!on && s.dataset.o) { s.textContent = s.dataset.o; delete s.dataset.o; } }
  ['loadstart', 'waiting'].forEach(function (ev) { audio.addEventListener(ev, function () { setTimeout(ldTxt, 0); }); });
  audio.addEventListener('error', function () { if (audio.__retry) return; audio.__retry = true; setTimeout(function () { var s0 = audio.getAttribute('src'); if (s0) { audio.load(); audio.play().catch(function () {}); } setTimeout(function () { audio.__retry = false; }, 4000); }, 1500); });
  /* ---------- start ---------- */
  function drawAll() { drawHero(); drawArchive(); drawTrack(); if (admin) drawBoard(); }
  drawAll();
  if (READY) {
    try { var cw = JSON.parse(localStorage.getItem('nigun_weeks') || 'null'); if (cw && cw.weeks && cw.weeks.length) { setWeeks(cw.weeks); if (cw.texts) { Object.keys(cw.texts).forEach(function (k) { if (EDITS[k] == null) EDITS[k] = cw.texts[k]; }); applyEdits(); } } } catch (e) {}
    fetch(CFG.API_URL + '?action=weeks').then(function (r) { return r.json(); }).then(function (j) { if (j.ok && j.weeks && j.weeks.length) { setWeeks(j.weeks); try { localStorage.setItem('nigun_weeks', JSON.stringify({ weeks: j.weeks, texts: j.texts || {} })); } catch (e) {} } if (j.texts) { Object.keys(j.texts).forEach(function (k) { if (EDITS[k] == null) EDITS[k] = j.texts[k]; }); applyEdits(); } }).catch(function () {});
    try { var qs = /[?&]s=([^&#]+)/.exec(location.search); if (qs) { var st0 = decodeURIComponent(qs[1]); if (/^s:[\w-]+\.[\w-]+=*$/.test(st0)) { localStorage.setItem('nigun_sess', st0); localStorage.setItem('nigun_ok', '1'); } history.replaceState(null, '', location.pathname + location.hash); } } catch (e) {}
    try { tok = localStorage.getItem('nigun_sess') || sessionStorage.getItem('nigun_tok'); if (tok && localStorage.getItem('nigun_ok') === '1') lock(false); } catch (e) {}
    try { if (!(tok && localStorage.getItem('nigun_ok') === '1') && localStorage.getItem('nigun_known') === '1') { document.body.classList.add('connecting'); setTimeout(function () { document.body.classList.remove('connecting'); }, tok ? 8000 : 5000); } } catch (e) {}
    if (tok) load(); else drawTrack();
  }
})();
