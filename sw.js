// Birga Hamyon — yig'ilgan fayl. MANBASI: src/sw.js
// Qo'lda tahrirlamang: `python3 tools/build.py` qayta yozadi.
// Birga Hamyon — service worker (oflayn qobiq)
const CACHE = 'birga-2abf8c0161';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',
  './app.2abf8c0161.js', './app.2abf8c0161.css',
  './icon-192.png', './icon-512.png', './icon-180.png'];

// YANGI VERSIYA TO'LIQ YUKLANMAGUNCHA eskisi ishlayveradi (PHASE 03).
// Avval `catch` xatoni yutardi: `addAll` yarmida uzilsa ham install
// MUVAFFAQIYATLI hisoblanib, yangi SW yarim kesh bilan ishga tushardi —
// oflaynda ilova ochilmay qolishi mumkin edi. Endi xato o'tkaziladi:
// install yiqiladi, eski (ishlaydigan) SW joyida qoladi.
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

// Faqat BIRGA HAMYONGA tegishli eski keshlar tozalanadi.
// Avval `k !== CACHE` bo'lgan hamma kesh o'chirilardi — bitta originda
// turgan boshqa ilovalarning (masalan color_land) keshlari ham
// yo'qolardi (PHASE 01.3 auditi). localStorage va IndexedDB ga
// service worker umuman tegmaydi.
const CACHE_PREFIX = 'birga-';
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys
      .filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // boshqa domenlar (Supabase, CDN) — brauzerning o‘ziga qoldiramiz
  if (url.origin !== self.location.origin) return;

  // Versiyalangan fayllar (app.<hash>.js / .css) — NOMI noyob, shuning
  // uchun «avval kesh»: ular hech qachon eskirmaydi. Yangi HTML faqat
  // o'z fayllarini so'raydi, ya'ni HTML va JS versiyalari hech qachon
  // aralashib ketmaydi (PHASE 03).

  // HTML va config — avval tarmoq, keyin kesh (yangilanish tez yetib borsin)
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/config.js')) {
    e.respondWith(
      fetch(req).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return resp;
      }).catch(function () {
        /* Tarmoq yo'q — keshdagi HTML. U o'z `app.<hash>` fayllari bilan
           birga keshda, demak oflaynda ham to'liq juftlik ochiladi. */
        return caches.match(req).then(function (r) { return r || caches.match('./index.html'); });
      })
    );
    return;
  }

  // qolganlari — avval kesh
  e.respondWith(
    caches.match(req).then(function (r) {
      return r || fetch(req).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return resp;
      });
    })
  );
});
