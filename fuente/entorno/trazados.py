"""Trazados nuevos a partir de las pistas dibujadas en OpenStreetMap"""
import sys, pickle, collections
import numpy as np
from shapely.geometry import shape, LineString, MultiLineString, box
from shapely.ops import unary_union, linemerge
from comun import *
N = {'th-2014': (14.9585, 103.0850, 4554), 'br-goiania': (-16.7180, -49.1930, 3835), 'fr-bugatti': (47.9530, 0.2090, 4185), 'hu-balaton': (47.0160, 18.2060, 4075), 'cz-1987': (49.2036, 16.4500, 5403), 'nl-assen': (52.9600, 6.5230, 4542), 'de-sachsen': (50.7910, 12.6890, 3671), 'es-aragon': (41.0790, -0.2060, 5078), 'it-misano': (43.9620, 12.6840, 4226), 'jp-motegi': (36.5320, 140.2270, 4801), 'id-mandalika': (-8.8960, 116.3050, 4310), 'au-phillip': (-38.5030, 145.2340, 4448), 'es-valencia': (39.4860, -0.6290, 4005)}
def red(la, lo, m=1700):
    L = []
    for capa, p, ti, c, tz in capas(la, lo, [-m, m], [-m, m], ['transportation', 'transportation_name']):
        if capa == 'transportation' and p.get('class') == 'raceway' and 'LineString' in ti: # cada tesela, recortada a su cuadro: si no, los márgenes duplican tramos
            n = 2 ** Z; mx = 111320 * math.cos(math.radians(la)); lon = [q / n * 360 - 180 for q in (tz[0], tz[0] + 1)]; lat = [math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * q / n)))) for q in (tz[1] + 1, tz[1])]; g = shape({'type': ti, 'coordinates': c}).intersection(box((lon[0] - lo) * mx, (lat[0] - la) * 110950, (lon[1] - lo) * mx, (lat[1] - la) * 110950)); g = MultiLineString([q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'LineString']) if not g.is_empty else g
            if not g.is_empty: L.append((g, p))
    return L
if __name__ == '__main__':
    from PIL import Image, ImageDraw
    T = Image.new('RGB', (7 * 420, 2 * 420), 'white'); d = ImageDraw.Draw(T); O = {}
    for n, (k, (la, lo, Lr)) in enumerate(N.items()):
        L = red(la, lo); O[k] = L; ox, oy = (n % 7) * 420, (n // 7) * 420
        P = np.array([c for g, _ in L for l in (g.geoms if g.geom_type.startswith('Multi') else [g]) for c in l.coords]) if L else np.zeros((1, 2)); lo_, hi = P.min(0), P.max(0); e = 400 / max(hi - lo_ + 1)
        for i, (g, p) in enumerate(L):
            for l in (g.geoms if g.geom_type.startswith('Multi') else [g]): d.line([(ox + 10 + (x - lo_[0]) * e, oy + 410 - (y - lo_[1]) * e) for x, y in l.coords], fill=[(200, 0, 0), (0, 90, 200), (0, 140, 0), (160, 0, 160), (200, 120, 0)][i % 5], width=2)
        d.text((ox + 5, oy + 5), f'{k} {len(L)} {[round(v) for v in (*lo_, *hi)]}', fill='black'); print(k, len(L), round(sum(g.length for g, _ in L)), [round(v) for v in (*lo_, *hi)])
    T.save('traz.png')

def bucles(L, Lr, tol=.05):
    """ciclos suaves de la red cuya longitud se acerca a la oficial"""
    U = unary_union([g for g, _ in L]); S = [l for l in (U.geoms if hasattr(U, 'geoms') else [U]) if l.length > .5]; nudos = []; 
    def nudo(p):
        for i, q in enumerate(nudos):
            if (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < 3 ** 2: return i
        nudos.append(p); return len(nudos) - 1
    A = collections.defaultdict(list); E = []
    for l in S:
        c = np.array(l.coords); a, b = nudo(tuple(c[0])), nudo(tuple(c[-1]))
        if a == b and l.length < 30: continue
        k = len(E); E.append((c, l.length)); A[a].append((k, b, 1)); A[b].append((k, a, -1))
    dire = lambda c, s: (lambda q: (lambda d: d / (np.linalg.norm(d) + 1e-9))(q[min(len(q) - 1, max(1, int(np.searchsorted(np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))], 8))))] - q[0]))(c if s > 0 else c[::-1]); fin = lambda c, s: -dire(c, -s); mejor = []; import sys as _s; _s.setrecursionlimit(9000)
    for a0 in list(A):
        for k0, b0, s0 in A[a0]:
            pila = [(b0, [(k0, s0)], E[k0][1], {k0})]; n = 0
            while pila and n < 60000:
                n += 1; u, cam, lon, us = pila.pop(); d1 = fin(E[cam[-1][0]][0], cam[-1][1])
                if u == a0:
                    if abs(lon / Lr - 1) < tol and dire(E[k0][0], s0) @ d1 > .5: mejor.append((abs(lon - Lr), lon, cam))
                    continue
                for k, v, s in A[u]:
                    if k in us or lon + E[k][1] > Lr * (1 + tol) or dire(E[k][0], s) @ d1 < .35: continue
                    pila.append((v, cam + [(k, s)], lon + E[k][1], us | {k}))
        if len(mejor) > 400: break
    if not mejor: return None
    mejor.sort(key=lambda m: m[0]); V = []; vis = set()
    for _, lon, cam in mejor:
        q = frozenset(k for k, _ in cam)
        if q in vis: continue
        vis.add(q); P = np.concatenate([E[k][0][::s][:-1] for k, s in cam]); V.append((lon, P))
        if len(V) >= 3: break
    return V
if __name__ == '__main__' and 'bucles' in sys.argv:
    T = Image.new('RGB', (5 * 520, 3 * 520), 'white'); d = ImageDraw.Draw(T); R = {}
    for n, k in enumerate(N):
        la, lo, Lr = N[k]; V = bucles(O[k], Lr); ox, oy = (n % 5) * 520, (n // 5) * 520
        if not V: print(k, 'sin bucle'); continue
        lon, P = V[0]; ar = sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(len(P))) / 2; R[k] = P; lo_, hi = P.min(0), P.max(0); e = 480 / max(hi - lo_); q = lambda x, y: (ox + 20 + (x - lo_[0]) * e, oy + 500 - (y - lo_[1]) * e)
        for g, _ in O[k]:
            for l in (g.geoms if g.geom_type.startswith('Multi') else [g]): d.line([q(*c) for c in l.coords], fill=(190, 190, 190), width=1)
        d.line([q(*c) for c in np.vstack([P, P[:1]])], fill=(200, 0, 0), width=3); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        for m in range(0, int(lon), 250):
            i = np.searchsorted(s, m); c = q(*P[min(i, len(P) - 1)]); d.ellipse([c[0] - 3, c[1] - 3, c[0] + 3, c[1] + 3], fill=(0, 0, 200)); d.text((c[0] + 4, c[1] - 5), str(m), fill=(0, 0, 160))
        d.text((ox + 5, oy + 5), f"{k} {lon:.0f}/{Lr} {'ANTI' if ar > 0 else 'HORARIO'} alt {[round(v[0]) for v in V]}", fill='black'); print(k, round(lon), Lr, 'antihorario' if ar > 0 else 'horario', [round(v[0]) for v in V], len(P))
    T.save('traz.png'); pickle.dump(R, open(D / 'bucles.pkl', 'wb'))
