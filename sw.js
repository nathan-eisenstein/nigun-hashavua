/* ניגון השבוע – שומר ההקלטות: מביא הקלטות ומילים מהשרת רק למי שנכנס */
var CACHE = 'nigun-media-v1', TOK = null, API = null, LYV = '2'; /* להעלות כשהמילים מתעדכנות */
function ck(rel) { return '/m/' + rel + (rel === 'lyrics.json' ? '?v=' + LYV : ''); }
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
function meta(k, v) { return caches.open(CACHE).then(function (c) { return v === undefined ? c.match('/__' + k).then(function (r) { return r ? r.text() : null; }) : (v === null ? c.delete('/__' + k) : c.put('/__' + k, new Response(v))); }); }
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.clear) { TOK = null; e.waitUntil(caches.delete(CACHE)); return; }
  if (d.tok) { TOK = d.tok; API = d.api; e.waitUntil(Promise.all([meta('tok', d.tok), meta('api', d.api)])); }
});
function token() { return TOK ? Promise.resolve([TOK, API]) : Promise.all([meta('tok'), meta('api')]).then(function (a) { TOK = a[0]; API = a[1]; return a; }); }
function b64ToBytes(s) { var bin = atob(s), n = bin.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u; }
var inflight = {};
function getMedia(rel) {
  return caches.open(CACHE).then(function (c) {
    return c.match(ck(rel)).then(function (hit) {
      if (hit) return hit.blob();
      if (inflight[rel]) return inflight[rel];
      inflight[rel] = token().then(function (t) {
        if (!t[0] || !t[1]) throw new Error('noauth');
        return fetch(t[1], { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'media', name: rel, idToken: t[0] }) });
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) throw new Error(j.error || 'denied');
        var blob = new Blob([b64ToBytes(j.b64)], { type: j.type });
        return c.put(ck(rel), new Response(blob, { headers: { 'Content-Type': j.type } })).then(function () { return blob; });
      });
      inflight[rel].then(function () { delete inflight[rel]; }, function () { delete inflight[rel]; });
      return inflight[rel];
    });
  });
}
function respond(req, rel) {
  return getMedia(rel).then(function (blob) {
    var size = blob.size, type = blob.type || 'application/octet-stream', range = req.headers.get('range');
    if (range) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), s = m && m[1] ? parseInt(m[1], 10) : 0, en = m && m[2] ? parseInt(m[2], 10) : size - 1;
      if (s >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
      en = Math.min(en, size - 1);
      return new Response(blob.slice(s, en + 1, type), { status: 206, headers: { 'Content-Type': type, 'Content-Range': 'bytes ' + s + '-' + en + '/' + size, 'Content-Length': String(en - s + 1), 'Accept-Ranges': 'bytes' } });
    }
    return new Response(blob, { status: 200, headers: { 'Content-Type': type, 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  }).catch(function (err) { return new Response('', { status: 403, statusText: String(err && err.message || 'denied') }); });
}
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  var base = new URL('./', self.registration.scope).pathname, p = u.pathname;
  if (p.indexOf(base) !== 0) return;
  var rel = decodeURIComponent(p.slice(base.length));
  if (/^(audio\/[\w\/.-]+\.mp3|video\/[\w-]+\.mp4|lyrics\.json)$/.test(rel)) e.respondWith(respond(e.request, rel));
});
