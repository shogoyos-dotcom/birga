import io, re, sys, glob, os

# PHASE 03 dan beri ilova yig'iladi: manba `src/index.html` da, natija
# esa ildizda (`index.html` + `app.<hash>.js` + `app.<hash>.css`).
# Kod qoidalari MANBA bo'yicha, CSP va SRI esa YIG'ILGAN HTML bo'yicha
# tekshiriladi.
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: io.open(os.path.join(ROOT, p), encoding='utf-8').read()

s = rd(os.path.join('src', 'index.html'))      # manba: butun JS shu yerda
built = rd('index.html')                       # yig'ilgan HTML: CSP, SRI
bad = []

# yig'ilgan fayllar manbaga mos keladimi
if not glob.glob(os.path.join(ROOT, 'app.*.js')):
    bad.append('yig‘ilgan app.<hash>.js yo‘q — `python3 tools/build.py` qiling')
if '<script' in built and re.search(r'<script(?![^>]*\bsrc=)[^>]*>\s*\S', built):
    bad.append('yig‘ilgan index.html da INLINE skript qolgan')

m = re.search(r"function bootLoad\(\)\{(.*?)\n\}", s, re.S)
if not m: bad.append('bootLoad() topilmadi')
elif 'seed(' in m.group(1): bad.append('bootLoad() ichida seed() bor')

if not re.search(r"function save\(\)\{\s*/\*.*?\*/\s*if\(bootIssue\)\{ return false; \}", s, re.S):
    bad.append('save() da bootIssue qo‘riqchisi yo‘q')

if re.search(r"state\.transactions\s*=\s*\(?state\.transactions.*?filter\(function\(t\)\{ return !t\.groupId", s):
    bad.append('boot da groupId li yozuvlar o‘chirilmoqda')

dm = re.search(r"function demoIfAsked\(\)\{(.*?)\n\}", s, re.S)
if not dm: bad.append('demoIfAsked() topilmadi')
demo_lo, demo_hi = (dm.start(1), dm.end(1)) if dm else (-1, -1)

for mo in re.finditer(r"seed\(\)", s):
    i = mo.start()
    line_start = s.rfind('\n', 0, i) + 1
    line = s[line_start:s.find('\n', i)]
    st = line.lstrip()
    if st.startswith('function seed'): continue
    if st.startswith('*') or st.startswith('//') or st.startswith('/*'): continue
    # izoh bloki ichidami (oxirgi /* dan keyin */ kelmaganmi)
    o = s.rfind('/*', 0, i); c = s.rfind('*/', 0, i)
    if o > c: continue
    if demo_lo <= i <= demo_hi: continue
    bad.append('seed() ruxsatsiz joyda: ' + st.strip()[:60])

if re.search(r"data-act=\"reset-data\"", s):
    bad.append('«namunaga qaytish» tugmasi qaytib kelgan')

# ---------- MAJBURIY QOIDA 7 va 8: storage ni tozalash taqiqlanadi ----------
sw = rd('sw.js')

def nocomment(src):
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    return re.sub(r"(?m)^\s*//.*$", "", src)

for name, src in (('src/index.html', s), ('sw.js', sw)):
    code = nocomment(src)
    if re.search(r"localStorage\s*\.\s*clear\s*\(", code):
        bad.append(name + ': localStorage.clear() taqiqlangan')
    if re.search(r"sessionStorage\s*\.\s*clear\s*\(", code):
        bad.append(name + ': sessionStorage.clear() taqiqlangan')
    if re.search(r"indexedDB|deleteDatabase", code):
        bad.append(name + ': IndexedDB ga tegilgan')

swc = nocomment(sw)
if re.search(r"localStorage|sessionStorage", swc):
    bad.append('sw.js foydalanuvchi storage iga tegadi')
# Tozalash FAQAT `birga-` prefiksi bo‘yicha (PHASE 03.1 da shart
# teskari yozildi: `indexOf(...) !== 0` bo‘lsa — tegmaymiz)
if "CACHE_PREFIX" not in swc or not re.search(r"indexOf\(CACHE_PREFIX\)\s*!?===?\s*0", swc):
    bad.append('sw.js da kesh tozalash prefiks bilan cheklanmagan')
