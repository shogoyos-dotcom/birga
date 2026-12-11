"""Prepare resumable translation drafts with a local M2M100 CTranslate2 model."""
import argparse
import json
import os
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
LOCALIZATION = ROOT / 'docs' / 'localization'
NEW_LOCALES = {
    'hi': 'hi', 'es': 'es', 'pt-BR': 'pt', 'id': 'id', 'ar': 'ar',
    'tr': 'tr', 'fr': 'fr', 'ur': 'ur', 'bn': 'bn', 'vi': 'vi',
    'de': 'de', 'ja': 'ja', 'ko': 'ko', 'zh-CN': 'zh', 'it': 'it',
    'th': 'th', 'fil': 'tl',
}
STRINGS = re.compile(r'^\s*("(?:[^"\\]|\\.)*"):\s*(\[\s*"(?:[^"\\]|\\.)*"\s*,\s*"(?:[^"\\]|\\.)*"\s*\])', re.M)
PROTECTED = re.compile(r'AllWallet|Supabase|SQLite|\b(?:UZS|USD|EUR|RUB|KZT|SHA-256|XLSX|CSV|PDF|FIFO|OCR|PIN|Android|Google Play)\b|\bDELETE\b|&[a-z]+;|\{[^{}]+\}|%[sd]')


def source_keys(locale='en'):
    source = (ROOT / 'src/index.html').read_text(encoding='utf-8')
    dictionary = source.split('var I18N = {', 1)[1].split('\n};', 1)[0]
    return {json.loads(key): json.loads(pair)[0 if locale == 'ru' else 1] for key, pair in STRINGS.findall(dictionary)}


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    pending = path.with_suffix('.tmp')
    pending.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    pending.replace(path)


def missing_packets():
    baseline = json.loads((LOCALIZATION / 'catalog-04-13.json').read_text(encoding='utf-8'))
    reviewed = json.loads((LOCALIZATION / 'reviewed-finance.json').read_text(encoding='utf-8'))
    covered = {locale: set(reviewed['keys']) | set(reviewed['terms']) for locale in NEW_LOCALES}
    for locale in baseline['locales']:
        covered[locale['code']].update(baseline['messages'])
    for number in range(1, 9):
        draft = json.loads((LOCALIZATION / 'drafts' / f'{number:02d}.json').read_text(encoding='utf-8'))
        for locale, rows in draft.items():
            covered[locale].update(rows)
    gaps = [(key, text, [locale for locale in NEW_LOCALES if key not in covered[locale]])
            for key, text in source_keys().items()]
    gaps = [row for row in gaps if row[2]]
    middle = (len(gaps) + 1) // 2
    packets = (gaps[:middle], gaps[middle:])
    if not all(100 <= len(packet) <= 200 for packet in packets):
        raise ValueError('Packets 09 and 10 must each have 100–200 source keys')
    return packets


def fill_missing(engine, tokenizer, output, packet_number):
    protected = re.compile(PROTECTED.pattern + r'|[0-9]+(?:[.,][0-9]+)*|[<>]')
    glossary = json.loads((LOCALIZATION / 'finance-glossary.json').read_text(encoding='utf-8'))
    russian = source_keys('ru')
    def acceptable(key, text, candidate):
        folded = candidate.casefold()
        return (candidate and folded not in (key.casefold(), text.casefold())
                and not re.search(r'[<>\uFFFD]|(?:[.!?]\s*){4,}|\b(.{3,20})\s+\1\s+\1\b', candidate)
                and sorted(protected.findall(candidate)) == sorted(protected.findall(text)))
    for number, packet in enumerate(missing_packets(), 9):
        if packet_number not in (None, number):
            continue
        path = output / f'{number:02d}.json'
        draft = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
        for locale, language in NEW_LOCALES.items():
            rows = draft.setdefault(locale, {})
            tag = f'__{language}__'
            aligned_terms = dict(zip(glossary['locales']['en'], glossary['locales'][locale], strict=True))
            for key, text, locales in packet:
                if locale not in locales:
                    continue
                if key in rows and not acceptable(key, text, rows[key]):
                    del rows[key]
                if key not in rows and text in aligned_terms:
                    rows[key] = aligned_terms[text]
            items = [(key, text) for key, text, locales in packet if locale in locales and key not in rows]
            for language_in, texts in [('en', source_keys()), ('ru', russian)]:
                batch = [(key, text) for key, text in items if key not in rows]
                if not batch:
                    break
                tokens = [[f'__{language_in}__', *tokenizer.encode(texts[key].replace('\uFFFD', '’'), out_type=str), '</s>']
                          for key, _ in batch]
                results = engine.translate_batch(tokens, target_prefix=[[tag]] * len(tokens),
                                                 beam_size=1, max_batch_size=32, max_decoding_length=220)
                for (key, text), result in zip(batch, results):
                    pieces = result.hypotheses[0]
                    candidate = tokenizer.decode(pieces[1:] if pieces[:1] == [tag] else pieces).strip()
                    if acceptable(key, text, candidate):
                        rows[key] = candidate
            save(path, draft)
            print(f'{path.name} {locale} {sum(key in rows for key, _ in items)}/{len(items)} drafts added', flush=True)


def translate(model_path, output, packet_number=None):
    import ctranslate2
    import sentencepiece

    tokenizer = sentencepiece.SentencePieceProcessor(model_file=str(model_path / 'sentencepiece.bpe.model'))
    engine = ctranslate2.Translator(str(model_path), device='cpu', compute_type='int8',
                                   intra_threads=min(os.cpu_count() or 1, 8))
    if packet_number is None or packet_number >= 9:
        fill_missing(engine, tokenizer, output, packet_number)
        return
    existing = json.loads((LOCALIZATION / 'catalog-04-13.json').read_text(encoding='utf-8'))
    covered = {locale['code']: set(existing['messages']) for locale in existing['locales']}
    keys = list(source_keys().items())
    if not keys:
        raise ValueError('The application dictionary is empty')
    for offset in range(0, len(keys), 128):
        if packet_number is not None and offset // 128 + 1 != packet_number:
            continue
        packet = keys[offset:offset + 128]
        path = output / f'{offset // 128 + 1:02d}.json'
        draft = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
        for locale, language in NEW_LOCALES.items():
            if locale in draft:
                continue
            eligible = [(key, val.replace('\uFFFD', '’')) for key, val in packet
                        if key not in covered.get(locale, set()) and val.strip()]
            tag = f'__{language}__'
            tokens = [['__en__', *tokenizer.encode(val, out_type=str), '</s>'] for _, val in eligible]
            hypotheses = engine.translate_batch(tokens, target_prefix=[[tag]] * len(tokens),
                                                beam_size=1, max_batch_size=32, max_decoding_length=260)
            translated = {}
            for (key, source), result in zip(eligible, hypotheses):
                pieces = result.hypotheses[0]
                candidate = tokenizer.decode(pieces[1:] if pieces[:1] == [tag] else pieces).strip()
                protected = sorted(PROTECTED.findall(source))
                if (candidate and candidate.casefold() not in (key.casefold(), source.casefold())
                        and not re.search(r'[<>\uFFFD]', candidate)
                        and sorted(PROTECTED.findall(candidate)) == protected):
                    translated[key] = candidate
            draft[locale] = translated
            save(path, draft)
            print(f'{path.name} {locale} {len(translated)}/{len(eligible)} machine drafts', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--packet', type=int, choices=range(1, 11))
    args = parser.parse_args()
    translate(args.model, args.output, args.packet)
