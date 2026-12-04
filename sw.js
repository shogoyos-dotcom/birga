// Birga Hamyon — yig'ilgan fayl. MANBASI: src/sw.js
// Qo'lda tahrirlamang: `python3 tools/build.py` qayta yozadi.
// Birga Hamyon — service worker (oflayn qobiq)
const CACHE = 'birga-862fa3670a';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',
  './app.862fa3670a.js', './app.862fa3670a.css',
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

// OCHIQ OYNALAR O'Z FAYLLARIDAN FOYDALANISHDA DAVOM ETSIN (PHASE 03.1).
// `skipWaiting()` sababli yangi SW darhol boshqaruvni oladi, lekin eski
// oynalarda ESKI JS ishlab turadi. Eski keshni darhol o'chirsak, o'sha
// oyna o'z `app.<eskihash>.js` ini topa olmay qolardi (joylashdan keyin
// u serverda ham yo'q). Shuning uchun oynalardan QAYSI VERSIYADA
// ekanini so'raymiz va ularning keshini saqlab qolamiz.
const IN_USE = {};
self.addEventListener('message', function (e) {
  var d = e.data;
  if (d && d.type === 'birga-build' && typeof d.build === 'string'
      && /^[0-9a-f]{6,16}$/.test(d.build)) IN_USE[d.build] = Date.now();
});
function askClients() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(function (cs) {
      cs.forEach(function (c) { try { c.postMessage({ type: 'birga-which-build' }); } catch (err) {} });
      // javoblar kelishiga ozgina vaqt beramiz
      return new Promise(function (res) { setTimeout(res, cs.length ? 600 : 0); });
    }).catch(function () {});
}
function sweep() {
  return caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      if (k.indexOf(CACHE_PREFIX) !== 0 || k === CACHE) return false;   // begona yoki joriy
      var b = k.slice(CACHE_PREFIX.length);
      return !IN_USE[b];                       // ochiq oyna ishlatmayapti
    }).map(function (k) { return caches.delete(k); }));
  });
}
self.addEventListener('activate', function (e) {
  e.waitUntil(
    self.clients.claim()
      .then(askClients)
      .then(sweep)
  );
});

// Yangi HTML ichidagi versiyalangan fayllar keshda bormi; bo'lmasa
// tarmoqdan OLIB KELAMIZ. Biri ham kelmasa — xato tashlanadi va
// chaqiruvchi eski (ishlaydigan) HTML ga qaytadi.
function withAssets(req, resp) {
  return resp.clone().text().then(function (body) {
    var names = body.match(/app\.[0-9a-f]{10}\.(?:js|css)/g) || [];
    var uniq = names.filter(function (n, i) { return names.indexOf(n) === i; });
    return caches.open(CACHE).then(function (c) {
      return Promise.all(uniq.map(function (n) {
        return c.match('./' + n).then(function (hit) {
          if (hit) return true;
          return fetch('./' + n).then(function (r) {
            if (!r || !r.ok) throw new Error('to\'liqsiz: ' + n);
            return c.put('./' + n, r.clone());
          });
        });
      })).then(function () {
        return c.put(req, resp.clone()).catch(function () {}).then(function () { return resp; });
      });
    });
  });
}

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

  // `config.js` — avval tarmoq, keyin KESHDAGI CONFIG. Avval u HTML
  // bilan bitta shoxda edi va tarmoq yiqilganda `index.html`
  // qaytarilardi: brauzer HTML ni JavaScript deb o'qib, ilova
  // ishga tushmay qolardi (PHASE 03.1 auditi).
  if (url.pathname.endsWith('/config.js')) {
    e.respondWith(
      fetch(req).then(function (resp) {
        if (!resp || !resp.ok) throw new Error('config kelmadi');
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return resp;
      }).catch(function () {
        return caches.match(req).then(function (r) {
          if (r) return r;
          // Keshda ham yo'q: BO'SH JavaScript. Ilova «bulut sozlanmagan»
          // holatida ochiladi, shaxsiy hamyon esa ishlayveradi.
          return new Response('/* oflayn: config topilmadi */',
            { headers: { 'Content-Type': 'application/javascript' } });
        });
      })
    );
    return;
  }

  // HTML — avval tarmoq, keyin kesh (yangilanish tez yetib borsin)
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    e.respondWith(
      fetch(req).then(function (resp) {
        if (!resp || !resp.ok) throw new Error('html kelmadi');
        // YARIM YANGILANISHNI BERMAYMIZ (PHASE 03.5): yangi HTML keldi,
        // lekin uning `app.<hash>.js` / `.css` fayllari hali yo'q bo'lsa
        // (tarmoq yangilanish o'rtasida uzildi, yoki joylash yarim
        // bo'ldi) — sahifa JS siz, bo'm-bo'sh ochilardi. Shuning uchun
        // avval juftlikni to'liq olib kelamiz, keyin HTML ni beramiz.
        return withAssets(req, resp);
      }).catch(function () {
        /* Tarmoq yo'q yoki yangi versiya to'liq emas — keshdagi ISHLAYDIGAN
           HTML. U o'z `app.<hash>` fayllari bilan birga keshda, demak
           oflaynda ham to'liq juftlik ochiladi. */
        return caches.match(req).then(function (r) { return r || caches.match('./index.html'); });
      })
    );
    return;
  }

  // qolganlari — avval kesh.
  // 404 yoki xato javob KESHGA TUSHMAYDI (PHASE 03.1 auditi): aks holda
  // joylash paytida bir marta 404 bo'lgan `app.<hash>.js` abadiy
  // keshlanib, ilova ishlamay qolardi.
  e.respondWith(
    caches.match(req).then(function (r) {
      return r || fetch(req).then(function (resp) {
        if (resp && resp.ok && resp.type !== 'opaque') {
          var copy = resp.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return resp;
      });
    })
  );
});
