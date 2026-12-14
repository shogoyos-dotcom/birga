"""Check the F.4 release's bound guides with pypdf, PDFium and Pillow.
Pass an output directory to save rendered spreads for human/visual inspection.
"""
from pathlib import Path
import re
import sys
import pypdfium2 as pdfium
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1] / 'docs/user-guide'
locales = ['fr', 'bn', 'vi', 'de', 'ja', 'ko', 'zh-CN']
destinations = {f'/chapter-{i:02}' for i in range(1, 42)}
all_files = list((root / 'pdf').glob('AllWallet-User-Guide-*.pdf'))
assert len(all_files) >= 17
out = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if out:
    out.mkdir(parents=True, exist_ok=True)
for file in sorted(all_files):
    code = file.stem.split('Guide-')[-1]
    reader = PdfReader(file)
    links = [a.get_object() for page in reader.pages for a in page.get('/Annots', [])
             if a.get_object().get('/Subtype') == '/Link']
    assert len(links) >= 41 and all(abs(float(p.mediabox.width)-595) < 2 and
        abs(float(p.mediabox.height)-842) < 2 for p in reader.pages), code
    if code not in [s.upper() for s in locales]:
        continue
    assert {str(link['/Dest']) for link in links} == destinations, code
    targets = {key: reader.get_destination_page_number(d) for key, d in reader.named_destinations.items()}
    assert destinations <= targets.keys()
    assert all(2 <= targets[k] < len(reader.pages) for k in destinations)
    doc = pdfium.PdfDocument(file)
    texts = []
    for i, page in enumerate(doc):
        bitmap = page.render(scale=1.25).to_pil()
        assert bitmap.convert('L').getextrema()[0] < 150, (code, i)
        if out and i in {1, targets['/chapter-18'], targets['/chapter-37']}:
            bitmap.save(out / f'pdf-{code}-{i+1}.png')
        text = page.get_textpage().get_text_bounded()
        texts.append(re.sub(r'\s+', '', text))
        if i:
            # Remove the page number band. No text should spill into the outer 6 mm.
            ink = bitmap.convert('L').point(lambda v: 255 if v < 190 else 0)
            box = ink.crop((0, 0, ink.width, ink.height-28)).getbbox()
            assert box and min(box[0], box[1], ink.width-box[2], ink.height-box[3]) >= 20, (code, i, box)
    assert '0.5.15' in texts[0], code
    for n in range(1,42):
        assert f'{n:02}.' in texts[targets[f'/chapter-{n:02}']], (code, n)
    if code in {'JA','KO','ZH-CN'}:
        source = (root / (code.lower().replace('zh-cn','zh-CN')+'.md')).read_text(encoding='utf-8')
        body = ''.join(texts[2:])
        chars = lambda s: re.findall(r'[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]', s)
        assert chars(body) == chars(source[source.index('## 01.'):]), code+' CJK text mismatch'
    print(code, len(texts), 'pages, 41 chapter targets, A4 and margins OK')
