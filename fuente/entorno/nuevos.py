"""Los trece circuitos de MotoGP que faltaban: mismo tratamiento que los demás (relieve real, sentido de giro y línea de meta)"""
import sys, json, pickle, math, base64, zlib, re
import numpy as np
SOLO = sys.argv[1:]
sys.argv = ['circ.py', 'origen', '/dev/null']
src = open('circ.py').read(); src = src[:src.index("with cf.ThreadPoolExecutor(4) as ex:\n    for k,r")]; exec(src)
B = pickle.load(open('bucles.pkl', 'rb')); from trazados import N
# sentido (1 horario), y dónde está la meta: cerca de qué punto del dibujo termina la recta de meta (metros locales) y cuánto falta desde la meta
SENT = {'th-2014': 1, 'br-goiania': 1, 'fr-bugatti': 1, 'hu-balaton': 0, 'cz-1987': 1, 'nl-assen': 1, 'de-sachsen': 0, 'es-aragon': 0, 'it-misano': 1, 'jp-motegi': 1, 'id-mandalika': 1, 'au-phillip': 0, 'es-valencia': 0}
FIN = {} # fracción (x, y) del recuadro donde está la primera curva
M1 = {'th-2014': (.0, .19, 330), 'br-goiania': (.02, .80, 430), 'fr-bugatti': (.06, .62, 260), 'hu-balaton': (.13, .29, 330), 'cz-1987': (.0, .37, 330), 'nl-assen': (.88, 1., 250), 'de-sachsen': (.74, .94, 330), 'es-aragon': (.66, .52, 330), 'it-misano': (.43, .25, 250), 'jp-motegi': (.0, .88, 330), 'id-mandalika': (.93, 1., 340), 'au-phillip': (.40, .32, 420), 'es-valencia': (1., .64, 330)}
FICHA = {'th-2014': ('Chang International Circuit', 'Buriram', 'TH', 12, 'tropical', None, 'rwb'), 'br-goiania': ('Autódromo Ayrton Senna', 'Goiânia', 'BR', 12, 'tropical', None, 'gy'), 'fr-bugatti': ('Circuit Bugatti', 'Le Mans', 'FR', 12.5, 'bosque', None, 'bw'), 'hu-balaton': ('Balaton Park Circuit', 'Balatonfőkajár', 'HU', 12.5, 'pradera', None, 'rwg'), 'cz-1987': ('Automotodrom Brno', 'Brno', 'CZ', 14.5, 'bosque', None, 'bw'), 'nl-assen': ('TT Circuit Assen', 'Assen', 'NL', 13, 'pradera', None, 'bw'), 'de-sachsen': ('Sachsenring', 'Hohenstein-Ernstthal', 'DE', 12, 'bosque', None, 'gw'), 'es-aragon': ('MotorLand Aragón', 'Alcañiz, Teruel', 'ES', 14, 'seco', None, 'ry'), 'it-misano': ('Misano World Circuit Marco Simoncelli', 'Misano Adriatico', 'IT', 13, 'mediterraneo', None, 'bw'), 'jp-motegi': ('Mobility Resort Motegi', 'Motegi', 'JP', 14, 'bosque', None, 'rw'), 'id-mandalika': ('Pertamina Mandalika Circuit', 'Lombok', 'ID', 14.5, 'tropical', .3, 'rw'), 'au-phillip': ('Phillip Island Circuit', 'Victoria', 'AU', 13, 'pradera', .3, 'bw'), 'es-valencia': ('Circuit Ricardo Tormo', 'Cheste, Valencia', 'ES', 12.5, 'mediterraneo', None, 'oy')}
C = json.load(open('../recursos/circuitos.json')); OUT_ = pickle.load(open('circ.pkl', 'rb'))
def enc(a): a = np.asarray(np.round(a), dtype=np.int64); d = np.diff(np.concatenate([[0], a])); assert abs(d).max() < 32767; return ((d.astype(np.int16).astype(np.int32) << 1) ^ (d.astype(np.int32) >> 31)).astype(np.uint16)
from PIL import Image, ImageDraw
im = Image.new('RGB', (5 * 420, 3 * 420), 'white'); dr = ImageDraw.Draw(im)
for q, (k, P) in enumerate(B.items()):
    if SOLO and k not in SOLO: continue
    if k == 'es-valencia': fr = (P - P.min(0)) / np.ptp(P, axis=0); P = P[~((fr[:, 0] > .07) & (fr[:, 0] < .30) & (fr[:, 1] < .17) & (fr[:, 1] < fr[:, 0] * .75))] # la recta, sin el quiebro de la salida de boxes
    la, lo, Lr = N[k]; mx = 111320 * math.cos(math.radians(la)); ar = sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(len(P)))
    if (ar < 0) != bool(SENT[k]): P = P[::-1]
    # meta: punto de la pista más próximo a la primera curva, y desde ahí hacia atrás
    lo_, hi = P.min(0), P.max(0); e = max(hi - lo_); f = M1[k]; v = P - np.array([lo_[0] + f[0] * (hi[0] - lo_[0]), lo_[1] + f[1] * (hi[1] - lo_[1])]); i = int(np.argmin((v ** 2).sum(1))); d = 0; Q = P[i].copy()
    while d < f[2]: j = (i - 1) % len(P); s = np.linalg.norm(P[j] - P[i]); Q = P[i] + (P[j] - P[i]) * min(1, (f[2] - d) / max(s, 1e-6)); d += s; i = j
    START[k] = (la + Q[1] / 110950, lo + Q[0] / mx); T[k] = dict(c=[(la + y / 110950, lo + x / mx) for x, y in P]); OSM.add(k)
    k, r = proc(k); OUT_[k] = r; r['far'] = np.maximum(r['far'], -12); r['g'] = np.maximum(r['g'], -6); r['h'] = np.asarray(r['h']); X, Y = r['X'], r['Y']; ox, oy = q % 5 * 420, q // 5 * 420; ee = 380 / max(np.ptp(X), np.ptp(Y)); z = lambda x, y: (ox + 20 + (x - X.min()) * ee, oy + 400 - (y - Y.min()) * ee); dr.line([z(*c) for c in zip(np.r_[X, X[:1]], np.r_[Y, Y[:1]])], fill=(60, 60, 60), width=3); dr.line([z(*c) for c in zip(X[:40], Y[:40])], fill=(220, 0, 0), width=5); c = z(X[0], Y[0]); dr.ellipse([c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6], fill=(0, 0, 220)); dr.text((ox + 4, oy + 4), k, fill='black')
    m = FICHA[k]; ny, nx = r['g'].shape; p = [enc(r['X'] * 10), enc(r['Y'] * 10), enc((r['h'] - r['h'].min()) * 20), enc((r['g'].ravel() - r['h'].min()) * 5), enc((r['far'].ravel() - r['h'].min()) * 2)]; raw = np.concatenate(p); b = (raw & 255).astype(np.uint8).tobytes() + (raw >> 8).astype(np.uint8).tobytes(); co = zlib.compressobj(9, zlib.DEFLATED, -15)
    o = dict(id=k, name=m[0], loc=m[1], cc=m[2], h0=round(float(r['h'].min()), 1), w=m[3], bio=m[4], water=m[5], kerb=m[6], street=False, lat=round(float(r['lat']), 3), n=len(X), L=round(float(r['L']), 1), nx=nx, ny=ny, bx=[round(float(v), 1) for v in r['bx']], by=[round(float(v), 1) for v in r['by']], lab=[], d=base64.b64encode(co.compress(b) + co.flush()).decode()); C = [c for c in C if c['id'] != k] + [o]
json.dump(C, open('../recursos/circuitos.json', 'w'), ensure_ascii=False, separators=(',', ':')); pickle.dump(OUT_, open('circ.pkl', 'wb')); im.save('nuevos.png'); print(len(C), 'circuitos')
