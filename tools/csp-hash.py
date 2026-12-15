#!/usr/bin/env python3
"""CSP holatini ko'rsatadi (PHASE 03 dan keyin).

    python3 tools/csp-hash.py           # hisobot
    python3 tools/csp-hash.py --check   # CI: inline skript yo'qligi va
                                        #     script-src ning qat'iyligi

PHASE 03 da JS alohida `app.<hash>.js` ga chiqdi, shuning uchun inline
skript hashi endi kerak emas — `script-src 'self'` yetadi. Qolgan
ish: `style="…"` atributlarini sinflarga ko'chirish (CSP-REJA.md).
"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: io.open(os.path.join(ROOT, p), encoding='utf-8').read()

built = rd('index.html')
src = rd(os.path.join('src', 'index.html'))
csp = (re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', built) or [None, ''])[1]
inline_scripts = [x for x in re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', built, re.S) if x.strip()]
inline_styles = [x for x in re.findall(r'<style[^>]*>(.*?)</style>', built, re.S) if x.strip()]
style_attrs = len(re.findall(r'\sstyle="', src))
script_src = (re.search(r'script-src ([^;]*)', csp) or [None, ''])[1]
style_src = (re.search(r'style-src ([^;]*)', csp) or [None, ''])[1]

if '--check' in sys.argv:
    bad = []
    if not csp:
        bad.append('CSP meta yo‘q')
    if inline_scripts:
        bad.append('yig‘ilgan HTML da %d ta inline skript qolgan' % len(inline_scripts))
    if inline_styles:
        bad.append('yig‘ilgan HTML da %d ta inline style bloki qolgan' % len(inline_styles))
    if "'unsafe-inline'" in script_src:
        bad.append("script-src da 'unsafe-inline' bor")
    if "'unsafe-inline'" in style_src:
        bad.append("style-src da 'unsafe-inline' bor")
    if re.search(r'\sstyle="', built):
        bad.append('yig‘ilgan HTML da style="…" atributi qolgan')
    if "'unsafe-eval'" in csp:
        bad.append("CSP da 'unsafe-eval' bor")
    if bad:
        print('CSP TEKSHIRUVI YIQILDI:', '; '.join(bad))
        sys.exit(1)
    print('CSP qat‘iy: script-src =', script_src.strip())
    print('           style-src  =', style_src.strip())
    sys.exit(0)

print('script-src :', script_src.strip())
print('style-src  :', style_src.strip())
print('inline <script> (yig‘ilgan):', len(inline_scripts))
print('inline <style>  (yig‘ilgan):', len(inline_styles))
print('style="…" atributlari (manba):', style_attrs,
      '→ yig‘ishda data-sv ga aylanadi, qiymat CSSOM orqali qo‘yiladi')
print('style="…" atributlari (yig‘ilgan):', len(re.findall(r'\sstyle="', built)),
      '(0 bo‘lishi shart — style-src da unsafe-inline yo‘q)')
