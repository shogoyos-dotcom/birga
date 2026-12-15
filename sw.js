// Birga Hamyon — yig'ilgan fayl. MANBASI: src/sw.js
// Qo'lda tahrirlamang: `python3 tools/build.py` qayta yozadi.
// Birga Hamyon — service worker (oflayn qobiq)
const CACHE = 'birga-5871288c40';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',
  './app.5871288c40.js', './app.5871288c40.css',
  './icon-192.png', './icon-512.png', './icon-180.png', './allwallet-180.png', './allwallet-192.png', './allwallet-512.png', './allwallet-maskable.png', './locale-ar.700a5d1a8d.json', './locale-bn.5a70eaaf7e.json', './locale-de.4ed478a828.json', './locale-es.9c0b9a04f4.json', './locale-fil.237435e345.json', './locale-fr.6217b03411.json', './locale-hi.6d6974760e.json', './locale-id.76c69fd3d3.json', './locale-it.119e7e898f.json', './locale-ja.73f5de55e2.json', './locale-ko.a27f1ff719.json', './locale-pt-BR.7434bfb2d1.json', './locale-th.f1d67894aa.json', './locale-tr.9c6a6c6399.json', './locale-ur.42e619d6cf.json', './locale-vi.45f7cccded.json', './locale-zh-CN.6783fff506.json'];

// YANGI VERSIYA TO'LIQ YUKLANMAGUNCHA eskisi ishlayveradi (PHASE 03).
// Avval `catch` xatoni yutardi: `addAll` yarmida uzilsa ham install
// MUVAFFAQIYATLI hisoblanib, yangi SW yarim kesh bilan ishga tushardi —
// oflaynda ilova ochilmay qolishi mumkin edi. Endi xato o'tkaziladi:
// install yiqiladi, eski (ishlaydigan) SW joyida qoladi.
// Reject partial/corrupt language packs before activating or advancing a shell.
function checkLocaleAsset(name,response){
  var m=name.match(/locale-[a-zA-Z-]+\.([0-9a-f]{10})\.json$/);
  if(!m)return Promise.resolve();
  if(!response||!response.ok)return Promise.reject(Error('locale'));
  return response.clone().arrayBuffer().then(function(bytes){
    return crypto.subtle.digest('SHA-256',bytes);
  }).then(function(digest){
    var hex=Array.from(new Uint8Array(digest),function(b){return b.toString(16).padStart(2,'0');}).join('');
    if(!hex.startsWith(m[1]))throw Error('locale digest');
  });
}
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL).then(function(){
        return Promise.all(SHELL.filter(function(file){return file.startsWith('./locale-');})
          .map(function(file){return c.match(file).then(function(r){return checkLocaleAsset(file,r);});}));
      }); })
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

// ---- 600 ms YETMASA NIMA BO'LADI (PHASE 03.3) ------------------------
// Oyna javob berishga 600 ms oladi. Lekin fonda turgan yoki band
// bo'lgan oyna ulgurmasligi mumkin (brauzer timerlarni sekinlashtiradi,
// telefon sekin bo'lishi mumkin). O'shanda kesh darhol o'chib, oyna
// o'z `app.<hash>.js` ini topa olmay qolardi.
//
// Shuning uchun kesh BIR MAROTABALIK javobsizlikdan keyin
// O'CHIRILMAYDI: u avval «da'vosiz» deb BELGILANADI va faqat
// `GRACE` muddati o'tgandan keyin o'chadi. Belgilar kesh ichida
// saqlanadi, chunki service worker global o'zgaruvchilari uyqudan
// keyin yo'qoladi.
var KEEP_CACHE = CACHE_PREFIX + 'keep';
var KEEP_URL = 'https://birga.invalid/keep.json';   // soxta kalit
var GRACE = 3 * 24 * 60 * 60 * 1000;                // 3 kun
function keepRead() {
  return caches.open(KEEP_CACHE).then(function (c) {
    return c.match(KEEP_URL).then(function (r) {
      if (!r) return {};
      return r.json().catch(function () { return {}; });
    });
  }).catch(function () { return {}; });
}
function keepWrite(o) {
  return caches.open(KEEP_CACHE).then(function (c) {
    return c.put(KEEP_URL, new Response(JSON.stringify(o),
      { headers: { 'content-type': 'application/json' } }));
  }).catch(function () {});
}
function sweep() {
  return Promise.all([caches.keys(), keepRead()]).then(function (r) {
    var keys = r[0], seen = (r[1] && typeof r[1] === 'object') ? r[1] : {};
    var now = Date.now(), mark = {}, kill = [];
    keys.forEach(function (k) {
      if (k.indexOf(CACHE_PREFIX) !== 0 || k === CACHE) return;  // begona yoki joriy
      if (k === KEEP_CACHE) return;                              // belgilar keshi
      var b = k.slice(CACHE_PREFIX.length);
      if (!IN_USE[b]) {                        // ochiq oyna ishlatmayapti
        var first = seen[b];
        if (!first) { mark[b] = now; return; }           // BIRINCHI marta — saqlaymiz
        if (now - first > GRACE) { kill.push(k); return; }
        mark[b] = first;                                  // muddati tugamagan
      }
      // IN_USE bo'lsa belgisi ham tashlanadi (ishlatilmoqda)
    });
    return keepWrite(mark).then(function () {
      return Promise.all(kill.map(function (k) { return caches.delete(k); }));
    });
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
    var names = body.match(/(?:app\.[0-9a-f]{10}\.(?:js|css)|locale-[a-zA-Z-]+\.[0-9a-f]{10}\.json)/g) || [];
    var uniq = names.filter(function (n, i) { return names.indexOf(n) === i; });
    return caches.open(CACHE).then(function (c) {
      return Promise.all(uniq.map(function (n) {
        return c.match('./' + n).then(function (hit) {
          if (hit) return checkLocaleAsset(n,hit);
          return fetch('./' + n).then(function (r) {
            if (!r || !r.ok) throw new Error('to\'liqsiz: ' + n);
            return checkLocaleAsset(n,r).then(function(){return c.put('./' + n, r.clone());});
          });
        });
      })).then(function () {
        return c.put(req, resp.clone()).catch(function () {}).then(function () { return resp; });
      });
    });
  });
}

