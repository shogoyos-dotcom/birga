#!/usr/bin/env python3
"""run.sh chiqishini to'plamlar bo'yicha fayllarga bo'ladi + 00-xulosa.txt.

    cd tests && ./run.sh > /tmp/run.txt 2>&1
    python3 tools/test-log.py /tmp/run.txt tests/logs/phase03.1

To'plam «OK» hisoblanadi faqat `HAMMASI O'TDI` yozuvi bo'lsa va
birorta `✗` bo'lmasa.

Bitta to'plam bir necha marta yurgizilgan bo'lsa (masalan Postgres
keyin ishga tushirilib, `40-rls` qayta yurgizilgan bo'lsa) — xulosada
FAQAT OXIRGI natija qoladi. Avval ikkalasi ham sanalib, jami noto'g'ri
chiqardi (PHASE 03.1 auditi).
"""
import io, os, re, sys

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
txt = io.open(src, encoding='utf-8').read()
parts = re.split(r'^── (\S+\.mjs)$', txt, flags=re.M)

last = {}                      # nom → (holat, tekshiruvlar soni)
order = []
for i in range(1, len(parts), 2):
    name, body = parts[i], parts[i + 1]
    io.open(os.path.join(out, name[:-4] + '.txt'), 'w', encoding='utf-8').write(body.strip() + '\n')
    ok = ('✓' in body or 'O‘TDI' in body) and '✗' not in body \
         and 'HAMMASI O‘TDI' in body
    n = body.count('✓')
    bad = body.count('✗')
    if name not in last:
        order.append(name)
    last[name] = (ok, n, bad)

lines, total = [], 0
for name in order:
    ok, n, bad = last[name]
    total += n
    lines.append('%s %s  (%d tekshiruv%s)'
                 % ('OK  ' if ok else 'YIQILDI', name, n,
                    '' if not bad else ', %d YIQILDI' % bad))
lines.append('')
lines.append('JAMI: %d to‘plam, %d tekshiruv' % (len(order), total))
io.open(os.path.join(out, '00-xulosa.txt'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('\n'.join(lines[-3:]))
