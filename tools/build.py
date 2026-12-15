#!/usr/bin/env python3
"""Birga Hamyon — build.

    python3 tools/build.py            # ildizga yig'adi
    python3 tools/build.py --check    # yig'ilgani manba bilan mos keladimi (CI)

Manba: `src/index.html` va `src/sw.js` (ular bitta faylda yoziladi,
avvalgidek). Natija — ildizda:

    index.html          qat'iy CSP bilan, inline skriptsiz
    app.<hash>.js       butun JavaScript
    app.<hash>.css      butun CSS
    sw.js               SHELL ro'yxati versiyalangan fayllar bilan

NEGA VERSIYALI NOM: `index.html` «avval tarmoq», qolgani «avval kesh»
bilan beriladi. Agar JS nomi o'zgarmasa, yangi HTML eski JS bilan
juftlashib qolishi mumkin edi. Nom hash bilan bo'lgani uchun bunday
juftlik UMUMAN bo'lmaydi: yangi HTML faqat o'z JS ini so'raydi.
"""
import hashlib, io, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_HTML = os.path.join(ROOT, 'src', 'index.html')
SRC_SW = os.path.join(ROOT, 'src', 'sw.js')

CSP = ("default-src 'self'; "
       "script-src 'self' https://cdn.jsdelivr.net; "
       "style-src 'self' https://fonts.googleapis.com; "
       "font-src 'self' data: https://fonts.gstatic.com; "
       "img-src 'self' data: blob: https:; "
       "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cbu.uz; "
       "media-src 'none'; object-src 'none'; frame-src 'none'; "
       "worker-src 'self'; manifest-src 'self'; "
       "base-uri 'none'; form-action 'self'")


