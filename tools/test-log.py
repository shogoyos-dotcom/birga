#!/usr/bin/env python3
"""run.sh chiqishini to'plamlar bo'yicha fayllarga bo'ladi + 00-xulosa.txt.

    cd tests && ./run.sh > /tmp/run.txt 2>&1
    python3 tools/test-log.py /tmp/run.txt tests/logs/phase03.1

To'plam «OK» hisoblanadi faqat `HAMMASI O'TDI` yozuvi bo'lsa va
birorta `✗` bo'lmasa. Bitta to'plam bir necha marta yurgizilgan
bo'lsa, OXIRGI natija qoladi.
"""
import io, os, re, sys
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
txt = io.open(src, encoding='utf-8').read()
parts = re.split(r'^── (\S+\.mjs)$', txt, flags=re.M)
summary = []
for i in range(1, len(parts), 2):
    name, body = parts[i], parts[i+1]
    base = name[:-4] + '.txt'
    io.open(os.path.join(out, base), 'w', encoding='utf-8').write(body.strip() + '\n')
    n = body.count('✓')
    bad = body.count('✗')
    state = 'OK  ' if (bad == 0 and 'HAMMASI O‘TDI' in body) else 'YIQILDI'
    summary.append('%s %s  (%d tekshiruv%s)' % (state, name, n,
                   '' if not bad else ', %d YIQILDI' % bad))
total = sum(int(re.search(r'\((\d+) tekshiruv', l).group(1)) for l in summary)
summary.append('')
summary.append('JAMI: %d to‘plam, %d tekshiruv' % (len(summary) - 1, total))
io.open(os.path.join(out, '00-xulosa.txt'), 'w', encoding='utf-8').write('\n'.join(summary) + '\n')
print('\n'.join(summary[-3:]))
