#!/usr/bin/env python3
"""`config.js` dagi PRODUCTION manzili va anon kalitini chiqaradi.

Ikki qator: 1-chi — host (`https://` siz), 2-chi — anon kalit.

Sinov APK si shu ikkisining BIRORTASINI ham o'z ichiga olmasligi
kerak (PHASE 04). CI shu skriptdan foydalanadi, shuning uchun
qiymatlar topilmasa 1 bilan YIQILADI — jim o'tib ketmaydi.
"""
import io, os, re, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = io.open(os.path.join(root, 'config.js'), encoding='utf-8').read()


def grab(*names):
    for n in names:
        m = re.search(n + r"""\s*:\s*['"]([^'"]*)""", s)
        if m and m.group(1).strip():
            return m.group(1).strip()
    return ''


host = grab('apiUrl', 'supabaseUrl').replace('https://', '').replace('http://', '').rstrip('/')
key = grab('anonKey', 'supabaseAnonKey')
if not host or not key:
    sys.stderr.write('config.js da production manzili yoki kaliti topilmadi\n')
    sys.exit(1)
print(host)
print(key)
