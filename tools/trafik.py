#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Supabase trafigini HISOBLAYDI (o'lchamaydi) — PHASE 03.3.

    python3 tools/trafik.py > tests/logs/phase03.3/trafik.md

NEGA KERAK: PHASE 03.2 dagi «oyiga ~0,45 GB» hisobida
`FULL_EVERY = 600000` — ya'ni har 10 daqiqada MAJBURIY to'liq
sinxron — hisobga olinmagan edi. Majburiy sinxron esa eng katta
qism bo'lib chiqdi. Shuning uchun hisob shu skriptga ko'chirildi:
har bir taxmin ochiq yozilgan va qayta hisoblash mumkin.

BU O'LCHOV EMAS, HISOB. O'lchangan yagona raqam — javob hajmi
(720 kB, `tests/logs/phase03.2/yuklama-oldin.md`). Qolgani
ilovadagi kod va HTTP sarlavhalari asosidagi taxmin.
"""
import io, sys

KB = 1024.0
MB = KB * 1024
GB = MB * 1024

# ---------------- TAXMINLAR (hammasi ochiq) ----------------
A = {
    # O'LCHANGAN: bitta foydalanuvchining to'liq javobi
    'full_body':      720 * KB,
    # Chek rasmlari shu 720 kB ning ichida (o'lchovda 200 ta rasm,
    # bitta foydalanuvchiga ~480 kB tushgan)
    'full_receipts':  480 * KB,
    # `sync_probe()` javobi: 32 belgi + JSON qavslari
    'probe_body':      34,
    # O'LCHANGAN (`delta.md`): `sync_rev()` javobi bitta guruhda 58 bayt.
    # Guruh soniga chiziqli o'sadi (~40 B / guruh), 5 guruh uchun ~200 B.
    'rev_body':       200,
    # O'LCHANGAN (`delta.md`): chek rasmi BO'LMAGAN qatorda `sync_delta()`
    # javobi bitta o'zgarishga ~514 bayt. Rasmli qatorda esa 120 kB dan
    # oshadi — shuning uchun rasmlar ALOHIDA so'rovga chiqarilishi kerak
    # (`chek-reja.md`). Bu hisob rasmsiz holatni oladi.
    'delta_row':      514,
    # HTTP sarlavhalari. JWT (`authorization`) ~700 B, `apikey` ~200 B,
    # qolgani (accept, content-type, user-agent, …) ~200 B
    'req_hdr':       1.1 * KB,
    'resp_hdr':      0.4 * KB,
    # Realtime: ulanish (websocket handshake + subscribe) va
    # har 30 sekundda heartbeat
    'rt_connect':    2.0 * KB,
    'rt_beat':       60,
    'rt_beat_sec':   30,
    'rt_event':      500,
    # Auth: token ~55 daqiqada bir marta yangilanadi
    'auth_refresh':  3.5 * KB,
    'auth_every_min': 55,
    # Ilovaning o'zi (HTML/JS/CSS) — GitHub Pages dan, Supabase EMAS
    'shell':         470 * KB,
    # Sinxron oralig'i va majburiy to'liq sinxron
    'poll_sec':        25,
    # Delta yoqilganda oraliq uzaytiriladi: o'zgarishni Realtime
    # darhol aytadi, polling faqat zaxira (`POLL_DELTA`)
    'poll_sec_delta':  60,
    'full_every_min':  10,
    # Delta da zaxira to'liq sinxron juda kam kerak (`FULL_SAFETY`)
    'full_safety_h':   6,
}
# Kuniga nechta HAQIQIY o'zgarish (o'zim yozganim + boshqa a'zolar)
CHANGES = {'15 daqiqa': 2, '30 daqiqa': 4, '1 soat': 6, '4 soat': 15, '8 soat': 25}
SESSIONS = [('15 daqiqa', 0.25), ('30 daqiqa', 0.5), ('1 soat', 1.0),
            ('4 soat', 4.0), ('8 soat', 8.0)]
USERS = [100, 500, 1000, 5000, 10000]


def probe_rt(mode='probe'):
    """Bitta tekshirgich so'rovining to'liq hajmi (so'rov + javob).

    `delta` rejimida tekshirgich — `sync_rev()`, ya'ni javob kattaroq
    (har guruh uchun bitta son).
    """
    body = A['rev_body'] if mode == 'delta' else A['probe_body']
    return A['req_hdr'] + A['resp_hdr'] + body


def full_rt():
    return A['req_hdr'] + A['resp_hdr'] + A['full_body']


def per_day(hours, changes, mode):
    """Bitta faol foydalanuvchining KUNLIK Supabase trafigi (bayt).

    mode: 'oldin'  — har 25 s da to'liq sinxron (PHASE 03.1 holati)
          'probe'  — tekshirgich + majburiy 10 daqiqalik to'liq sinxron
          'delta'  — tekshirgich + majburiy DELTA (03.3 TAKLIFI)
    """
    mins = hours * 60
    polls = mins * 60 / (A['poll_sec_delta'] if mode == 'delta' else A['poll_sec'])
    forced = mins / A['full_every_min']
    beats = mins * 60 / A['rt_beat_sec']
    auths = max(1, mins / A['auth_every_min'])

    d = {}
    # 1) ilova ochilishi — birinchi to'liq sinxron (har sessiyada bir marta)
    d['Birinchi yuklash (to‘liq sinxron)'] = full_rt()
    # 2) davriy sinxron
    if mode == 'oldin':
        # Hammasi baribir to'liq sinxron, shuning uchun «majburiy»
        # degan alohida qator yo'q (aks holda jadvalda bo'sh satr qolardi)
        d['Davriy sinxron'] = polls * full_rt()
    else:
        d['Davriy tekshirgich'] = polls * probe_rt(mode)
        if mode == 'probe':
            d['Majburiy to‘liq sinxron (har 10 daq)'] = forced * full_rt()
        else:
            # Delta: zaxira to'liq sinxron 10 daqiqada emas, 6 soatda
            d['Zaxira to‘liq sinxron (har %d soat)' % A['full_safety_h']] = (
                max(1, hours / A['full_safety_h']) * full_rt() if hours >= A['full_safety_h'] else 0)
    # 3) o'zgarishdan keyingi sinxron
    if mode == 'delta':
        # O'LCHANGAN: bitta o'zgargan qator ~514 B (rasmsiz). Bitta
        # amal odatda bir nechta qatorga tegadi (amaliyot + ulushlar),
        # shuning uchun uchga ko'paytirildi. Chek rasmi bu yerda YO'Q:
        # u alohida so'rov bilan olinishi kerak (`chek-reja.md`).
        d['O‘zgarishdan keyin (delta)'] = changes * (
            A['req_hdr'] + A['resp_hdr'] + 3 * A['delta_row'])
    else:
        d['O‘zgarishdan keyin (to‘liq sinxron)'] = changes * full_rt()
    # 4) realtime
    d['Realtime (ulanish + heartbeat + hodisa)'] = (
        A['rt_connect'] + beats * A['rt_beat'] + changes * A['rt_event'])
    # 5) auth
    d['Auth (token yangilash)'] = auths * A['auth_refresh']
    return d


def fmt(b):
    if b >= GB:  return '%.2f GB' % (b / GB)
    if b >= MB:  return '%.1f MB' % (b / MB)
    if b >= KB:  return '%.0f kB' % (b / KB)
    return '%.0f B' % b


out = []
w = out.append
w('# Trafik hisobi — PHASE 03.3')
w('')
w('> ⚠️ **Bu HISOB, o‘lchov emas.** O‘lchangan yagona raqam — bitta')
w('> foydalanuvchining to‘liq javobi (**720 kB**,')
w('> [`yuklama-oldin.md`](../phase03.2/yuklama-oldin.md)). Qolgani')
w('> ilovadagi kod va HTTP sarlavhalari asosidagi taxmin, va')
w('> **Supabase Free tarifining haqiqiy sig‘imi emas**.')
w('>')
w('> Hisob [`tools/trafik.py`](../../../tools/trafik.py) da — har bir')
w('> taxmin ochiq yozilgan va qayta hisoblash mumkin.')
w('')
w('## PHASE 03.2 dagi xato')
w('')
w('`solishtirish.md` da «oyiga ~0,45 GB» deb yozilgan edi. O‘sha')
w('hisobda **`FULL_EVERY = 600000`** — har **10 daqiqada** bajariladigan')
w('**majburiy** to‘liq sinxron — **hisobga olinmagan**. U esa eng katta')
w('qism bo‘lib chiqdi: 8 soatlik sessiyada 48 marta × 721 kB ≈ **34 MB**,')
w('ya‘ni kunlik trafikning ~95 %. To‘g‘ri raqam pastda.')
w('')
w('## Taxminlar')
w('')
w('| Nima | Qiymat | Qayerdan |')
w('|---|---:|---|')
w('| To‘liq javob tanasi | %s | **o‘lchangan** |' % fmt(A['full_body']))
w('| shundan chek rasmlari | %s | **o‘lchangan** |' % fmt(A['full_receipts']))
w('| Tekshirgich javobi | %s | `sync_probe()` → md5 |' % fmt(A['probe_body']))
w('| So‘rov sarlavhalari | %s | JWT ~700 B + apikey ~200 B + qolgani |' % fmt(A['req_hdr']))
w('| Javob sarlavhalari | %s | taxmin |' % fmt(A['resp_hdr']))
w('| Realtime ulanish | %s | taxmin |' % fmt(A['rt_connect']))
w('| Realtime heartbeat | %s / %d s | taxmin |' % (fmt(A['rt_beat']), A['rt_beat_sec']))
w('| Auth token yangilash | %s / %d daq | taxmin |' % (fmt(A['auth_refresh']), A['auth_every_min']))
w('| Sinxron oralig‘i | %d s | koddan (`POLL_BASE`) |' % A['poll_sec'])
w('| Sinxron oralig‘i — delta yoqilganda | %d s | koddan (`POLL_DELTA`) |' % A['poll_sec_delta'])
w('| Majburiy to‘liq sinxron | %d daq | koddan (`FULL_EVERY`) |' % A['full_every_min'])
w('| Zaxira to‘liq sinxron — delta yoqilganda | %d soat | koddan (`FULL_SAFETY`) |' % A['full_safety_h'])
w('')
w('**Ilovaning o‘zi** (HTML + JS + CSS, ~%s) **GitHub Pages** dan' % fmt(A['shell']))
w('keladi va Supabase trafigiga **kirmaydi** — shuning uchun pastdagi')
w('jadvallarda yo‘q. Kesh sababli u kuniga bir martadan ham kam.')
w('')
w('## Bitta foydalanuvchi — kunlik trafik')
w('')
w('`oldin` = PHASE 03.1 holati (har 25 s da to‘liq sinxron).')
w('`tekshirgich` = PHASE 03.2 (hozirgi kod).')
w('`delta` = PHASE 03.3 **taklifi**. Javob hajmlari endi **o‘lchangan**')
w('(`delta.md`): `sync_rev()` 58 B (bitta guruh), bitta o‘zgargan qator')
w('~514 B. Oraliq va zaxira sinxron davri — koddan. Hisobga **chek')
w('rasmlari kirmaydi**: ular alohida so‘rovga chiqarilishi kerak')
w('(`chek-reja.md`), hozircha esa to‘liq sinxron bilan keladi.')
w('')
w('| Kunlik foydalanish | O‘zgarish/kun | oldin | tekshirgich | delta (taklif) |')
w('|---|---:|---:|---:|---:|')
rows = {}
for name, hrs in SESSIONS:
    c = CHANGES[name]
    r = {m: sum(per_day(hrs, c, m).values()) for m in ('oldin', 'probe', 'delta')}
    rows[name] = (hrs, c, r)
    w('| %s | %d | %s | **%s** | **%s** |' % (name, c, fmt(r['oldin']), fmt(r['probe']), fmt(r['delta'])))
w('')
w('### 8 soatlik sessiyaning tarkibi')
w('')
w('| Qism | oldin | tekshirgich | delta (taklif) |')
w('|---|---:|---:|---:|')
d_old = per_day(8, CHANGES['8 soat'], 'oldin')
d_prb = per_day(8, CHANGES['8 soat'], 'probe')
d_dlt = per_day(8, CHANGES['8 soat'], 'delta')
for k in sorted(set(list(d_old) + list(d_prb) + list(d_dlt))):
    w('| %s | %s | %s | %s |' % (k, fmt(d_old.get(k, 0)), fmt(d_prb.get(k, 0)), fmt(d_dlt.get(k, 0))))
w('')
w('> Majburiy sinxron o‘zgarish bo‘lganda qayta sanaladi (`FULL_AT`')
w('> yangilanadi), shuning uchun yuqoridagi hisob uni **bir oz ortiq**')
w('> ko‘rsatadi. Ortiq ko‘rsatish — xavfsiz tomon.')
w('')
w('## Oylik trafik va N ta foydalanuvchi')
w('')
w('Oy = 30 kun. Supabase Free: **5 GB/oy**, Pro: **250 GB/oy**')
w('(narxlar **tasdiqlanmagan**, `ROADMAP.md` ga qarang).')
w('')
for mode, label in (('oldin', 'oldin (PHASE 03.1)'),
                    ('probe', 'tekshirgich (PHASE 03.2 — hozirgi kod)'),
                    ('delta', 'delta (PHASE 03.3 taklifi)')):
    w('### %s' % label)
    w('')
    w('| Kunlik foydalanish | Oyiga / foydalanuvchi | ' + ' | '.join(str(u) + ' ta' for u in USERS) + ' |')
    w('|---|---:|' + '---:|' * len(USERS))
    for name, hrs in SESSIONS:
        c = CHANGES[name]
        m = sum(per_day(hrs, c, mode).values()) * 30
        cells = []
        for u in USERS:
            tot = m * u
            mark = '✅' if tot <= 5 * GB else ('⚠️' if tot <= 250 * GB else '❌')
            cells.append(mark + ' ' + fmt(tot))
        w('| %s | **%s** | %s |' % (name, fmt(m), ' | '.join(cells)))
    w('')
    w('✅ Free (5 GB) ga sig‘adi · ⚠️ Pro (250 GB) kerak · ❌ Pro ham yetmaydi')
    w('')
w('## Nechta faol foydalanuvchi sig‘adi')
w('')
w('| Kunlik foydalanish | Free: oldin | tekshirgich | delta | Pro: oldin | tekshirgich | delta |')
w('|---|---:|---:|---:|---:|---:|---:|')
for name, hrs in SESSIONS:
    c = CHANGES[name]
    m = {k: sum(per_day(hrs, c, k).values()) * 30 for k in ('oldin', 'probe', 'delta')}
    w('| %s | %d | %d | **%d** | %d | %d | **%d** |' % (
        name,
        int(5 * GB / m['oldin']), int(5 * GB / m['probe']), int(5 * GB / m['delta']),
        int(250 * GB / m['oldin']), int(250 * GB / m['probe']), int(250 * GB / m['delta'])))
w('')
w('## Nima hisobga OLINMAGAN')
w('')
w('- Supabase ning o‘z ichki trafigi (PostgREST ↔ Postgres);')
w('- TLS va TCP ustamasi (paket sarlavhalari, qayta yuborishlar);')
w('- xato va qayta urinishlar (tarmoq uzilganda);')
w('- Storage trafigi — rasmlar hali `entries.receipt` da, ya‘ni')
w('  to‘liq javobning ichida;')
w('- bir foydalanuvchining **bir necha qurilmasi** — har biri alohida')
w('  sanaladi;')
w('- Realtime ning bir vaqtdagi ulanish chegarasi (Free: 200) — bu')
w('  trafik emas, **ulanish** chegarasi va 200 dan ko‘p ochiq ilovada')
w('  muammo bo‘ladi.')
io.open(sys.argv[1], 'w', encoding='utf-8').write('\n'.join(out) + '\n') if len(sys.argv) > 1 else sys.stdout.write('\n'.join(out) + '\n')