def build():
    src = io.open(SRC_HTML, encoding='utf-8').read()

    styles = re.findall(r'<style[^>]*>(.*?)</style>', src, re.S)
    scripts = re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', src, re.S)
    if not styles or not scripts:
        raise SystemExit('src/index.html da inline style/script topilmadi')

    css = '\n'.join(s.strip('\n') for s in styles) + '\n'
    js = '\n;\n'.join(s.strip('\n') for s in scripts) + '\n'
    with io.open(os.path.join(ROOT, 'docs/localization/catalog-04-13.json'), encoding='utf-8') as catalog_file:
        catalog = json.load(catalog_file)
    with io.open(os.path.join(ROOT, 'docs/localization/finance-glossary.json'), encoding='utf-8') as terms_file:
        glossary = json.load(terms_file)
    with io.open(os.path.join(ROOT, 'docs/localization/reviewed-finance.json'), encoding='utf-8') as reviewed_file:
        reviewed = json.load(reviewed_file)
    catalog['reviewed'] = {}
    for locale, translations in reviewed['locales'].items():
        terms = dict(zip(glossary['terms'], glossary['locales'][locale], strict=True))
        strings = {key: terms[term] for key, term in reviewed['terms'].items()}
        strings.update(zip(reviewed['keys'], translations, strict=True))
        catalog['reviewed'][locale] = strings
    drafts = {}
    draft_dir = os.path.join(ROOT, 'docs', 'localization', 'drafts')
    for filename in sorted(os.listdir(draft_dir)):
        if not re.fullmatch(r'[0-9]{2}\.json', filename):
            continue
        with io.open(os.path.join(draft_dir, filename), encoding='utf-8') as draft_file:
            for locale, rows in json.load(draft_file).items():
                drafts.setdefault(locale, {}).update(rows)
    locale_assets = {}
    catalog['draftAssets'] = {}
    with io.open(os.path.join(ROOT, 'docs/localization/ui-g.json'), encoding='utf-8') as extra:
        extensions = json.load(extra)
    catalog['digests'] = {}
    for locale, rows in drafts.items():
        # Identical, complete and digest-bound payload for preview, PWA and native.
        core = next((i for i, item in enumerate(catalog['locales']) if item['code'] == locale), None)
        base = {k: v[core] for k, v in catalog['messages'].items()} if core is not None else {}
        rows = {**base, **rows, **catalog['reviewed'][locale],
                **{k: row[locale] for k, row in extensions.items()}}
        body = json.dumps(rows, ensure_ascii=False, separators=(',', ':'))
        catalog['digests'][locale] = hashlib.sha256(body.encode('utf-8')).hexdigest()
        digest = catalog['digests'][locale][:10]
        name = f'locale-{locale}.{digest}.json'
        locale_assets[name] = body
        catalog['draftAssets'][locale] = name
    js = 'window.ALLWALLET_LOCALE_CATALOG = ' + json.dumps(catalog, ensure_ascii=False) + ';\n' + js
    guides = {}
    guide_dir = os.path.join(ROOT, 'docs', 'user-guide')
    with io.open(os.path.join(guide_dir, 'locales.json'), encoding='utf-8') as guide_manifest:
        supported_guides = json.load(guide_manifest)
    for locale in supported_guides:
        path = os.path.join(guide_dir, locale + '.md')
        with io.open(path, encoding='utf-8') as guide_file:
            chapters = re.findall(r'^## (.+)\n([\s\S]*?)(?=^## |\Z)', guide_file.read(), re.M)
        if [title.split('.')[0] for title, _ in chapters] != [f'{n:02d}' for n in range(1, 42)]:
            raise SystemExit(f'The {locale} AllWallet guide must have 41 consecutive chapters.')
        guides[locale] = chapters
    js = 'window.ALLWALLET_GUIDES = ' + json.dumps(guides, ensure_ascii=False) + ';\n' + js

    # `style="…"` → `data-sv="…"`: CSP dan `style-src 'unsafe-inline'` ni
    # olib tashlash uchun. Ilovadagi `applyStyles()` qiymatni CSSOM orqali
    # (`el.style.cssText`) qo'yadi — u CSP bilan to'silmaydi va inline
    # style BILAN AYNAN bir xil ishlaydi (kaskad, specificity o'zgarmaydi).
    # Shuning uchun yuzlab joydagi ko'rinish o'zgarmaydi.
    js = js.replace(' style="', ' data-sv="')

    # Hash — IKKALASIDAN: biri o'zgarsa ikkalasining nomi ham yangilanadi,
    # ya'ni HTML/CSS/JS doim bitta to'plam bo'lib qoladi.
    h = hashlib.sha256((css + '\0' + js).encode('utf-8')).hexdigest()[:10]
    js_name, css_name = 'app.%s.js' % h, 'app.%s.css' % h

    # Versiya markeri: ishlayotgan JS o'z HTML i bilan birmi?
    js = ("/* Birga Hamyon — yig'ilgan fayl. MANBASI: src/index.html\n"
          "   Qo'lda tahrirlamang: `python3 tools/build.py` qayta yozadi. */\n"
          "window.BIRGA_BUILD = '%s';\n" % h) + js

    out = src
    # inline <style> → bitta tashqi fayl (birinchisining o'rniga)
    first = True
    def style_sub(m):
        nonlocal first
        if first:
            first = False
            return '<link rel="stylesheet" href="%s">' % css_name
        return ''
    out = re.sub(r'<style[^>]*>.*?</style>', style_sub, out, flags=re.S)

    firstj = True
    def script_sub(m):
        nonlocal firstj
        if firstj:
            firstj = False
            return '<script src="%s"></script>' % js_name
        return ''
    out = re.sub(r'<script(?![^>]*\bsrc=)[^>]*>.*?</script>', script_sub, out, flags=re.S)

    out = out.replace(' style="', ' data-sv="')
    # qat'iy CSP
    out = re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">',
                 '<meta http-equiv="Content-Security-Policy" content="%s">' % CSP, out)
    # The active worker can verify a future shell before returning it to a client.
    out = out.replace('<title>', '<meta name="allwallet-locales" content="' + ' '.join(sorted(locale_assets)) + '">\n<title>', 1)
    # build markeri HTML tomonda ham
    out = out.replace('<title>', '<meta name="birga-build" content="%s">\n<title>' % h, 1)

    sw = io.open(SRC_SW, encoding='utf-8').read()
    sw = re.sub(r"const CACHE = '[^']*';", "const CACHE = 'birga-%s';" % h, sw)
    shell = ("const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',\n"
             "  './%s', './%s',\n"
             "  './icon-192.png', './icon-512.png', './icon-180.png', './allwallet-180.png', './allwallet-192.png', './allwallet-512.png', './allwallet-maskable.png'];" % (js_name, css_name))
    shell = shell[:-2] + ', ' + ', '.join(repr('./' + name) for name in sorted(locale_assets)) + '];'
    sw = re.sub(r"const SHELL = \[[^\]]*\];", shell, sw, flags=re.S)
    sw = ("// Birga Hamyon — yig'ilgan fayl. MANBASI: src/sw.js\n"
          "// Qo'lda tahrirlamang: `python3 tools/build.py` qayta yozadi.\n") + sw

    return {'index.html': out, js_name: js, css_name: css, 'sw.js': sw, **locale_assets}, h, js_name, css_name


