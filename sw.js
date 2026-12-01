'use strict';

const CACHE_VERSION = 'f586c030d5d6f69a';
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = `profengel-kids:${SCOPE.pathname}:`;
const CACHE = CACHE_PREFIX + CACHE_VERSION;
const FILES = [
  "start.html", "index.html", "lesen.html", "musik.html", "hus.html",
  "werkstatt.css", "kurskacheln.css", "pwa.js", "stimmen.js",
  "manifest-kids.webmanifest", "manifest.json", "manifest-lese.json", "manifest-musik.json", "manifest-hus.json",
  "apple-touch-icon.png", "apple-touch-icon-lese.png", "favicon-32x32.png", "favicon-lese-32x32.png",
  "icon-192.png", "icon-512.png", "icon-lese-192.png", "icon-lese-512.png",
  "audio/tonprobe-v1.wav",
  "audio/mathe-profengel.de.mp3", "audio/mathe-eve.de.mp3", "audio/mathe-hugo.de.mp3",
  "audio/lesen-profengel.de.mp3", "audio/lesen-eve.de.mp3", "audio/lesen-hugo.de.mp3",
  "audio/musik-profengel.de.mp3", "audio/musik-eve.de.mp3", "audio/musik-hugo.de.mp3",
  "audio/hus-profengel.de.mp3", "audio/hus-eve.de.mp3", "audio/hus-hugo.de.mp3",
  "portraets/profengel.webp", "portraets/eve.webp", "portraets/hugo.webp",
  "bilder/lerntrio-kids.webp", "bilder/mathe-1.webp", "bilder/mathe-2.webp", "bilder/mathe-3.webp",
  "bilder/lesen-1.webp", "bilder/lesen-2.webp", "bilder/lesen-3.webp", "bilder/lesen-4.webp",
  "bilder/musik-3.webp", "bilder/hus-3.webp",
  "img-hus-strategeme.webp", "img-hus-wetter.webp", "img-wolke-feder.webp", "img-wolke-gewitter.webp",
  "img-wolke-haufen.webp", "img-wolke-schaefchen.webp"
];
const URLS = new Set(FILES.map(path => new URL(path, SCOPE).href));
const AUDIO = new Set(FILES.filter(path => path.startsWith('audio/')).map(path => new URL(path, SCOPE).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...URLS].map(url => new Request(url, {cache: 'reload', credentials: 'omit'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function offlineKey(request) {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== SCOPE.origin) return null;
  if (url.pathname === SCOPE.pathname) return new URL('index.html', SCOPE).href;
  url.search = '';
  url.hash = '';
  return URLS.has(url.href) ? url.href : null;
}

// Mobile browsers may request only a few bytes before playing cached audio.
async function audioSlice(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return null;
  const bytes = await response.arrayBuffer();
  const length = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
  if (start >= length || start > end) {
    return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${length}`}});
  }
  return new Response(bytes.slice(start, end + 1), {status: 206, headers: {
    'Accept-Ranges': 'bytes',
    'Content-Range': `bytes ${start}-${end}/${length}`,
    'Content-Length': String(end - start + 1),
    'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
  }});
}

self.addEventListener('fetch', event => {
  const key = offlineKey(event.request);
  if (!key) return;
  const range = event.request.headers.get('Range');
  if (range && !AUDIO.has(key)) return;
  event.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(key);
    if (!hit) return fetch(event.request);
    if (!range) return hit;
    return (await audioSlice(hit, range)) || hit;
  })());
});
