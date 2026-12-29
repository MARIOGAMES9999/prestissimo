#!/usr/bin/env python3
"""Añade traducciones escritas a mano: python3 idiomas/junta.py archivo.json   con {"texto": ["inglés", "francés"]} o {"texto": null} si no se traduce"""
import json, pathlib, re, sys
D = pathlib.Path(__file__).parent; en, fr, no = (json.loads((D / f).read_text()) if (D / f).exists() else v for f, v in (('en.json', {}), ('fr.json', {}), ('sin.json', []))); no = set(no); H = lambda s: sorted(re.sub(r'\|ord', '', x) for x in re.findall(r'\{\d+(?:\|ord)?\}', s)); mal = 0
def fino(t): t = re.sub(r' ([:;!?»%])', '\u00a0\\1', t.replace('\u202f', '\u00a0')); return t.replace('« ', '«\u00a0')
for k, v in json.loads(pathlib.Path(sys.argv[1]).read_text()).items():
    if v is None: no.add(k); en.pop(k, 0); fr.pop(k, 0); continue
    for q in v:
        if H(q) != H(k): mal += 1; print('huecos distintos:', k, '→', q)
        if (k[:1] == ' ') != (q[:1] == ' ') or (k[-1:] == ' ') != (q[-1:] == ' '): mal += 1; print('espacios distintos:', k, '→', q)
    en[k], fr[k] = v[0], fino(v[1]); no.discard(k)
for f, o in (('en.json', en), ('fr.json', fr), ('sin.json', sorted(no))): (D / f).write_text(json.dumps(o, ensure_ascii=False, indent=0))
print(len(en), 'textos traducidos,', len(no), 'que no se traducen,', mal, 'problemas')