def current():
    got = {}
    for f in os.listdir(ROOT):
        if re.fullmatch(r'(app\.[0-9a-f]{10}\.(js|css)|locale-[a-zA-Z-]+\.[0-9a-f]{10}\.json)', f) or f in ('index.html', 'sw.js'):
            got[f] = io.open(os.path.join(ROOT, f), encoding='utf-8').read()
    return got


# ---- Android (Capacitor) uchun dist/ ----------------------------------
# Android ilovasiga FAQAT ZARUR fayllar joylashtiriladi (PHASE 04):
# yig'ilgan HTML/JS/CSS, `config.js`, manifest va ikonkalar.
# `sw.js` NUSXALANMAYDI: Capacitor da ilova `https://localhost` dan
# ochiladi va oflayn ishlash WebView ning o'zida, service worker esa
# faqat PWA uchun kerak — Androidda u ortiqcha qatlam bo'lib,
# yangilanish mantig'ini chalkashtiradi.
DIST_EXTRA = ['config.js', 'manifest.webmanifest',
              'icon-192.png', 'icon-512.png', 'icon-180.png', 'allwallet-180.png', 'allwallet-192.png', 'allwallet-512.png', 'allwallet-maskable.png']


def write_dist(want, js_name, css_name, debug=False):
    import shutil
    dist = os.path.join(ROOT, 'dist')
    if os.path.isdir(dist):
        shutil.rmtree(dist)
    os.makedirs(dist)
    keep = ['index.html', js_name, css_name] + [name for name in want if name.startswith('locale-')]
    for f in keep:
        io.open(os.path.join(dist, f), 'w', encoding='utf-8').write(want[f])
    for f in DIST_EXTRA:
        src = os.path.join(ROOT, f)
        # SINOV BUILD I PRODUCTION BAZASIGA ULANMAYDI (PHASE 04):
        # `--debug` bilan `config.debug.js` `config.js` o'rniga
        # qo'yiladi. Unda backend sozlanmagan.
        if f == 'config.js' and debug:
            dbg = os.path.join(ROOT, 'config.debug.js')
            if os.path.exists(dbg):
                shutil.copy2(dbg, os.path.join(dist, 'config.js'))
                print('  (debug) config.js <- config.debug.js')
                continue
            raise SystemExit('config.debug.js topilmadi — sinov build i '
                             'production kaliti bilan yig‘ilib ketmasin')
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(dist, f))
    # Smart Check uses the bundled, on-device OCR runtime and language models.
    shutil.copytree(os.path.join(ROOT, 'ocr'), os.path.join(dist, 'ocr'))
    # Service worker ro'yxatdan o'tmasin: Androidda `sw.js` yo'q,
    # shuning uchun registratsiya baribir yiqilardi — lekin xatoni
    # konsolga chiqarmaslik uchun bo'sh fayl ham qoldirilmaydi.
    names = sorted(os.path.relpath(os.path.join(root, f), dist)
                   for root, _, files in os.walk(dist) for f in files)
    total = sum(os.path.getsize(os.path.join(dist, f)) for f in names)
    print('dist/ (Android uchun): %d fayl, %d bayt' % (len(names), total))
    for f in names:
        print('  %-24s %8d bayt' % (f, os.path.getsize(os.path.join(dist, f))))


def main():
    want, h, js_name, css_name = build()
    check = '--check' in sys.argv
    have = current()

    if check:
        extra = sorted(set(have) - set(want))
        missing = sorted(set(want) - set(have))
        diff = sorted(k for k in want if k in have and have[k] != want[k])
        if extra or missing or diff:
            print('YIG‘ILGAN FAYLLAR MANBAGA MOS EMAS')
            if missing: print('  yetishmaydi:', ', '.join(missing))
            if extra:   print('  ortiqcha:   ', ', '.join(extra))
            if diff:    print('  farq qiladi:', ', '.join(diff))
            print('  Tuzatish: python3 tools/build.py')
            sys.exit(1)
        print('Build mos: %s (%s, %s)' % (h, js_name, css_name))
        return

    for f in sorted(set(have) - set(want)):          # eski versiyalarni olib tashlaymiz
        os.remove(os.path.join(ROOT, f))
        print('o‘chirildi:', f)
    for f, body in want.items():
        io.open(os.path.join(ROOT, f), 'w', encoding='utf-8').write(body)
    print('yig‘ildi: %s' % h)
    for f in sorted(want):
        print('  %-24s %8d bayt' % (f, len(want[f].encode('utf-8'))))
    if '--dist' in sys.argv:
        write_dist(want, js_name, css_name, debug='--debug' in sys.argv)


main()
