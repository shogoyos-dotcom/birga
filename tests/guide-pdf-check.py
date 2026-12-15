"""Render the manifest PDFs and compare the current edition with its sources.

Dependencies: pypdf, pypdfium2, pdfplumber and Pillow. An optional output
directory receives all pages of the current edition for visual inspection.
"""
import json
from pathlib import Path
import re
import sys
import unicodedata

import pdfplumber
import pypdfium2 as pdfium
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1] / 'docs/user-guide'
manifest = json.loads((root / 'locales.json').read_text(encoding='utf-8'))
release = json.loads(Path(__file__).with_name('upgrade-release.json').read_text(encoding='utf-8'))
current = set(release['guides'])
assert len(set(manifest)) == len(manifest) == 20 and current <= set(manifest)
assert {f.name for f in (root/'pdf').glob('AllWallet-User-Guide-*.pdf')} == {
    f'AllWallet-User-Guide-{lang.upper()}.pdf' for lang in manifest}
destinations = {f'/chapter-{i:02}' for i in range(1, 42)}
out = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if out:
    out.mkdir(parents=True, exist_ok=True)


def compact(text):
    return re.sub(r'\s+', '', unicodedata.normalize('NFKC', text))


def shaped_text(page, glyphs, rtl):
    # Chromium maps joined glyphs to logical clusters using ActualText.
    lines = []
    start = None
    pos = 0
    for args, op in page.get_contents().operations:
        if op == b'Tm':
            # Use consecutive text runs. Two columns can have the same y
            # coordinate on different links, including wrapped Bengali titles.
            y = round(float(args[-1]))
            if not lines or lines[-1][0] != y:
                lines.append((y, []))
        if op == b'Tf':
            font = page['/Resources']['/Font'][args[0]]
            assert font['/Subtype'] == '/Type0' and font['/Encoding'] == '/Identity-H'
        if op == b'BDC' and '/ActualText' in args[1]:
            assert start is None
            start, replacement = pos, args[1]['/ActualText']
        if op in (b'Tj', b'TJ'):
            for s in (args if op == b'Tj' else args[0]):
                if not isinstance(s, (str, bytes)):
                    continue
                raw = s if isinstance(s, bytes) else s.original_bytes
                assert len(raw) % 2 == 0
                end = pos + len(raw)//2
                if start is None:
                    lines[-1][1].extend(g['text'] for g in glyphs[pos:end])
                pos = end
        if op == b'EMC' and start is not None:
            assert pos > start
            lines[-1][1].append(replacement)
            start = None
    assert start is None and pos == len(glyphs), (pos, len(glyphs))
    # The page counter is the last printed line on each body page.
    _, footer = lines.pop()
    assert re.fullmatch(r'\d+/\d+', compact(''.join(footer)))
    return ''.join(''.join(reversed(line) if rtl else line) for _, line in lines)


def rtl_reference(text):
    # Compare against the PDF's visual sequence after reversing each RTL
    # line. Latin and numeric islands were printed left-to-right.
    pattern = (r'[+\u2212-]?\d+(?:[.,:/-]\d+|[ \u00a0\u202f]\d{3})*'
               r'(?:[ \u00a0\u202f](?:UZS|USD|EUR|RUB|KZT))?%?|[A-Za-z]+(?:[.-][A-Za-z0-9]+)*(?: [A-Za-z]+(?:[.-][A-Za-z0-9]+)*)*')
    return compact(re.sub(pattern, lambda token: token[0][::-1], text))


