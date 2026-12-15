"""Inspect packaged native ELF LOAD alignment and report archive size."""
import argparse
import os
import re
import struct
import zipfile

PAGE = 16384


def loads(binary):
    if binary[:4] != b'\x7fELF' or binary[5] not in (1, 2):
        raise ValueError('invalid ELF')
    order = '<' if binary[5] == 1 else '>'
    if binary[4] == 2:
        offset, = struct.unpack_from(order + 'Q', binary, 32)
        step, count = struct.unpack_from(order + 'HH', binary, 54)
        fmt = order + 'IIQQQQQQ'
        indices = (2, 3, 7)
    elif binary[4] == 1:
        offset, = struct.unpack_from(order + 'I', binary, 28)
        step, count = struct.unpack_from(order + 'HH', binary, 42)
        fmt = order + 'IIIIIIII'
        indices = (1, 2, 7)
    else:
        raise ValueError('invalid ELF class')
    segments = (struct.unpack_from(fmt, binary, offset + i * step) for i in range(count))
    return [tuple(segment[i] for i in indices) for segment in segments if segment[0] == 1]


def inspect(path):
    arm64 = False
    passed = True
    totals = {'native': 0, 'ocr': 0, 'dex': 0, 'other': 0}
    with zipfile.ZipFile(path) as archive:
        for entry in archive.infolist():
            name = entry.filename
            bucket = 'native' if name.endswith('.so') else 'ocr' if '/ocr/' in name else 'dex' if name.endswith('.dex') else 'other'
            totals[bucket] += entry.compress_size
            if bucket != 'native':
                continue
            arm64 |= '/arm64-v8a/' in '/' + name
            segments = loads(archive.read(entry))
            aligned = bool(segments) and all(a >= PAGE and offset % PAGE == address % PAGE for offset, address, a in segments)
            passed &= aligned
            print(f'{name} ELF {"PASS" if aligned else "FAIL"} {[a for _, _, a in segments]}')
        configs = [name for name in archive.namelist() if name.endswith('assets/public/config.js')]
        if len(configs) != 1:
            raise ValueError('expected one isolated config.js')
        for language in ('eng', 'rus', 'uzb', 'uzb_cyrl'):
            model = configs[0].replace('config.js', f'ocr/tessdata/{language}.traineddata')
            with archive.open(model) as stream:
                if stream.read(2) != bytes((31, 139)):
                    raise ValueError('invalid OCR model: ' + model)
        config = archive.read(configs[0]).decode('utf-8')
        for key in ('apiUrl', 'anonKey'):
            if not re.search(r'\b' + key + r':\s*""', config):
                raise ValueError('expected isolated configuration')
    print(f'{path}: {os.path.getsize(path)} bytes, ZIP payload {totals}, ARM64 {"present" if arm64 else "missing"}')
    return passed and arm64


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('archives', nargs='+')
    args = parser.parse_args()
    results = [inspect(path) for path in args.archives]
    raise SystemExit(0 if all(results) else 1)
