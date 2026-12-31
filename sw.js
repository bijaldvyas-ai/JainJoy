// JainJoy offline support: the app shell, data and the astronomy library are cached so it opens without internet.
const CACHE = 'jainjoy-v3.9.31';
const V = '?v=3.9.31';
const PHOTOS = 'jainjoy-photos';
const META = 'jainjoy-meta'; // notification settings and the last update already announced (kept across versions)
const SHELL = ['./', './index.html', './manifest.webmanifest', './news.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './img/jainjoy-logo.webp', './css/app.css' + V,
  './js/native-reminders.js' + V, './js/native-review.js' + V, './js/data/ingredients.js' + V, './js/data/regions-india.js' + V, './js/data/regions.js' + V, './js/data/steps.js' + V,
  './js/data/recipes-breakfast.js' + V, './js/data/recipes-lunch.js' + V, './js/data/recipes-dinner.js' + V, './js/data/recipes-snacks.js' + V, './js/data/recipes-parva.js' + V, './js/data/recipes-ayambil.js' + V, './js/data/recipes-festive.js' + V, './js/data/recipes-winter.js' + V, './js/data/wisdom.js' + V, './js/data/photos.js' + V, './js/data/nutrition.js' + V, './js/data/measures.js' + V,
  './js/data/legacy-v1.js' + V, './js/engine/astro.js' + V, './js/engine/panchang.js' + V, './js/engine/compliance.js' + V, './js/data/classification.js' + V,
  './js/engine/planner.js' + V, './js/db.js' + V, './js/i18n.js' + V, './js/config.js' + V, './js/account.js' + V, './js/visits.js' + V, './js/app.js' + V, './js/install.js' + V];
const CDN = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];  // visitor counter (gc.zgo.at) is never cached
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== PHOTOS && k !== META).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => checkNews())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // network first so updates show at once (revalidate instead of using the browser's 10-minute copy); cache fallback when offline
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  } else if (/(^|\.)wikimedia\.org$/.test(url.hostname)) {
    // food photos: kept in their own cache, so they stay available offline across app updates
    e.respondWith(caches.open(PHOTOS).then(c => c.match(req).then(r => r || fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }))));
  } else if (CDN.some(h => url.hostname.endsWith(h))) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
  }
});

// ---------------- new recipe / feature alerts ----------------
// The app sends {on, lang, seen} when notifications are turned on or off. The worker then checks news.json
// on periodic background sync (Android, about twice a day when the phone allows it) and whenever a new app
// version activates, and shows one alert for anything newer than what the person has already seen.
const metaGet = () => caches.open(META).then(c => c.match('./__news')).then(r => r ? r.json() : {}).catch(() => ({}));
const metaPut = o => caches.open(META).then(c => c.put('./__news', new Response(JSON.stringify(o), {headers: {'Content-Type': 'application/json'}})));
const NTXT = {
  en: {more: n => n + ' new updates in JainJoy', tap: 'Tap to see what is new.'},
  hi: {more: n => 'जैनजॉय में ' + n + ' नए अपडेट', tap: 'क्या नया है, देखने के लिए टैप करें।'},
  gu: {more: n => 'જૈનજોયમાં ' + n + ' નવી અપડેટ', tap: 'શું નવું છે તે જોવા ટેપ કરો.'}
};
function checkNews() {
  return metaGet().then(m => {
    if (!m.on || !self.registration.showNotification) return;
    return fetch('./news.json', {cache: 'no-cache'}).then(r => r.json()).then(d => {
      const ups = (d.updates || []).filter(u => u && u.id).sort((a, b) => a.id < b.id ? 1 : -1);
      if (!ups.length) return;
      const last = m.notified && m.notified > (m.seen || '') ? m.notified : (m.seen || '');
      const fresh = ups.filter(u => u.id > last);
      if (!fresh.length) return;
      const L = NTXT[m.lang] ? m.lang : 'en', u = fresh[0], tx = o => (o && (o[L] || o.en)) || '';
      const title = fresh.length > 1 ? NTXT[L].more(fresh.length) : '🎉 ' + tx(u.title);
      const body = fresh.length > 1 ? fresh.slice(0, 3).map(x => '• ' + tx(x.title)).join('\n') : (tx(u.body) || NTXT[L].tap);
      return self.registration.showNotification(title, {body, icon: './icon-192.png', badge: './icon-192.png', tag: 'jainjoy-news', data: {url: './?news=1'}})
        .then(() => metaPut(Object.assign({}, m, {notified: ups[0].id})));
    });
  }).catch(() => {});
}
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'jj-news') return;
  e.waitUntil(metaGet().then(m => metaPut(Object.assign({}, m, {on: !!d.on, lang: d.lang || 'en', seen: d.seen || m.seen || ''}))));
});
self.addEventListener('periodicsync', e => { if (e.tag === 'jainjoy-news') e.waitUntil(checkNews()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate ? c.navigate(url) : null; return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