if re.search(r"caches\.delete\(", swc) and "sweep" not in swc:
    bad.append('sw.js da kesh o‘chirish `sweep()` dan tashqarida')

# boot yo‘lida hech narsa o‘chirilmaydi
boot = s[s.find('function bootLoad'):demo_hi] if demo_hi > 0 else ''
if re.search(r"removeItem|\.clear\(", boot):
    bad.append('boot yo‘lida ma‘lumot o‘chirilmoqda')

# ---------- PHASE 04 D: STORAGE ADAPTER (ST) ----------
# MAJBURIY QOIDA 7 ning kuchaytirilgan shakli: diskka tegadigan YAGONA
# joy — `ST`. Ilovaning qolgan qismi `localStorage` ni ko'rmaydi, ya'ni
# tasodifan tozalash yoki ustiga yozish mumkin bo'lgan joy bitta qoladi.
i_st = s.find('var ST = (function(){')
i_st_end = s.find('\n/* ================= BOOT \u2014 MA\u2018LUMOT DAXLSIZLIGI')
if i_st < 0 or i_st_end < 0:
    bad.append('ST adapteri topilmadi')
else:
    outside = nocomment(s[:i_st]) + nocomment(s[i_st_end:])
    for mo in re.finditer(r"localStorage\s*[.\[]", outside):
        bad.append('ST dan TASHQARIDA localStorage ishlatilgan')
        break
    stsrc = s[i_st:i_st_end]
    if 'function webAdapter(' not in stsrc:   bad.append('ST: WebStorageAdapter yo\u2018q')
    if 'function sqliteAdapter(' not in stsrc: bad.append('ST: SQLiteStorageAdapter yo\u2018q')
    # SQLite yozuvi BITTA tranzaksiyada va xatoda ROLLBACK
    if 'transaction:true' not in stsrc:
        bad.append('ST: SQLite yozuvi tranzaksiyasiz')
    if 'onFail' not in stsrc:
        bad.append('ST: kechikkan yozish xatosi ilovaga aytilmaydi')

    # PHASE 04 F: amal faqat HAQIQIY COMMIT dan keyin saqlangan hisoblanadi
    if 'okCb = cb' not in stsrc or 'if(okCb) okCb(batch.length)' not in stsrc:
        bad.append('ST: COMMIT signali yo\u2018q \u2014 amal vaqtidan oldin \u00absaqlandi\u00bb deb ko\u2018rinadi')
    if 'recovering = true;' not in stsrc or 'if(recovering) throw' not in stsrc:
        bad.append('ST: xatodan keyin tiklanish rejimi yo\u2018q (ko\u2018zgu bilan disk ajralib ketadi)')
    # Sessiya tokeni SHIFRLANGAN bazada (Android Keystore)
    if 'SEC_RE' not in stsrc or 'secOpen' not in s:
        bad.append('ST: sessiya tokeni uchun maxfiy do\u2018kon yo\u2018q')
    if 'if(SEC_RE.test(k)){ if(sec) sec.set(k, String(v)); return; }' not in stsrc:
        bad.append('ST: token oddiy `kv` jadvaliga yozilmoqda')
if "ST.onCommit(function(){ if(savingSync()) render(); })" not in s:
    bad.append('COMMIT signali ilovaga ulanmagan')
if 'pendingNote()' not in s or 'saveBanner() + pendingNote()' not in s:
    bad.append('\u00abSaqlanmoqda\u00bb belgisi ekranda ko\u2018rsatilmaydi')

# Boot gate: SQLite ochilmasa LocalStorage ga JIM QAYTILMAYDI —
# faqat o'qish (xavfsiz tiklash) rejimiga o'tiladi.
if "ST.hydrate(function(err){" not in s:
    bad.append('boot gate yo\u2018q — SQLite dan oldin holat tuzilmoqda')
if not re.search(r"ST\.hydrate\(function\(err\)\{\s*\n\s*if\(err\) bootIssue = 'read';", s):
    bad.append('SQLite xatosida `bootIssue=read` qo\u2018yilmaydi (jim eski nusxaga qaytish xavfi)')