// ---- KESHDAGI ISHLAYDIGAN QOBIQ (PHASE 03.3) -----------------------
// `caches.match(req)` KESHLARNING HAMMASINI qaraydi va BIRINCHI topilgan
// javobni beradi — ya'ni eng ESKI keshdagi `index.html` ni ham. Avval
// bu ko'rinmasdi, chunki `sweep()` eski keshlarni darhol o'chirardi;
// «da'vosiz» muddati (GRACE) qo'shilgandan keyin esa eski kesh joyida
// qoladi va yarim yangilanishda PHASE 03 dan OLDINGI sahifa
// qaytarilib qoldi (`39-sw-yangilanish.mjs` shuni ushladi).
//
// Shuning uchun qobiqni O'ZIMIZ tanlaymiz:
//   • faqat `birga-` keshlari;
//   • JORIY kesh birinchi, keyin teskari tartibda (CacheStorage
//     kalitlarni qo'shilish tartibida saqlaydi, ya'ni teskarisi —
//     yangisidan eskisiga);
//   • kesh FAQAT o'zining `app.<hash>.js` / `.css` fayllari ham
//     shu keshda bo'lsa yaroqli — aks holda sahifa JS siz ochilardi.
// Versiyalangan fayl umuman yo'q bo'lsa (PHASE 03 dan oldingi, bitta
// fayllik versiya) HTML o'zi to'liq, shuning uchun yaroqli.
function shellFrom(cacheName, req) {
  return caches.open(cacheName).then(function (c) {
    return c.match(req).then(function (r) {
      return r || c.match('./index.html');
    }).then(function (r) {
      if (!r) return null;
      return r.clone().text().then(function (body) {
        var names = body.match(/(?:app\.[0-9a-f]{10}\.(?:js|css)|locale-[a-zA-Z-]+\.[0-9a-f]{10}\.json)/g) || [];
        var uniq = names.filter(function (n, i) { return names.indexOf(n) === i; });
        if (!uniq.length) return r;
        return Promise.all(uniq.map(function (n) { return c.match('./' + n); }))
          .then(function (hits) {
            return hits.every(function (h) { return !!h; }) ? r : null;
          });
      });
    });
  }).catch(function () { return null; });
}
function cachedShell(req) {
  return caches.keys().then(function (keys) {
    var mine = keys.filter(function (k) {
      return k.indexOf(CACHE_PREFIX) === 0 && k !== KEEP_CACHE;
    }).reverse();
    mine = [CACHE].concat(mine.filter(function (k) { return k !== CACHE; }));
    return (function next(i) {
      if (i >= mine.length) return caches.match(req);   // oxirgi chora
      return shellFrom(mine[i], req).then(function (r) {
        return r || next(i + 1);
      });
    })(0);
  }).catch(function () { return caches.match(req); });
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
        return cachedShell(req);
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
