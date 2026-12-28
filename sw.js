// Keeps a copy of the site and the game, so the installed app opens fast and practice works without internet
const V = 'realstrike-17', CORE = ['./', 'index.html', 'play/', 'play/index.html', 'play/style.css', 'play/game.js', 'play/world.js', 'play/team.js', 'play/kaal.js', 'play/strike.js', 'play/squad.js', 'play/bots.js', 'play/gear.js', 'play/truck.js', 'play/chute.js', 'play/net.js', 'play/port.js', 'play/eyes.js', 'play/outline.json', 'play/three.min.js', 'play/mqtt.min.js', 'play/logo.svg', 'play/logo5.svg', 'play/ranks.webp', 'play/saira.woff2', 'play/saira-italic.woff2', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const code = /\.(html|js|css|webmanifest)$/.test(u.pathname), fresh = () => (code && r.mode !== 'navigate' ? fetch(r.url, { cache: 'no-cache' }) : fetch(r)).then(a => { if (a.ok && a.status === 200) { const k = a.clone(); caches.open(V).then(c => c.put(r, k)); } return a; }), kept = () => caches.match(r, { ignoreSearch: true });
  // pages and code: newest first, the kept copy when offline. Pictures, models and fonts: the kept copy first
  e.respondWith(r.mode === 'navigate' || code ? fresh().catch(() => kept().then(a => a || Response.error())) : kept().then(a => a || fresh()));
});