# Kesh va delta kursori bitta tranzaksiyada
if 'ST.tx(function(){' not in s:
    bad.append('kesh va delta kursori bitta tranzaksiyada yozilmaydi')


# ---------- PHASE 01.4 qo‘riqchilari ----------
# 0.1) PHASE 03.1: native qobiq va `https:` — demo yo‘li UMUMAN ochilmaydi
if "if(window.Capacitor || window.cordova || window.Ionic) return false;" not in s:
    bad.append('isTestEnv(): native qobiq (Capacitor) tekshirilmaydi — Android da demo ochilishi mumkin')
if "if(proto === 'https:') return false;" not in s:
    bad.append('isTestEnv(): `https:` da demo yo‘li yopilmagan')

# 1) demo faqat izolyatsiyalangan muhitda (productionда `?demo=1` ham ishlamaydi)
if dm:
    if 'isTestEnv()' not in dm.group(1):
        bad.append('demoIfAsked() da isTestEnv() tekshiruvi yo‘q')
if not re.search(r"function isTestEnv\(\)\{", s):
    bad.append('isTestEnv() funksiyasi yo‘q')

# 2) egasi noma‘lum (uidsiz) kesh o‘qilmaydi
gr = re.search(r"function gcacheRead\(uid\)\{(.*?)\n\}", s, re.S)
if not gr:
    bad.append('gcacheRead() topilmadi')
else:
    body = gr.group(1)
    if 'if(!uid) return null;' not in body:
        bad.append('gcacheRead() uidsiz keshni to‘smaydi')
    if 'GCACHE_OLD' in body:
        bad.append('gcacheRead() eski umumiy kalitni o‘qiyapti')

# 3) faqat o‘qish rejimi: buzilgan ma‘lumotda yozish amallari bloklanadi
if not re.search(r"if\(bootIssue && !RO_OK\[a\]\)\{ roDenied\(\); return; \}", s):
    bad.append('click qo‘riqchisi (bootIssue && !RO_OK) yo‘q')
if not re.search(r"fabWrap\.hidden = !!bootIssue", s):
    bad.append('faqat o‘qish rejimida «+» tugmasi yashirilmaydi')

# 4) eskirgan sinxron javobi yangi holatni almashtirmaydi
if not re.search(r"if\(reqNo < GLOAD_APPLIED\)", s):
    bad.append('loadGroups() da eskirgan javob qo‘riqchisi yo‘q')

# ---------- PHASE 02 qo‘riqchilari (xavfsizlik) ----------
# 1) chek rasmi faqat tozalangan holda chiziladi
if not re.search(r"function safeImgSrc\(v\)\{", s):
    bad.append('safeImgSrc() yo‘q')
for mo in re.finditer(r"src=\\?[\"\']\\?'\s*\+\s*([A-Za-z_$][\w$.]*)", s):
    nm = mo.group(1)
    if nm not in ('esc', 'safeImgSrc'):
        bad.append('rasm manbasi tozalanmagan: ' + nm)
if re.search(r"lb\.innerHTML\s*=\s*'[^']*<img", s):
    bad.append('openImage() hamon innerHTML ga img yopishtiryapti')

