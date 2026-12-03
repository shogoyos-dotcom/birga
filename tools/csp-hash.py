#!/usr/bin/env python3
"""CSP hash hisoblagich — `script-src 'unsafe-inline'` dan voz kechish uchun.

    python3 tools/csp-hash.py            # hashlarni ko'rsatadi
    python3 tools/csp-hash.py --check    # CSP dagi hashlar fayl bilan mos keladimi
    python3 tools/csp-hash.py --strict > /tmp/strict.html   # qat'iy variantni yozadi

NEGA SUKUT BO'YICHA YOQILMAGAN — `AGENTS.md` ▸ 7.1 va yakuniy hisobotga
qarang: ilova bitta faylda, build yo'q; index.html ning har bir
o'zgarishi hashni o'zgartiradi, eskirgan hash esa jonli ilovani
BUTUNLAY ishlamay qo'yadi. Shuning uchun bu — o'lchov va tayyorgarlik
vositasi, avtomatik qadam emas.
"""
import base64, hashlib, io, re, sys

PATH = 'index.html'
SRC = io.open(PATH, encoding='utf-8').read()

def inline(tag):
    if tag == 'script':
        return re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', SRC, re.S)
    return re.findall(r'<style[^>]*>(.*?)</style>', SRC, re.S)

def h(body):
    return 'sha256-' + base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode()

scripts = [h(x) for x in inline('script')]
styles  = [h(x) for x in inline('style')]
csp = (re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', SRC) or [None, ''])[1]

if '--check' in sys.argv:
    bad = [x for x in re.findall(r"'sha256-[A-Za-z0-9+/=]+'", csp)
           if x.strip("'") not in scripts + styles]
    if bad:
        print('ESKIRGAN HASH:', ', '.join(bad))
        print('Yangilash: python3 tools/csp-hash.py --strict')
        sys.exit(1)
    print('CSP hashlari fayl bilan mos (yoki hash ishlatilmagan).')
    sys.exit(0)

if '--strict' in sys.argv:
    # `script-src` ni hashlarga o'tkazamiz; `style-src` da 'unsafe-inline'
    # QOLADI — faylda 200 ga yaqin `style="…"` atributi bor.
    new = re.sub(r"script-src 'self' 'unsafe-inline'",
                 "script-src 'self' " + ' '.join("'" + x + "'" for x in scripts), csp)
    sys.stdout.write(SRC.replace(csp, new))
    sys.exit(0)

print('Inline <script>:', len(scripts))
for x in scripts: print('  ', x)
print('Inline <style>:', len(styles))
for x in styles: print('  ', x)
print('style="…" atributlari:', len(re.findall(r'\sstyle="', SRC)))
print('on… atributlari:', len(re.findall(r'\son(click|error|load|input|change|submit)=', SRC)))
