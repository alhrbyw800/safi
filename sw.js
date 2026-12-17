/* صافي — العمل بدون نت + استقبال المقاطع من زر المشاركة بأندرويد */
const V = 'safi-v4';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'hdcore.js', 'tools.js', 'recode.js', 'lib/mp4-muxer.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== 'safi-share' && x !== 'safi-fonts').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const fd = await e.request.formData(), c = await caches.open('safi-share');
      let i = 0;
      for (const f of fd.getAll('video')) if (f && f.size) await c.put('./shared/' + (i++), new Response(f, { headers: { 'content-type': f.type || 'video/mp4', 'x-name': encodeURIComponent(f.name || 'shared.mp4') } }));
      return Response.redirect('./?shared=1#prep', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open('safi-fonts').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  // ملفات صافي: الشبكة أولاً (عشان التحديثات توصل فوراً)، والنسخة المحفوظة بس لو ما فيه نت.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request.mode === 'navigate' ? 'index.html' : e.request, c)); } return r; })
    .catch(() => caches.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })));
});
