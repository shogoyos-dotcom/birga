import io, re, sys
s = io.open('index.html', encoding='utf-8').read()
bad = []

m = re.search(r"function bootLoad\(\)\{(.*?)\n\}\)\(\);", s, re.S)
if not m: bad.append('bootLoad() topilmadi')
elif 'seed(' in m.group(1): bad.append('bootLoad() ichida seed() bor')

if not re.search(r"function save\(\)\{\s*/\*.*?\*/\s*if\(bootIssue\)\{ return false; \}", s, re.S):
    bad.append('save() da bootIssue qo‘riqchisi yo‘q')

if re.search(r"state\.transactions\s*=\s*\(?state\.transactions.*?filter\(function\(t\)\{ return !t\.groupId", s):
    bad.append('boot da groupId li yozuvlar o‘chirilmoqda')

dm = re.search(r"function demoIfAsked\(\)\{(.*?)\n\}\)\(\);", s, re.S)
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
sw = io.open('sw.js', encoding='utf-8').read()

def nocomment(src):
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    return re.sub(r"(?m)^\s*//.*$", "", src)

for name, src in (('index.html', s), ('sw.js', sw)):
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
if "CACHE_PREFIX" not in swc or not re.search(r"indexOf\(CACHE_PREFIX\)\s*===?\s*0", swc):
    bad.append('sw.js da kesh tozalash prefiks bilan cheklanmagan')

# boot yo‘lida hech narsa o‘chirilmaydi
boot = s[s.find('function bootLoad'):demo_hi] if demo_hi > 0 else ''
if re.search(r"removeItem|\.clear\(", boot):
    bad.append('boot yo‘lida ma‘lumot o‘chirilmoqda')

# ---------- PHASE 01.4 qo‘riqchilari ----------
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
if 'http-equiv="Content-Security-Policy"' not in s:
    bad.append('Content-Security-Policy meta yo‘q')
if "object-src 'none'" not in s or "base-uri 'none'" not in s:
    bad.append('CSP da object-src/base-uri yopilmagan')
if "'unsafe-eval'" in s:
    bad.append('CSP da unsafe-eval bor')
if 'cdn.jsdelivr.net' in s and 'integrity="sha384-' not in s:
    bad.append('tashqi kutubxonada SRI (integrity) yo‘q')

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

# ---------- PHASE 02.1 qo‘riqchilari ----------
# RPC xatosida ko‘r-ko‘rona eski yo‘lga qaytmaslik. Ikkala yo‘l ham
# (javobdagi `error` va promise rad etishi) tekshirilishi SHART.
need = [
    ('function isMissingFn(', 'isMissingFn() yo‘q — RPC fallback ko‘r-ko‘rona'),
    ('if(r && r.error && !isMissingFn(r.error)) return {error:r.error, data:null};',
     'insertMemberRow(): javobdagi xato farqlanmayapti'),
    ('if(!isMissingFn(err)) throw err;',
     'insertMemberRow(): promise xatosi farqlanmayapti'),
    ('if(r && r.error && !isMissingFn(r.error)){ fin(\'\', r.error); return; }',
     'inviteToken(): javobdagi xato yutilyapti'),
    ('if(isMissingFn(err)) fin(m.claim_token || \'\');',
     'inviteToken(): promise xatosi farqlanmayapti'),
    ('if(ADDING[key]) return;', 'addMemberTo() da takroriy so‘rov qo‘riqchisi yo‘q'),
]
for frag, msg in need:
    if frag not in s:
        bad.append(msg)

print('Boot xavfsizligi:', 'TOZA' if not bad else bad)
sys.exit(1 if bad else 0)
