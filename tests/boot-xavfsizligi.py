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

print('Boot xavfsizligi:', 'TOZA' if not bad else bad)
sys.exit(1 if bad else 0)
