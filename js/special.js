/* עניינא דיומא – ניגונים לזמנים מיוחדים, עם כל אפשרויות השמיעה ומעקב נפרד (לא נכנס לציון ולממוצע) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var sec = $('special'); if (!sec) return;
  var A = function () { return window.nigunApp; }, T = function () { return window.nigunTools; };
  var a = new Audio(); a.preload = 'none'; (window.__nigunAudios = window.__nigunAudios || []).push(a);
  var cur = null;
  function el(t, o) { var e = document.createElement(t); o = o || {}; Object.keys(o).forEach(function (k) { if (k === 'text') e.textContent = o[k]; else if (k === 'cls') e.className = o[k]; else if (k === 'on') e.addEventListener('click', o[k]); else e.setAttribute(k, o[k]); }); for (var i = 2; i < arguments.length; i++) if (arguments[i] != null && arguments[i] !== '') e.append(arguments[i]); return e; }
  function fmt(s) { if (!isFinite(s)) return ''; s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function list() {
    var ap = A(); if (!ap || !ap.approved()) return [];
    var L = []; try { L = JSON.parse((ap.edits() || {})['sp:list'] || '[]') || []; } catch (e) {}
    return L.map(function (x) { return { sp: true, n: x.n, occ: x.occ, title: x.title, tape: x.tape, tapeName: x.tape, i: x.i, of: x.of, date: x.date || '', why: x.why || '', cur: !!x.cur, by: x.by || '', id: x.id, video: x.video || '', audio: 'audio/x/' + x.id + '.mp3', player: a }; });
  }
  var ED = false, EDS = null, pick = null;
  function save(L) { return A().api('spSave', { list: L.map(function (w) { return { n: w.n, occ: w.occ, title: w.title, tape: w.tape, i: w.i, of: w.of, date: w.date, why: w.why, cur: w.cur, by: w.by, id: w.id, video: w.video || '' }; }) }).then(function (j) { if (j && j.ok) { A().setEdits(j.edits); return true; } alert('השמירה לא הצליחה' + (j && j.error ? ' (' + j.error + ')' : '') + '. נסו שוב.'); return false; }).catch(function () { alert('השמירה לא הצליחה, נסו שוב'); return false; }); }
  function add(r) {
    var L = list(); if (L.some(function (w) { return w.id === r.id; })) { alert('הניגון "' + r.title + '" כבר נמצא בעניינא דיומא'); show(r.id); return Promise.resolve(false); }
    var occ = prompt('🕯️ הוספת "' + r.title + '" לעניינא דיומא\n\nלאיזה זמן? (למשל: חנוכה, ט"ו בשבט, פורים)'); if (!occ || !occ.trim()) return Promise.resolve(false);
    var why = prompt('למה הניגון מתאים? (יופיע לכולם, לא חובה)') || '';
    var isCur = confirm('לסמן אותו כ"מתאים לשבוע הזה"? (יופיע ראשון)');
    if (isCur) L.forEach(function (w) { w.cur = false; });
    var n = L.reduce(function (mx, w) { return Math.max(mx, w.n); }, 1000) + 1;
    L.push({ n: n, occ: occ.trim().slice(0, 40), title: r.title, tape: r.tape, i: r.i, of: r.of, date: '', why: why.trim().slice(0, 300), cur: isCur, by: myName(), id: r.id });
    return save(L).then(function (ok) { if (ok) { draw(); show(r.id); } return ok; });
  }
  function show(id) { setTimeout(function () { var c = sec.querySelector('.sp-card[data-id="' + id + '"]') || sec; c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('sp-flash'); setTimeout(function () { c.classList.remove('sp-flash'); }, 2500); }, 150); }
  function myName() { var m = A().me(); return (m && m.name) || ''; }
  function doAdd() {
    var occ = $('spOcc').value.trim(), why = $('spWhy').value.trim(), date = $('spDate').value.trim(), isCur = $('spCur').checked, m = $('spEdMsg');
    if (!pick) { m.textContent = 'קודם בחרו ניגון מהחיפוש'; return; } if (!occ) { m.textContent = 'כתבו לאיזה זמן (למשל: חנוכה)'; return; }
    var L = list(); if (L.some(function (w) { return w.id === pick.id; })) { m.textContent = 'הניגון הזה כבר נמצא כאן'; return; }
    if (isCur) L.forEach(function (w) { w.cur = false; });
    var n = L.reduce(function (mx, w) { return Math.max(mx, w.n); }, 1000) + 1;
    L.push({ n: n, occ: occ.slice(0, 40), title: pick.title, tape: pick.tape, i: pick.i, of: pick.of, date: date.slice(0, 40), why: why.slice(0, 300), cur: isCur, by: myName(), id: pick.id });
    var id = pick.id; m.textContent = 'שומר…'; save(L).then(function (ok) { if (ok) { pick = null; draw(); var mm = $('spEdMsg'); if (mm) mm.textContent = '✓ נוסף! הוא מופיע למטה'; show(id); } else m.textContent = ''; });
  }
  function setCur(w) { var L = list(); L.forEach(function (x) { x.cur = x.id === w.id ? !w.cur : false; }); save(L).then(function () { draw(); }); }
  function editWhy(w) { var t = prompt('הסיבה / ההסבר שיופיע לכולם:', w.why || ''); if (t === null) return; var L = list(); L.forEach(function (x) { if (x.id === w.id) x.why = t.trim().slice(0, 300); }); save(L).then(function () { draw(); }); }
  var sT = null, sQ = '';
  function search(q) { q = q.trim(); sQ = q; var R = $('spRes'); if (q.length < 2) { R.replaceChildren(); return; } R.replaceChildren(el('p', { cls: 'note-small', text: 'מחפש…' }));
    A().api('spSearch', { q: q }).then(function (j) { if (sQ !== q) return; R.replaceChildren(); var l = (j && j.list) || []; if (!l.length) { R.append(el('p', { cls: 'note-small', text: 'לא נמצאו ניגונים בשם הזה' })); return; }
      l.forEach(function (r) { R.append(el('button', { cls: 'sp-res' + (pick && pick.id === r.id ? ' on' : ''), type: 'button', on: function () { pick = r; drawEd(); } }, el('b', { text: r.title }), el('small', { text: 'קלטת ' + r.tape + ' · ניגון ' + r.i })) ); }); }).catch(function () { R.replaceChildren(el('p', { cls: 'note-small', text: 'החיפוש לא הצליח, נסו שוב' })); }); }
  function drawEd() {
    var box = $('spEd'); if (!box) return; box.replaceChildren(); if (!ED) return;
    var keepQ = $('spQ') ? $('spQ').value : '';
    var q = el('input', { id: 'spQ', type: 'search', placeholder: 'הקלידו שם של ניגון…', autocomplete: 'off' }); q.value = keepQ;
    q.addEventListener('input', function () { clearTimeout(sT); sT = setTimeout(function () { search(q.value); }, 350); });
    box.append(el('div', { cls: 'sp-ed', id: 'spEdBox' },
      el('div', { cls: 'sp-badge', text: '✏️ אתם מנהלי עניינא דיומא' + (A().admin() ? ' (מנהל האתר)' : '') }),
      el('h4', { text: 'הוספת ניגון לעניינא דיומא' }),
      el('label', { cls: 'sp-l', text: '1. חיפוש ניגון בכל ההקלטות' }), q, el('div', { id: 'spRes', cls: 'sp-resl' }),
      pick ? el('p', { cls: 'sp-pick' }, '🎵 נבחר: ', el('b', { text: pick.title }), ' · קלטת ' + pick.tape) : '',
      el('label', { cls: 'sp-l', text: '2. לאיזה זמן?' }), el('input', { id: 'spOcc', placeholder: 'למשל: חנוכה, ט"ו בשבט, פורים' }),
      el('label', { cls: 'sp-l', text: '3. למה הניגון מתאים (יופיע לכולם)' }), el('textarea', { id: 'spWhy', rows: '2', placeholder: 'כמה מילים על הקשר של הניגון לזמן…' }),
      el('label', { cls: 'sp-l', text: 'תאריך (לא חובה)' }), el('input', { id: 'spDate', placeholder: 'למשל: כ"ה כסלו' }),
      el('label', { cls: 'pref-toggle sp-curl' }, el('input', { id: 'spCur', type: 'checkbox' }), ' ⭐ זה הניגון שמתאים לשבוע הזה'),
      el('div', { cls: 'sp-row' }, el('button', { cls: 'btn btn-gold btn-sm', type: 'button', on: doAdd }, '➕ להוסיף'), el('span', { id: 'spEdMsg', cls: 'note-small' }))));
    $('spCur').checked = true;
    if (keepQ.length >= 2) search(keepQ);
    if (A().admin() && EDS) {
      var ta = el('textarea', { id: 'spEds', rows: '3', placeholder: 'כתובת מייל בכל שורה' }); ta.value = EDS.join('\n');
      box.append(el('div', { cls: 'sp-ed sp-adm' }, el('h4', { text: '👥 מי יכול לערוך את עניינא דיומא' }), el('p', { cls: 'note-small', text: 'מיילים של Google, אחד בכל שורה. הם יראו כאן כיתוב שהם מנהלי עניינא דיומא, יוכלו לחפש ניגון ולהוסיף – אבל לא יראו את ארכיון כל ההקלטות.' }), ta,
        el('div', { cls: 'sp-row' }, el('button', { cls: 'btn btn-wine btn-sm', type: 'button', on: function () { var l = ta.value.split(/[\s,;]+/).filter(String); $('spEdsMsg').textContent = 'שומר…'; A().api('spEditors', { list: l }).then(function (j) { if (j && j.ok) { EDS = j.editors; ta.value = EDS.join('\n'); $('spEdsMsg').textContent = '✓ נשמר (' + EDS.length + ')'; } else $('spEdsMsg').textContent = 'לא נשמר'; }); } }, 'שמירה'), el('span', { id: 'spEdsMsg', cls: 'note-small' }))));
    }
  }
  /* מנהל: הוספת מילים לניגון של עניינא דיומא – אחרי זה יש מילים, שירה עם המילים והדפסה כמו בניגון השבוע */
  function addLy(w) {
    var ov = el('div', { cls: 'modal-overlay' }), ta = el('textarea', { rows: '14', style: 'width:100%;font-size:17px;line-height:1.6;padding:10px;border-radius:10px;border:1px solid #ccc', placeholder: 'כל בית בשורות נפרדות, ושורה ריקה בין בית לבית' }), st = el('p', { cls: 'note-small' });
    var close = function () { ov.remove(); };
    ov.append(el('div', { cls: 'modal-container', style: 'max-width:640px' }, el('div', { cls: 'modal-header' }, el('h3', { cls: 'serif', text: '✍️ מילים: ' + w.title }), el('button', { cls: 'modal-close-btn', on: close }, '✕')),
      el('div', { cls: 'modal-body' }, el('p', { text: 'הדביקו כאן את המילים. בית חדש = שורה ריקה. כותרת: שורה שמתחילה ב־## .' }), ta, st,
        el('div', { style: 'display:flex;gap:10px;margin-top:10px' }, el('button', { cls: 'btn btn-gold', on: function () { if (ta.value.trim().length < 5) { st.textContent = 'כתבו את המילים'; return; } st.textContent = 'שומר…'; A().saveEdit('ly:' + w.title, ta.value.trim()).then(function (ok) { if (ok) { close(); draw(); } else st.textContent = 'השמירה נכשלה'; }); } }, 'שמירה'), el('button', { cls: 'btn btn-outline', on: close }, 'ביטול')))));
    document.body.append(ov); setTimeout(function () { ta.focus(); }, 50);
  }
  /* סרטון לניגון (מהדרייב, דרך השרת – רק למחוברים, בלי הורדה) */
  function openVid(w) {
    var ov = el('div', { cls: 'modal-overlay' }), v = el('video', { controls: '', playsinline: '', preload: 'auto', poster: 'img/vid/' + w.video + '.jpg', controlslist: 'nodownload noremoteplayback', disablepictureinpicture: '', style: 'width:100%;max-height:70vh;border-radius:12px;background:#000' }), st = el('p', { cls: 'note-small', text: '⏳ הסרטון נטען… (בפעם הראשונה זה לוקח כמה שניות)' });
    var close = function () { v.pause(); v.removeAttribute('src'); v.load(); ov.remove(); };
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); }); v.addEventListener('canplay', function () { st.textContent = ''; }, { once: true }); v.addEventListener('error', function () { st.textContent = 'הסרטון לא נטען. נסו לרענן את הדף.'; });
    v.addEventListener('play', function () { try { a.pause(); } catch (e) {} });
    ov.append(el('div', { cls: 'modal-container', style: 'max-width:900px' }, el('div', { cls: 'modal-header' }, el('h3', { cls: 'serif', text: '🎬 ' + w.title }), el('button', { cls: 'modal-close-btn', on: close }, '✕')), el('div', { cls: 'modal-body' }, el('p', { cls: 'sp-vid-intro', text: vidTxt(w) }), v, st)));
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.append(ov); v.setAttribute('src', 'video/' + w.video + '.mp4'); v.play().catch(function () {});
  }
  function vidTxt(w) { var e = (A() && A().edits && A().edits()) || {}; return e['vt:' + w.title] || 'סרטון מאויר שמספר את הסיפור של הניגון, עם ההקלטה של זיידי והמילים על המסך.'; }
  function vidBtn(w) {
    var th = el('img', { cls: 'sp-vid-th', alt: 'לחצו להגדלה', title: 'לחצו להגדלה', src: 'img/vid/' + w.video + '.jpg' }); th.onerror = function () { th.remove(); }; th.addEventListener('click', function (e) { e.stopPropagation(); if (window.nigunLightbox) window.nigunLightbox(th.src, w.title); }); var tip = el('span', { cls: 'sp-vid-tip', role: 'tooltip' }, th, el('b', { text: '🎬 סרטון ויזואלי · ' + w.title }), el('span', { text: vidTxt(w) }), el('small', { text: 'לחצו על הכפתור לצפייה ▶ · על התמונה להגדלה 🔍' }));
    var b = el('button', { cls: 'btn btn-sm sp-vid-btn', type: 'button', on: function () { a.pause(); openVid(w); } }, el('i', { cls: 'spk s1' }), el('i', { cls: 'spk s2' }), el('i', { cls: 'spk s3' }), el('i', { cls: 'spk s4' }), el('span', { text: '✨ סרטון ויזואלי' }), el('em', { cls: 'sp-vid-new', text: 'חדש!' }));
    return el('span', { cls: 'sp-vid-wrap' }, b, tip);
  }
  function addVid(w) { var t = prompt('הדביקו קישור לסרטון בדרייב (קובץ mp4):', ''); if (!t) return; var m = /\/d\/([\w-]{10,})/.exec(t) || /id=([\w-]{10,})/.exec(t) || /^([\w-]{20,})$/.exec(t.trim()); if (!m) { alert('הקישור לא מזוהה'); return; } var L = list(); L.forEach(function (x) { if (x.id === w.id) x.video = m[1]; }); save(L).then(function () { draw(); }); }
  function init() { var ap = A(); ED = false; EDS = null; if (!ap || !ap.approved()) { draw(); return; } ap.api('spMe', {}).then(function (j) { ED = !!(j && j.ed); EDS = j && j.editors; draw(); }).catch(function () { draw(); }); }
  function remove(w) { if (!confirm('להוריד את "' + w.title + '" מעניינא דיומא? הסימונים של המשפחה נשארים שמורים.')) return; save(list().filter(function (x) { return x.id !== w.id; })).then(function () { draw(); }); }
  function mark(w) {
    var ap = A(), me = ap.me(); if (!me) { location.hash = '#tracking'; return; }
    var sang = me.sang || {};
    ap.pickMark(w, sang[w.n], function (n, v) { var nv = sang[n] === v ? null : v; ap.call('mark', { n: n, v: nv }).then(function (j) { if (j) { ap.setMe(j.me); draw(); } }); });
  }
  function play(w) {
    if (cur && cur.id === w.id) { if (a.paused) go(); else a.pause(); return; }
    cur = w; a.src = w.audio; $('spNowT').textContent = w.title + ' · ' + w.occ; $('spBar').hidden = false; $('spFill').style.width = '0%'; $('spTime').textContent = ''; go(); draw();
  }
  function go() { Array.prototype.slice.call(document.querySelectorAll('audio')).concat(window.__nigunAudios || []).forEach(function (x) { if (x !== a && !x.paused) x.pause(); }); $('spPlay').classList.add('loading'); a.play().catch(function () { $('spPlay').classList.remove('loading'); }); }
  function ui() { $('spPlay').textContent = a.paused ? '▶' : '❚❚'; document.querySelectorAll('.sp-play').forEach(function (b) { b.textContent = (cur && b.dataset.id === cur.id && !a.paused) ? '❚❚ השהיה' : '▶ לשמוע'; }); }
  a.addEventListener('playing', function () { $('spPlay').classList.remove('loading'); ui(); });
  a.addEventListener('pause', ui); a.addEventListener('ended', ui);
  a.addEventListener('timeupdate', function () { if (!a.duration) return; $('spFill').style.width = (a.currentTime / a.duration * 100) + '%'; $('spTime').textContent = fmt(a.currentTime) + ' / ' + fmt(a.duration); if (T()) T().sync(); });
  a.addEventListener('error', function () { $('spPlay').classList.remove('loading'); $('spNowT').textContent = 'לא הצלחנו לטעון את ההקלטה. נסו שוב בעוד רגע.'; });
  $('spPlay').addEventListener('click', function () { if (cur) { if (a.paused) go(); else a.pause(); } });
  if (window.nigunWatch) window.nigunWatch(a); if (window.nigunSliderKeys) window.nigunSliderKeys($('spProg'), function () { return a; }, 'מיקום בניגון של עניינא דיומא');
  $('spProg').addEventListener('click', function (e) { if (!a.duration) return; var r = e.currentTarget.getBoundingClientRect(); a.currentTime = ((r.right - e.clientX) / r.width) * a.duration; });
  function draw() {
    var ap = A(), L = list(), adm = ED;
    sec.hidden = !L.length && !adm; drawEd();
    var pr = $('spPromo'); if (pr) { var f = L.filter(function (w) { return w.cur; })[0] || L[L.length - 1]; pr.hidden = sec.hidden; pr.replaceChildren();
      if (f) { var mt = (ap && ap.me() && ap.me().sang) || {}, fv = mt[f.n], tt = T(), fl = tt && tt.hasLyrics(f);
        pr.append(el('div', { cls: 'spp-row' }, el('span', { cls: 'spp-ic', text: '🕯️' }), el('span', { cls: 'spp-t' }, el('small', { text: 'עניינא דיומא · ' + f.occ }), el('b', { text: f.title })), el('a', { cls: 'spp-more', href: '#special' }, L.length > 1 ? 'עוד ניגונים ⬇' : 'פרטים ⬇')),
          el('div', { cls: 'spp-acts' },
            el('button', { cls: 'btn btn-gold btn-sm sp-play', 'data-id': f.id, on: function () { play(f); } }, cur && cur.id === f.id && !a.paused ? '❚❚ השהיה' : '▶ לשמוע'),
            f.video ? vidBtn(f) : '',
            fl ? el('button', { cls: 'btn btn-wine btn-sm', on: function () { tt.reader(f); } }, '📖 מילים') : '',
            fl ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { a.pause(); tt.karaoke(f); } }, '🎤 לשיר עם המילים') : '',
            fl ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { var hb = document.getElementById('heroPrintBtn'); if (hb) hb.click(); else tt.print(f); } }, '🖨️ דף להדפסה') : '',
            el('button', { cls: 'btn btn-outline btn-sm', on: function () { mark(f); } }, fv === 2 || fv === true ? '🌳 שרנו' : fv === 1 ? '🌿 שרנו' : fv === false ? '⏳ עדיין לא' : '✓ לסמן ששרנו'))); }
      else if (adm) pr.append(el('span', { cls: 'spp-ic', text: '🕯️' }), el('span', { cls: 'spp-t' }, el('small', { text: 'עניינא דיומא' }), el('b', { text: 'עוד אין ניגון – לחצו כדי להוסיף' })), el('span', { cls: 'spp-go', text: '➕' })); } var nv = $('navSp'); if (nv) nv.hidden = sec.hidden;
    var me = ap && ap.me(), sang = (me && me.sang) || {}, g = $('spGrid'); g.replaceChildren();
    if (!L.length) { g.append(el('p', { cls: 'note-small', text: 'עוד אין ניגונים כאן. הוסיפו ניגון בטופס למעלה (רק מנהלי עניינא דיומא רואים את ההודעה הזאת).' })); return; }
    var y = L.filter(function (w) { var v = sang[w.n]; return v === true || v === 1 || v === 2; }).length;
    $('spCount').textContent = me ? 'שרתם ' + y + ' מתוך ' + L.length + ' · מעקב נפרד, לא נכנס לציון ולממוצע' : '';
    L.slice().reverse().sort(function (x, y) { return (y.cur ? 1 : 0) - (x.cur ? 1 : 0); }).forEach(function (w) {
      var t = T(), ly = t && t.hasLyrics(w), pf = t && t.hasPerf(w), v = sang[w.n], s = v === 2 || v === true ? '🌳 שרנו' : v === 1 ? '🌿 שרנו' : v === false ? '⏳ עדיין לא' : '✓ לסמן ששרנו';
      var cv = ap.coverImg(w.tape, 'cover-arch');
      g.append(el('div', { 'data-id': w.id, cls: 'song-card sp-card' + (cur && cur.id === w.id ? ' sp-on' : '') + (w.cur ? ' sp-cur' : '') },
        w.cur ? el('span', { cls: 'sp-now-b', text: '⭐ מתאים לשבוע הזה' }) : '',
        el('span', { cls: 'num sp-occ', text: '🕯️ ' + w.occ }),
        el('div', { cls: 'sp-top' }, cv || '', el('div', {}, el('h3', { text: w.title }), el('div', { cls: 'meta' }, el('span', { text: 'קלטת ' + w.tape + ' · ניגון ' + w.i + ' מתוך ' + w.of }), w.date ? el('span', { text: w.date }) : ''))),
        w.why ? el('p', { cls: 'sp-why', text: w.why }) : '',
        el('div', { cls: 'song-card-actions' },
          el('button', { cls: 'btn btn-gold btn-sm sp-play', 'data-id': w.id, on: function () { play(w); } }, cur && cur.id === w.id && !a.paused ? '❚❚ השהיה' : '▶ לשמוע'),
          w.video ? vidBtn(w) : '',
          ly ? el('button', { cls: 'btn btn-wine btn-sm', on: function () { t.reader(w); } }, '📖 מילים') : '',
          ly ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { a.pause(); t.karaoke(w); } }, '🎤 לשיר עם המילים') : '',
          pf ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { t.perf(w); } }, '🎻 ביצוע יפה') : '',
          ly ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { t.print(w); } }, '🖨️ דף להדפסה') : '',
          ED && !w.video ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { addVid(w); } }, '🎬 הוספת סרטון') : '',
          !ly && ap.admin && ap.admin() && !(t && t.noLyrics && t.noLyrics(w)) ? el('button', { cls: 'btn btn-outline btn-sm', on: function () { addLy(w); } }, '✍️ הוספת מילים') : ''),
        el('div', { cls: 'sp-mark' }, el('button', { cls: 'btn btn-sm ' + (v === undefined || v === null ? 'btn-outline' : 'btn-outline sp-done'), on: function () { mark(w); } }, s),
          adm ? el('span', { cls: 'sp-tools' }, el('button', { cls: 'btn btn-outline btn-sm', title: 'לסמן/לבטל כניגון לשבוע הזה', on: function () { setCur(w); } }, w.cur ? '☆' : '⭐'), el('button', { cls: 'btn btn-outline btn-sm', title: 'עריכת הסיבה', on: function () { editWhy(w); } }, '✏️'), el('button', { cls: 'btn btn-outline btn-sm sp-del', title: 'להוריד מעניינא דיומא', on: function () { remove(w); } }, '✕')) : '')));
    });
    if (T() && !T().lyReady() && tries++ < 20) setTimeout(draw, 1500);
  }
  var tries = 0;
  window.nigunSpecial = { list: list, add: add, draw: init };
})();
