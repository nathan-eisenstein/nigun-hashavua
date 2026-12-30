/* ניגון השבוע – אפקטים ועיצוב */
(function () {
  'use strict';
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. תווים ברקע */
  var NOTES = ['♪', '♫', '♩', '♬', '𝄞'];
  var bg = document.createElement('div'); bg.className = 'notes-bg'; bg.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < 22; i++) {
    var n = document.createElement('span');
    n.textContent = NOTES[i % NOTES.length];
    var dur = 38 + Math.random() * 40;
    n.style.top = (Math.random() * 96) + '%';
    n.style.fontSize = (18 + Math.random() * 34) + 'px';
    n.style.animationDuration = dur + 's, ' + (5 + Math.random() * 5) + 's';
    n.style.animationDelay = (-Math.random() * dur) + 's, ' + (-Math.random() * 6) + 's';
    if (i % 2) n.classList.add('rev');
    bg.appendChild(n);
  }
  document.body.appendChild(bg);

  /* 2. כניסה איטית של רכיבים בגלילה */
  var SEL = '.player-box, .learn-box, .stories-link, .who-sang, .story-section .w > *, .tracking-section h2, #trackBox, .stories-section .w > *, .archive-header, .cover-show, .songs-grid > *, .history-card, .tape-group, .zeide-section .w > *, .fact, .stat-big';
  var io = ('IntersectionObserver' in window) && !calm ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
  function scan() {
    if (!io) return;
    var k = 0;
    document.querySelectorAll(SEL).forEach(function (el) {
      if (el.dataset.rv) return; el.dataset.rv = '1';
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) { el.classList.add('rv'); el.style.transitionDelay = (Math.min(k++, 8) * 60) + 'ms'; requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); }); return; }
      el.classList.add('rv'); var p = el.parentNode, idx = p ? Array.prototype.indexOf.call(p.children, el) : 0;
      el.style.transitionDelay = (Math.min(idx, 6) * 70) + 'ms'; io.observe(el);
    });
  }
  var t = null; new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 120); }).observe(document.body, { childList: true, subtree: true });
  scan();

  /* 3. עטיפות הקלטות מתחלפות במסגרת */
  var CV = [['01', 'אידיש נחת'], ['02', 'תורה'], ['03', 'תשובה'], ['04', 'שמע בני'], ['05', 'אמעריטשקע'], ['06', 'אמונה'], ['07', 'שבת'], ['08', 'לוקסוס'], ['10', 'חבלי משיח'], ['12', 'שבחי ירושלים'], ['13', 'מדות'], ['14', 'די'], ['16', 'למנצח בנגינות'], ['17', 'קול מבשר']];
  function src(c) { return 'img/covers/' + c + '.jpg?v=2'; }
  function lightbox(url, label) {
    var last = document.activeElement;
    var o = document.createElement('div'); o.className = 'cover-lb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', label);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'cover-lb-x'; x.setAttribute('aria-label', 'סגירה'); x.textContent = '✕';
    var im = document.createElement('img'); im.src = url; im.alt = 'עטיפת ' + label;
    var cap = document.createElement('div'); cap.className = 'cover-lb-cap'; cap.textContent = label;
    o.append(x, im, cap);
    function close() { o.remove(); document.removeEventListener('keydown', key, true); if (last && last.focus) last.focus(); }
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); x.focus(); } }
    o.addEventListener('click', function (e) { if (e.target !== im) close(); });
    document.addEventListener('keydown', key, true); document.body.append(o); x.focus();
  }
  window.nigunLightbox = lightbox;
  function initShows() { if (initShows.done) return; initShows.done = true; document.querySelectorAll('.cover-show').forEach(function (box, bi) {
    var order = CV.slice(); var cur = (bi * 5) % order.length;
    var title = document.createElement('div'); title.className = 'cs-title'; title.textContent = 'מעטיפות התקליטים של זיידי';
    var frame = document.createElement('div'); frame.className = 'cs-frame';
    var a = document.createElement('img'), b = document.createElement('img'); a.alt = b.alt = '';
    var cap = document.createElement('div'); cap.className = 'cs-cap';
    var dots = document.createElement('div'); dots.className = 'cs-dots';
    order.forEach(function (x, j) { var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'קלטת ' + x[1]); d.addEventListener('click', function () { go(j); restart(); }); dots.append(d); });
    frame.append(a, b); box.append(title, frame, cap, dots);
    var front = a, back = b, timer = null;
    function show(j, first) {
      var x = order[j]; back.src = src(x[0]); back.alt = 'עטיפת קלטת ' + x[1];
      var swap = function () { back.classList.add('on'); front.classList.remove('on'); var tmp = front; front = back; back = tmp; };
      if (first) { swap(); } else if (back.complete) swap(); else back.onload = swap;
      cap.textContent = 'קלטת ' + x[1];
      Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === j); });
    }
    function go(j) { cur = (j + order.length) % order.length; show(cur); }
    function restart() { clearInterval(timer); if (!calm) timer = setInterval(function () { go(cur + 1); }, 4500); }
    frame.addEventListener('click', function () { lightbox(src(order[cur][0]), 'קלטת ' + order[cur][1]); });
    frame.title = 'לחצו להגדלה'; frame.setAttribute('role', 'button'); frame.setAttribute('tabindex', '0'); frame.setAttribute('aria-label', 'הגדלת העטיפה');
    frame.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); frame.click(); } });
    show(cur, true); restart();
  }); }
  if (!document.body.classList.contains('locked')) initShows(); else document.addEventListener('nigun-unlocked', initShows);

  /* 4. ניצוצות קטנים בלחיצה על כפתורים */
  if (!calm) document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.btn, .level-btn, .mp, .play-circle-btn, .history-card');
    if (!b) return;
    var big = b.classList.contains('level-btn') || b.classList.contains('mp');
    if (big) { b.classList.remove('celebrate'); void b.offsetWidth; b.classList.add('celebrate'); }
    for (var i = 0; i < (big ? 22 : 7); i++) {
      var s = document.createElement('span'); s.className = 'spark'; s.textContent = NOTES[i % 4];
      var ang = Math.random() * Math.PI * 2, d = (big ? 50 : 30) + Math.random() * (big ? 90 : 40);
      s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
      s.style.setProperty('--dx', Math.cos(ang) * d + 'px'); s.style.setProperty('--dy', (Math.sin(ang) * d - 20) + 'px');
      document.body.append(s); setTimeout(function (x) { x.remove(); }.bind(null, s), 900);
    }
  }, true);
  /* 5. פס התקדמות גלילה + חזרה למעלה */
  var pb = document.createElement('div'); pb.className = 'scroll-prog'; document.body.append(pb);
  var up = document.createElement('button'); up.className = 'to-top'; up.type = 'button'; up.setAttribute('aria-label', 'חזרה למעלה'); up.textContent = '♫';
  up.addEventListener('click', function () { scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }); document.body.append(up);
  function onScroll() { var h = document.documentElement, m = h.scrollHeight - innerHeight; pb.style.transform = 'scaleX(' + (m > 0 ? scrollY / m : 0) + ')'; up.classList.toggle('show', scrollY > 700); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* 6. גלי מוזיקה כשמתנגן משהו */
  var eq = document.createElement('span'); eq.className = 'eq'; eq.setAttribute('aria-hidden', 'true'); eq.innerHTML = '<i></i><i></i><i></i><i></i>';
  var tt = document.getElementById('trackTitle'); if (tt) tt.prepend(eq);
  function playing() { var all = Array.prototype.slice.call(document.querySelectorAll('audio')).concat(window.__nigunAudios || []); var on = all.some(function (a) { return a && !a.paused; }); document.body.classList.toggle('is-playing', on); }
  ['play', 'pause', 'ended'].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(playing, 30); }, true); });
  window.__nigunPlaying = function () { setTimeout(playing, 30); };
  new MutationObserver(function () { var t2 = document.getElementById('trackTitle'); if (t2 && !t2.contains(eq)) t2.prepend(eq); }).observe(document.getElementById('trackTitle') || document.body, { childList: true });

  /* 7. תמונת זיידי זזה קלות עם העכבר */
  var art = document.querySelector('.hero-art > img');
  if (art && !calm && matchMedia('(hover: hover)').matches) {
    var hero = document.getElementById('hero');
    hero.addEventListener('mousemove', function (e) { var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; art.style.translate = (x * -12) + 'px ' + (y * -10) + 'px'; });
    hero.addEventListener('mouseleave', function () { art.style.translate = '0 0'; });
  }

  /* 8. תפריט נגישות */
  var A11Y = {}; try { A11Y = JSON.parse(localStorage.getItem('nigun_a11y') || '{}'); } catch (e) {}
  function a11yApply() { ['big', 'contrast', 'calm'].forEach(function (k) { document.documentElement.classList.toggle('a11y-' + k, !!A11Y[k]); var b = document.querySelector('[data-a11y="' + k + '"]'); if (b) b.setAttribute('aria-pressed', A11Y[k] ? 'true' : 'false'); }); try { localStorage.setItem('nigun_a11y', JSON.stringify(A11Y)); } catch (e) {} }
  var ab = document.getElementById('a11yBtn'), am = document.getElementById('a11yMenu');
  if (ab) {
    ab.addEventListener('click', function () { am.hidden = !am.hidden; ab.setAttribute('aria-expanded', String(!am.hidden)); if (!am.hidden) am.querySelector('button').focus(); });
    am.addEventListener('click', function (e) { var b = e.target.closest('[data-a11y]'); if (!b) return; var k = b.getAttribute('data-a11y'); if (k === 'reset') A11Y = {}; else A11Y[k] = !A11Y[k]; a11yApply(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !am.hidden) { am.hidden = true; ab.setAttribute('aria-expanded', 'false'); ab.focus(); } });
    document.addEventListener('click', function (e) { if (!am.hidden && !e.target.closest('#a11y')) { am.hidden = true; ab.setAttribute('aria-expanded', 'false'); } });
  }
  a11yApply();
})();
