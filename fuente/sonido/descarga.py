"""Baja a crudo/ las 49 grabaciones originales desde el conjunto de datos abierto (autoría y licencias: licencias/sonidos.md)
IDS: número en freesound.org -> (parte, fila) en huggingface.co/datasets/benjamin-paine/freesound-laion-640k"""
import json, os, time, urllib.parse, urllib.request
IDS = {428191: ('train', 106676), 1928: ('train', 229731), 1929: ('train', 267769), 1930: ('train', 13599), 14828: ('train', 242387), 14830: ('test', 24251), 14832: ('train', 197611), 17610: ('test', 38132), 33191: ('train', 400719), 43483: ('train', 388450), 43484: ('test', 49967), 71738: ('train', 84765), 73690: ('test', 38062), 73748: ('test', 22277), 98210: ('train', 250021), 98212: ('train', 420698), 112075: ('train', 178907), 121655: ('train', 349925), 121658: ('train', 33365), 162499: ('train', 353027), 168128: ('train', 432544), 173931: ('train', 235318), 191194: ('train', 8357), 205502: ('train', 218358), 205508: ('train', 181935), 221568: ('train', 43876), 254216: ('train', 251174), 273334: ('train', 289562), 325098: ('train', 230490), 325431: ('test', 19228), 346299: ('train', 128720), 350672: ('train', 243638), 350674: ('train', 200973), 383470: ('train', 369744), 385933: ('train', 67023), 385934: ('train', 268816), 385935: ('train', 209324), 385936: ('train', 241737), 385937: ('train', 99153), 385939: ('train', 251817), 385940: ('test', 19467), 411817: ('test', 13640), 415276: ('train', 25159), 434048: ('test', 36717), 457733: ('train', 336915), 486427: ('train', 143488), 564373: ('train', 282857), 585215: ('train', 379655), 625572: ('train', 115955)}
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'crudo'); os.makedirs(D, exist_ok=True)
for i, (s, g) in IDS.items():
    f = os.path.join(D, f'{i}.flac')
    if os.path.exists(f) and os.path.getsize(f) > 2000: continue
    u = 'https://datasets-server.huggingface.co/rows?' + urllib.parse.urlencode(dict(dataset='benjamin-paine/freesound-laion-640k', config='default', split=s, offset=g, length=1))
    for t in range(5):
        try:
            q = json.load(urllib.request.urlopen(u, timeout=60))['rows'][0]['row']; assert q['freesound_id'] == i; urllib.request.urlretrieve(q['audio'][0]['src'], f); print(i, q['title']); break
        except Exception as e: print(i, 'reintento', e); time.sleep(5 + 5 * t)
