// ===== Di.Play — работа без интернета (service worker) =====
// Оболочка сайта (страница, стили, скрипты) сохраняется сразу при первом заходе.
// Озвучка сохраняется по мере прослушивания, а кнопка «Скачать всё» в «Мои успехи» сохраняет её целиком.
const VERSION = 'v28';
const SHELL = 'diplay-shell-' + VERSION;
const AUDIO = 'diplay-audio';          // не зависит от версии: mp3 не меняются
const FONTS = 'diplay-fonts';
const SHELL_FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/data.js', 'js/audio.js', 'js/content.js', 'js/modules.js', 'js/practice.js', 'js/review.js', 'js/offline.js', 'js/games2.js', 'js/report.js', 'js/history.js', 'js/readcheck.js', 'js/homework.js', 'js/tests.js', 'js/lesson.js', 'js/motivation.js', 'js/learn.js', 'js/onboard.js', 'js/qr.js', 'js/daily.js', 'js/demo.js', 'js/school.js', 'js/classes.js', 'js/lang.js', 'js/app.js',
  'fonts/MarckScript-Regular.ttf', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('diplay-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Сеть, а без сети — сохранённая копия. Свежая копия сразу кладётся в кэш.
async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') return cache.match('index.html');
    throw err;
  }
}
// Сначала сохранённая копия (для mp3 и шрифтов), иначе — сеть и сохранить.
async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
      // Браузер просит mp3 кусками (Range) — отдаём целый файл из кэша, если он есть
      e.respondWith(cacheFirst(new Request(url.href), AUDIO));
    } else {
      e.respondWith(networkFirst(req, SHELL));
    }
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req, FONTS));
  }
});