# 2) CSP va SRI
csp = (re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', built) or [None, ''])[1]
if not csp:
    bad.append('Content-Security-Policy meta yo‘q')
if "object-src 'none'" not in csp or "base-uri 'none'" not in csp:
    bad.append('CSP da object-src/base-uri yopilmagan')
if "'unsafe-eval'" in csp:
    bad.append('CSP da unsafe-eval bor')
# PHASE 03: script-src da 'unsafe-inline' BO‘LMASLIGI shart
m_sc = re.search(r"script-src ([^;]*)", csp)
if not m_sc or "'unsafe-inline'" in m_sc.group(1):
    bad.append("CSP script-src da 'unsafe-inline' bor (PHASE 03 da olib tashlangan edi)")
# PHASE 03: style-src da ham 'unsafe-inline' BO‘LMASLIGI shart.
m_st = re.search(r"style-src ([^;]*)", csp)
if not m_st or "'unsafe-inline'" in m_st.group(1):
    bad.append("CSP style-src da 'unsafe-inline' bor (PHASE 03 da olib tashlangan edi)")
if re.search(r'\sstyle="', built):
    bad.append('yig‘ilgan HTML da style="…" atributi qolgan (data-sv bo‘lishi kerak)')
if 'function applyStyles(' not in s or 'data-sv' not in s:
    bad.append('applyStyles() / data-sv mexanizmi yo‘q — qat‘iy style-src ishlamaydi')

if 'cdn.jsdelivr.net' in built and 'integrity="sha384-' not in built:
    bad.append('tashqi kutubxonada SRI (integrity) yo‘q')

# 2.1) PHASE 03.4: moliyaviy qiymat JIM ravishda 0 ga aylanmaydi
if 'function sMoney(' not in s:
    bad.append('sMoney() yo‘q — noto‘g‘ri summa yana 0 ga aylanadi')
for fld in ('amount:sNum(', 'share:sNum(', 'qty:sNum(', 'price:sNum('):
    if fld in s:
        bad.append('moliyaviy maydon hamon sNum() dan o‘tadi: ' + fld)
if 'function badRowsNote(' not in s or 'BAD_ROWS' not in s:
    bad.append('o‘qilmagan yozuvlar haqida ogohlantirish yo‘q')

# 3) taklif tokeni — kriptografik
rt = re.search(r"function randToken\(\)\{(.*?)\n\}", s, re.S)
if not rt:
    bad.append('randToken() topilmadi')
elif 'getRandomValues' not in rt.group(1):
    bad.append('randToken() crypto.getRandomValues ishlatmaydi')

# 4) import — prototip ifloslanishiga qarshi
if 'hasBadKeys(' not in s:
    bad.append('import da __proto__ tekshiruvi yo‘q')

# 5) maxfiy kalit
if re.search(r"service_role|SUPABASE_SERVICE_ROLE", s):
    bad.append('index.html da service_role kaliti bor')

# ---------- PHASE 03.7: saqlanmagan amal «saqlandi» deb ko‘rinmaydi ----
if 'function saveFail(' not in s or 'function saveBanner(' not in s:
    bad.append('save() yiqilganda holat tiklanmaydi / ogohlantirish yo‘q')
if not re.search(r"catch\(e\)\{\s*saveFail\(", s):
    bad.append('save() dagi catch jim o‘tib ketadi')
if 'lastSavedJson = json; saveFailed = false; return true;' not in s:
    bad.append('save() muvaffaqiyatni qaytarmaydi')
# ---------- BACKEND ADAPTER: server chaqiruvi faqat `BE` orqali -------
# Supabase mijozi (`SB`) ilovaning qolgan qismiga KO'RINMAYDI — aks
# holda backend almashtirilganda 46 ta joyni qidirish kerak bo'lardi.
i0 = s.find('var BE = (function(){')
i1 = s.find('  return api;\n})();')
if i0 < 0 or i1 < 0:
    bad.append('Backend adapter (BE) topilmadi')
else:
    outside = s[:i0] + s[i1:]
    stray = [m.group(0) for m in re.finditer(r'\bSB\.(from|rpc|auth|channel|removeChannel|storage)\b', outside)]
    if stray:
        bad.append('adapter TASHQARISIDA to‘g‘ridan-to‘g‘ri server chaqiruvi: '
                   + ', '.join(sorted(set(stray))))
    for frag, msg in [
        ('BE.list(', 'BE.list() ishlatilmayapti'),
        ('BE.add(', 'BE.add() ishlatilmayapti'),
        ('BE.rpc(', 'BE.rpc() ishlatilmayapti'),
        ('BE.session(', 'BE.session() ishlatilmayapti'),
    ]:
        if frag not in s:
            bad.append(msg)
cfg = rd('config.js')
if re.search(r'service_role|"sb_secret|SUPABASE_SERVICE', cfg):
    bad.append('config.js da maxfiy kalit bor')
if 'anonKey' not in cfg or 'apiUrl' not in cfg:
    bad.append('config.js markazlashgan nomlarsiz (apiUrl / anonKey)')

# PHASE 03.1: service worker qo‘riqchilari (sw.js manbasi)
sw_src = rd(os.path.join('src', 'sw.js'))
if "if (url.pathname.endsWith('/config.js'))" not in sw_src:
    bad.append('sw.js: config.js alohida yo‘ldan o‘tmaydi — xatoda HTML qaytishi mumkin')
if "resp && resp.ok && resp.type !== 'opaque'" not in sw_src:
    bad.append('sw.js: xato javob (404) keshlanishi mumkin')
if 'IN_USE' not in sw_src or 'birga-which-build' not in sw_src:
    bad.append('sw.js: ochiq oynalarning keshi qo‘riqlanmaydi')

# PHASE 03.1: parallel yozish qo‘riqchilari
for frag, msg in [
    ('function mergeStates(', 'parallel yozishda birlashtirish yo‘q'),
    ('function isMyFreshWrite(', 'o‘z yozuvini qo‘riqlash yo‘q — bosib ketilishi mumkin'),
    ('writeStamp(n);', 'yozuv muhri (`birga_v1_w`) qo‘yilmaydi'),
    ('function withLock(', 'Web Locks ishlatilmayapti'),
    ('function stateForDisk(', 'egasi noma‘lum guruhlar diskda saqlanmaydi'),
]:
    if frag not in s:
        bad.append(msg)

# ---------- PHASE 02.1 qo‘riqchilari ----------
# RPC xatosida ko‘r-ko‘rona eski yo‘lga qaytmaslik. Ikkala yo‘l ham
# (javobdagi `error` va promise rad etishi) tekshirilishi SHART.
need = [
    ('function isMissingFn(', 'isMissingFn() yo‘q — RPC fallback ko‘r-ko‘rona'),
    ('''if(r && r.error){
      if(isMissingFn(r.error)) return direct();
      return {error:r.error, data:null};
    }''', 'insertMemberRow(): javobdagi xato farqlanmayapti'),
    ('if(d && d.id) return {error:null, data:d};',
     'insertMemberRow(): bo‘sh javobda qayta INSERT qilinishi mumkin'),
    ('if(!isMissingFn(err)) throw err;',
     'insertMemberRow(): promise xatosi farqlanmayapti'),
    ('''      if(r && r.error){
        /* Faqat «funksiya yo‘q» bo‘lsa eski yo‘l; qolgan xatoni YUTMAYMIZ */
        if(isMissingFn(r.error)) fin(m.claim_token || '');
        else fin('', r.error);
        return;
      }''', 'inviteToken(): javobdagi xato yutilyapti'),
    ('if(isMissingFn(err)) fin(m.claim_token || \'\');',
     'inviteToken(): promise xatosi farqlanmayapti'),
    ('if(ADDING[key]) return;', 'addMemberTo() da takroriy so‘rov qo‘riqchisi yo‘q'),
]
for frag, msg in need:
    if frag not in s:
        bad.append(msg)

# ---------- PHASE 04.1: tariflar va huquqlar ----------
# Eng muhimi — TASDIQLANMAGAN chegara bilan amal TO'SILMASIN va
# huquqni telefonning o'zi bermasin.
for frag, msg in [
    ('var TIERS_PENDING = true;',
     'TIERS_PENDING olib tashlangan — narxlar tasdiqlanmaguncha chegara majburlanmaydi'),
    ('function enforced(){ return !TIERS_PENDING; }',
     'ENT.enforced() TIERS_PENDING ga bog‘liq emas'),
    ('function blocked(){ return false; }',
     'ENT.blocked() endi amalni TO‘SISHI mumkin'),
    ('o.v === EV && o.uid === uid && validClock(o)',
     'huquq keshida EGASI tekshirilmayapti — begona kesh ishlatilishi mumkin'),
    ('!nonnegative(srv) || srv<=0',
     'server vaqtisiz huquq qabul qilinyapti — telefon soati huquq berardi'),
    ('wall < CUR.peak - CLOCK_ROLLBACK_TOLERANCE',
     'devor-soat orqaga surilganda avvalgi chegara tekshirilmayapti'),
    ('m < CLOCK.mono',
     'monoton soat orqaga surilishi tekshirilmayapti'),
    ('Math.max(CUR.age+delta,peak-CUR.at)',
     'o‘tgan vaqt KATTAROG‘I olinmayapti — soatni orqaga surib muddat to‘xtatilardi'),
]:
    if frag not in s:
        bad.append(msg)

# Sinov FAQAT foydalanuvchining amalidan boshlanadi: `startTrial`
# `trialAsk` dan boshqa joydan chaqirilmasligi kerak.
import re as _re
_calls = [m for m in _re.findall(r'ENT\.startTrial\(', s)]
if len(_calls) != 1:
    bad.append('ENT.startTrial() bir nechta joydan chaqirilyapti — sinov avtomatik berilishi mumkin')
if 'function trialAsk(' not in s or 'ENT.startTrial(t, function' not in s:
    bad.append('sinov tasdiq oynasidan (trialAsk) o‘tmayapti')

# ---------- PHASE 04.2: billing va huquq ----------
# Huquqni FAQAT server beradi; telefon o'ziga pullik tarif bera
# olmaydi; test eshigi production buildda qolmaydi.
for frag, msg in [
    ("if(CUR.verified !== true) return 'free';",
     'pullik tarif SERVER TEKSHIRUVISIZ berilyapti'),
    ("if(SUB_KEEP.indexOf(okState(CUR.state)) < 0) return 'free';",
     'huquq beradigan holatlar ro‘yxati tekshirilmayapti'),
    ("if(!CUR.paidUntil || CUR.paidUntil <= CUR.srvNow + CUR.age) return 'free';",
     'to‘langan muddat tugagandan keyin ham huquq berilyapti'),
    ('elapsed() >= OFF_MAX || NEEDS_TIME_CHECK',
     'CHEKLANGAN OFLAYN HUQUQ yo‘q — eskirgan kesh bilan pullik tarif ochilardi'),
    ('if(gen !== GEN) return false;',
     'ENT: hisob almashishi (generation) tekshirilmayapti'),
    ('if(no <= APPLIED) return false;',
     'ENT: ESKI javob yangi holatni almashtirishi mumkin'),
    ("if(!authEmail()){ cb && cb(false, 'email'); return; }",
     'sinov TASDIQLANMAGAN hisobga ham berilyapti'),
]:
    if frag not in s:
        bad.append(msg)

# `ENT._set` — test eshigi. Production buildda BO'LMASLIGI shart.
if '_set:' in s or '_set :' in s:
    bad.append('ENT._set production buildda qolgan — huquqni telefondan qo‘yish yo‘li')

# Billing qatlami huquqni O'ZI ochmasligi kerak: `BILL` ichida
# `ENT` ga yozadigan joy bo'lmasin, faqat `ENT.refresh()`.
_bill = s[s.index('var BILL = (function(){'):] if 'var BILL = (function(){' in s else ''
if _bill:
    _bill = _bill[:_bill.index('\n})();')]
    for frag in ['CUR =', 'ENT.load', 'ENT.startTrial', 'TIERS[']:
        if frag in _bill:
            bad.append('BILL ichida huquqqa to‘g‘ridan-to‘g‘ri tegadigan kod: ' + frag)
    if 'ENT.refresh(' not in _bill:
        bad.append('BILL xariddan keyin ENT.refresh() ni chaqirmayapti')
else:
    bad.append('BILL adapteri topilmadi')

# Maxfiy ma'lumot ILOVADA bo'lmasin: service account, Play API kaliti
for frag, msg in [
    ('PLAY_SERVICE_ACCOUNT', 'service account kaliti ILOVADA'),
    ('SERVICE_ROLE', 'service_role kaliti ILOVADA'),
    ('androidpublisher.googleapis.com', 'Play Developer API ga ilovadan chaqiruv'),
]:
    if frag in s:
        bad.append(msg)

print('Boot xavfsizligi:', 'TOZA' if not bad else bad)
sys.exit(1 if bad else 0)
