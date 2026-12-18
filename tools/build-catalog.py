#!/usr/bin/env python3
"""Builds the en_US .po and .mo files from the .pot and tools/en_US.py.

Usage: python3 tools/build-catalog.py   (fails if a string has no translation)
"""
import importlib.util
import os
import re
import struct
import sys

sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG = os.path.join(ROOT, 'languages')


def unquote(s):
    return re.sub(r'\\(.)', lambda m: {'n': '\n', 't': '\t'}.get(m[1], m[1]), s)


def quote(s):
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n') + '"'


def read_pot():
    entries = []
    with open(os.path.join(LANG, 'smi-studio.pot'), encoding='utf-8') as handle:
        for block in handle.read().split('\n\n'):
            fields = dict(re.findall(r'^(msgctxt|msgid) "(.*)"$', block, re.M))
            if fields.get('msgid'):
                refs = re.search(r'^#: (.*)$', block, re.M)
                entries.append((
                    unquote(fields['msgctxt']) if 'msgctxt' in fields else None,
                    unquote(fields['msgid']),
                    refs[1] if refs else '',
                ))
    return entries


def write_mo(messages, path):
    keys = sorted(messages, key=lambda k: k.encode('utf-8'))
    ids, strs, offsets = b'', b'', []
    for key in keys:
        k, v = key.encode('utf-8'), messages[key].encode('utf-8')
        offsets.append((len(k), len(ids), len(v), len(strs)))
        ids += k + b'\0'
        strs += v + b'\0'
    count = len(keys)
    key_start = 28 + 16 * count
    value_start = key_start + len(ids)
    out = struct.pack('<7I', 0x950412de, 0, count, 28, 28 + 8 * count, 0, 0)
    out += b''.join(struct.pack('<2I', length, key_start + at) for length, at, _, _ in offsets)
    out += b''.join(struct.pack('<2I', length, value_start + at) for _, _, length, at in offsets)
    with open(path, 'wb') as handle:
        handle.write(out + ids + strs)


def main():
    spec = importlib.util.spec_from_file_location('en_US', os.path.join(ROOT, 'tools', 'en_US.py'))
    module = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    spec.loader.exec_module(module)
    dictionary = module.T

    entries = read_pot()
    missing = [msgid for _, msgid, _ in entries if msgid not in dictionary]
    if missing:
        print('MISSING translations:', *map(repr, missing), sep='\n  ')
        sys.exit(1)

    header = 'Content-Type: text/plain; charset=UTF-8\nLanguage: en_US\n'
    po = ['msgid ""', 'msgstr ""', '"Content-Type: text/plain; charset=UTF-8\\n"', '"Language: en_US\\n"', '']
    messages = {'': header}
    for context, msgid, refs in entries:
        po.append('#: ' + refs)
        if context:
            po.append('msgctxt ' + quote(context))
        po += ['msgid ' + quote(msgid), 'msgstr ' + quote(dictionary[msgid]), '']
        messages[(context + '\x04' if context else '') + msgid] = dictionary[msgid]

    with open(os.path.join(LANG, 'smi-studio-en_US.po'), 'w', encoding='utf-8') as handle:
        handle.write('\n'.join(po))
    write_mo(messages, os.path.join(LANG, 'smi-studio-en_US.mo'))

    print(f'Wrote {len(entries)} translations')


if __name__ == '__main__':
    main()
