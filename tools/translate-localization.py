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


def source_keys():
    source = (ROOT / 'src/index.html').read_text(encoding='utf-8')
    dictionary = source.split('var I18N = {', 1)[1].split('\n};', 1)[0]
    return {json.loads(key): json.loads(pair)[1] for key, pair in STRINGS.findall(dictionary)}


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    pending = path.with_suffix('.tmp')
    pending.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    pending.replace(path)


def translate(model_path, output, packet_number=None):
    import ctranslate2
    import sentencepiece

    tokenizer = sentencepiece.SentencePieceProcessor(model_file=str(model_path / 'sentencepiece.bpe.model'))
    engine = ctranslate2.Translator(str(model_path), device='cpu', compute_type='int8',
                                   intra_threads=min(os.cpu_count() or 1, 8))
    existing = json.loads((LOCALIZATION / 'catalog-04-13.json').read_text(encoding='utf-8'))
    covered = {locale['code']: set(existing['messages']) for locale in existing['locales']}
    keys = list(source_keys().items())
    if len(keys) != 1012:
        raise ValueError(f'Unexpected source key count: {len(keys)}')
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
    parser.add_argument('--packet', type=int, choices=range(1, 9))
    args = parser.parse_args()
    translate(args.model, args.output, args.packet)