def current_text(file, reader, code):
    pages = []
    with pdfplumber.open(file) as pdf:
        for page, layout in zip(reader.pages[1:], pdf.pages[1:], strict=True):
            for item in page['/Resources']['/Font'].values():
                font = item.get_object()
                # Chromium also embeds CJK glyphs directly as Type 3 drawing programs.
                if code in {'ja','ko','zh-CN'} and font['/Subtype']=='/Type3':
                    glyphs = font['/CharProcs']
                    names = {n for n in font['/Encoding']['/Differences'] if isinstance(n,str)}
                    assert names and names <= glyphs.keys() and font['/ToUnicode'].get_data(), code
                    assert all(glyphs[name].get_data().strip() for name in names), code
                    continue
                if '/DescendantFonts' in font:
                    font = font['/DescendantFonts'][0].get_object()
                assert any(f'/FontFile{x}' in font['/FontDescriptor'] for x in ['', '2', '3']), code
            # Devanagari clusters (for example में) use ActualText too.
            # Simple glyph extraction loses vowel marks or inserts NULs.
            if code in {'th','ar','ur','bn','hi'}:
                pages.append(compact(shaped_text(page, layout.chars, code in {'ar','ur'})))
                continue
            raw = page.extract_text()
            pages.append(compact(re.sub(r'\d+\s*/\s*\d+\s*$', '', raw)))
    return pages


count = latest = 0
for code in manifest:
    file = root/'pdf'/f'AllWallet-User-Guide-{code.upper()}.pdf'
    source = (root/(code+'.md')).read_text(encoding='utf-8')
    # A Korean particle can follow the version without a space.
    edition = re.search(r'(?<![\d.])\d+\.\d+\.\d+(?!\d|\.\d)', source.split('## 01.')[0])[0]
    titles = re.findall(r'^## (\d\d\. .+)$', source, re.M)
    assert [title[:2] for title in titles] == [f'{n:02}' for n in range(1,42)], code
    reader = PdfReader(file)
    links = [a.get_object() for a in reader.pages[1]['/Annots'] if a.get_object()['/Subtype']=='/Link']
    assert len(links)==41 and {str(link['/Dest']) for link in links} == destinations, code
    targets = {key:reader.get_destination_page_number(reader.named_destinations[key]) for key in destinations}
    assert all(2 <= n < len(reader.pages) for n in targets.values()), code
    texts = []
    with pdfium.PdfDocument(file) as doc:
        for i, page in enumerate(doc):
            width,height = page.get_size()
            assert abs(width-595)<2 and abs(height-842)<2, (code,i)
            image = page.render(scale=1.25).to_pil()
            gray = image.convert('L')
            assert gray.getextrema()[0]<150, (code,i)
            if i:
                ink = gray.point(lambda v:255 if v<190 else 0)
                box = ink.crop((0,0,ink.width,ink.height-28)).getbbox()
                assert box and min(box[0],box[1],ink.width-box[2],ink.height-box[3])>=20, (code,i,box)
            if out and code in current:
                image.save(out/f'pdf-{code.upper()}-{i+1}.png')
            texts.append(compact(page.get_textpage().get_text_bounded()))
    count += len(texts)
    assert edition in texts[0], (code,edition)
    for n in range(1,42):
        number = f'.{n:02}' if code in {'ar','ur'} else f'{n:02}.'
        assert number in texts[targets[f'/chapter-{n:02}']], (code,n)
    body = source[source.index('## 01.'):].replace('## ','').replace('**','')
    if code in {'ja','ko','zh-CN'}:
        chars = lambda s:re.findall(r'[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]',s)
        assert chars(''.join(texts[2:]))==chars(body), code
    if code in current or code not in {'uz','ru','en'}:
        if code in current:
            assert edition==release['target']['version'], code
        reference = rtl_reference if code in {'ar','ur'} else compact
        contents,*pages = current_text(file,reader,code)
        for n,title in enumerate(titles,1):
            assert reference(title) in contents, (code,'index',n)
            assert reference(title) in pages[targets[f'/chapter-{n:02}']-2], (code,'heading',n)
        assert ''.join(pages)==reference(body), code+' PDF body does not match Markdown'
        if code in current:
            latest += len(texts)
    print(code,edition,len(texts),'A4 pages and 41 targets OK')
print('PASS',len(manifest),'locales,',41*len(manifest),'links,',count,'pages rendered,',latest,'new edition pages checked')
