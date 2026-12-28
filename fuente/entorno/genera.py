"""Entorno real de cada circuito: edificios, bosques, agua, carreteras (OpenStreetMap, ODbL) y color del terreno (EOxCloudless 2016, CC BY 4.0).
Uso: genera.py [ids...]   Escribe recursos/entorno/<id>.json y <id>.webp"""
import io, pickle, sys
import numpy as np
from PIL import Image
from shapely.geometry import shape, box, Polygon, MultiPolygon, LineString, MultiLineString, Point
from shapely.ops import unary_union
from shapely.strtree import STRtree
from comun import *
SAL = D.parent / 'recursos' / 'entorno'; SAL.mkdir(exist_ok=True); R = pickle.load(open(D / 'circ.pkl', 'rb'))
ANCHO = {'motorway': 11, 'trunk': 9, 'primary': 9, 'secondary': 8, 'tertiary': 7, 'minor': 6, 'service': 4.5, 'raceway': 10, 'track': 3, 'path': 2, 'pier': 4, 'busway': 7, 'rail': 3}
def polis(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if g.geom_type in ('MultiPolygon', 'GeometryCollection'): return [q for p in g.geoms for q in polis(p)]
    return []
def lineas(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    if g.geom_type in ('MultiLineString', 'GeometryCollection'): return [q for p in g.geoms for q in lineas(p)]
    return []
def anillo(c, u=2, cierra=True): # medio metro de precisión, coordenadas relativas al punto anterior
    q = [(round(x * u), round(y * u)) for x, y in (list(c)[:-1] if cierra else list(c))]; o = [q[0][0], q[0][1]]; a = q[0]
    for p in q[1:]:
        if p != a: o += [p[0] - a[0], p[1] - a[1]]; a = p
    return o
def poli(p): return [anillo(p.exterior.coords)] + [anillo(h.coords) for h in p.interiors if Polygon(h).area > 60]
def sat(t, z, x0, x1, y0, y1, W, H): # recorte del satélite en metros locales
    import urllib.request
    la0, lo0 = t['lat'], t['lon']; mx = 111320 * math.cos(math.radians(la0)); my = 110950
    X0, X1 = int(fx(lo0 + x0 / mx, z)), int(fx(lo0 + x1 / mx, z)); Y0, Y1 = int(fy(la0 + y1 / my, z)), int(fy(la0 + y0 / my, z)); ks = [(x, y) for y in range(Y0, Y1 + 1) for x in range(X0, X1 + 1)]
    def baja(k):
        f = T / f's_{z}_{k[0]}_{k[1]}.jpg'
        if not f.exists():
            for q in range(6):
                try: f.write_bytes(urllib.request.urlopen(urllib.request.Request(f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{k[1]}/{k[0]}.jpg', headers={'User-Agent': 'juego-aficionado/1.0'}), timeout=40).read()); break
                except Exception as e: time.sleep(1 + q)
            else: return Image.new('RGB', (256, 256), (90, 100, 70))
        return Image.open(f).convert('RGB')
    with cf.ThreadPoolExecutor(6) as ex: L = list(ex.map(baja, ks))
    A = Image.new('RGB', ((X1 - X0 + 1) * 256, (Y1 - Y0 + 1) * 256))
    for (x, y), im in zip(ks, L): A.paste(im, ((x - X0) * 256, (y - Y0) * 256))
    a = np.asarray(A).astype(float); from scipy.ndimage import map_coordinates
    u = lo0 + np.linspace(x0, x1, W) / mx; v = la0 + np.linspace(y1, y0, H) / my; px = (np.array([fx(q, z) for q in u]) - X0) * 256 - .5; py = (np.array([fy(q, z) for q in v]) - Y0) * 256 - .5; gy, gx = np.meshgrid(py, px, indexing='ij')
    return np.stack([map_coordinates(a[..., k], [gy, gx], order=1, mode='nearest') for k in range(3)], -1)
def hace(k):
    t = R[k]; la0, lo0 = t['lat'], t['lon']; mx = 111320 * math.cos(math.radians(la0)); my = 110950; bx, by = t['bx'], t['by']; zona = box(bx[0], by[0], bx[1], by[1]); pista = Polygon(zip(t['X'], t['Y'])).exterior; via = pista.buffer(9)
    cap = {}; usos = []; n = 2 ** Z
    def caja(tx, ty): # límites de la tesela en metros locales
        lo = [q / n * 360 - 180 for q in (tx, tx + 1)]; la = [math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * q / n)))) for q in (ty + 1, ty)]; return box((lo[0] - lo0) * mx, (la[0] - la0) * my, (lo[1] - lo0) * mx, (la[1] - la0) * my)
    cj = {}
    for capa, p, ti, c, tz in capas(la0, lo0, bx, by, ['building', 'landcover', 'landuse', 'water', 'transportation', 'aeroway']):
        g = shape({'type': ti, 'coordinates': c}); cl = p.get('class'); g = g if g.is_valid else g.buffer(0); g = g.intersection(cj.setdefault(tz, caja(*tz)))
        if g.is_empty: continue
        if capa == 'landuse' and cl != 'pitch': usos.append((cl, g)); continue
        if capa == 'transportation' and p.get('brunnel') == 'tunnel': continue
        cap.setdefault(capa if capa in ('building', 'transportation', 'aeroway') else f'{capa}:{cl}', []).append((p, g))
    U = lambda *ks: unary_union([g.buffer(.4) for q in ks for _, g in cap.get(q, [])]).intersection(zona) if any(q in cap for q in ks) else Polygon()
    o = {'id': k}
    agua = [(p.get('class'), g) for q in cap if q.startswith('water:') and 'swimming' not in q for p, g in cap[q]]; A = []
    for cl in sorted({a for a, _ in agua}): 
        for g in polis(unary_union([g.buffer(.4) for a, g in agua if a == cl]).intersection(zona).simplify(1.2)):
            if g.area > 220: A.append([{'ocean': 0, 'river': 1}.get(cl, 2), poli(g), [poli(q) for q in polis(g.buffer(22).simplify(5).intersection(zona))]])
    o['agua'] = A; AG = unary_union([Polygon()] + [g for _, g in agua])
    B = U('landcover:wood').difference(AG).simplify(2.5); o['bosque'] = [poli(g) for g in polis(B) if g.area > 250]
    o['campo'] = [poli(g) for g in polis(U('landcover:farmland').simplify(4)) if g.area > 2500]
    o['parque'] = [poli(g) for g in polis(unary_union([g.buffer(.4) for q in cap if q == 'landcover:grass' for p, g in cap[q] if p.get('subclass') in ('park', 'garden', 'golf_course', 'recreation_ground', 'village_green')]).intersection(zona).simplify(2)) if g.area > 400] if 'landcover:grass' in cap else []
    o['deporte'] = [poli(g) for g in polis(U('landuse:pitch').simplify(.8)) if g.area > 180]
    # carreteras y pistas auxiliares: fuera de la calzada del circuito
    V = {}
    for p, g in cap.get('transportation', []) + [({'class': 'aero_' + str(p.get('class'))}, g) for p, g in cap.get('aeroway', [])]:
        cl = (p.get('class') or '').replace('_construction', ''); w = {'aero_runway': 40, 'aero_taxiway': 18}.get(cl) or ANCHO.get(cl)
        if not w: 
            if g.geom_type.endswith('Polygon') and cl.startswith('aero') or cl == 'path' and g.geom_type.endswith('Polygon'): V.setdefault('zona', []).append(g)
            continue
        if g.geom_type.endswith('Polygon'): V.setdefault('zona', []).append(g); continue
        if p.get('ramp') and w > 6: w = 6
        V.setdefault((w, 1 if cl == 'raceway' else 2 if cl == 'rail' else 0, p.get('brunnel') == 'bridge'), []).append(g)
    L = []
    for q, gs in V.items():
        if q == 'zona': continue
        g = unary_union(gs).intersection(zona); g = g.difference(via) if q[1] == 1 else g; from shapely.ops import linemerge
        g = linemerge(g) if g.geom_type == 'MultiLineString' else g
        for l in lineas(g.simplify(.8)):
            if l.length > (14 if q[0] > 3 else 30): L.append([q[0], q[1], anillo(l.coords, cierra=False)])
    o['vias'] = L; o['plazas'] = [poli(g) for g in polis(unary_union(V.get('zona', [Polygon()])).intersection(zona).simplify(1)) if g.area > 120]
    # edificios
    IX = STRtree([g for _, g in usos]) if usos else None; E = []; ciudad = t['street']
    for p, g in cap.get('building', []):
        h = float(p.get('render_height') or 5); h0 = float(p.get('render_min_height') or 0)
        if h0 > 3 and h - h0 < 6: continue
        for q in polis(g.intersection(zona)):
            q = q.simplify(.7)
            if q.is_empty or q.geom_type != 'Polygon' or q.area < 34: continue
            if q.interiors: q = Polygon(q.exterior, [r for r in q.interiors if Polygon(r).area > 120])
            c = q.representative_point(); us = next((usos[i][0] for i in IX.query(c) if usos[i][1].contains(c)), None) if IX else None; d = pista.distance(q)
            if d < 8: continue
            E.append([q, h, {'residential': 1, 'suburb': 1, 'neighbourhood': 1, 'quarter': 1, 'industrial': 2, 'garages': 2, 'railway': 2, 'commercial': 3, 'retail': 3, 'stadium': 4, 'school': 5, 'hospital': 5, 'university': 5}.get(us, 0), d])
    # tribunas: edificios alargados, pegados a la pista y paralelos a ella
    XY = np.stack([t['X'], t['Y']], 1); NN = len(XY); TG = np.roll(XY, -2, 0) - np.roll(XY, 2, 0); TG /= np.hypot(*TG.T)[:, None]; G = []; QU = []
    for e in E:
        q, h, us, d = e
        if d > 75 or h > 30: QU.append(e); continue
        c = np.array(q.minimum_rotated_rectangle.exterior.coords[:4]); v1, v2 = c[1] - c[0], c[2] - c[1]; l1, l2 = np.hypot(*v1), np.hypot(*v2); la, an, v = (l1, l2, v1) if l1 > l2 else (l2, l1, v2); m = c.mean(0); i = int(np.argmin(((XY - m) ** 2).sum(1))); co = abs(np.dot(v / la, TG[i]))
        nrm = np.array([-TG[i][1], TG[i][0]]); lado = 0 if np.dot(m - XY[i], nrm) > 0 else 1
        if la >= 26 and la / an >= 2.1 and an <= 40 and co > .93: G.append([round(i / NN, 5), lado, round(la), round(an), round(abs(np.dot(m - XY[i], nrm)) - an / 2, 1), round(q.area / (la * an), 2)] + poli(q)); e.append(len(G))
        QU.append(e)
    o['trib'] = G; E = QU
    tot = len(E); E.sort(key=lambda e: e[3] - min(400, e[0].area ** .5 * 3 + e[1] * 6)); tope = 2600 if ciudad else 2000; E = E[:tope]; o['edif'] = [[round(e[1] * 2), e[2]] + poli(e[0]) for e in E if len(e) < 5]
    s = json.dumps(o, separators=(',', ':')); (SAL / f'{k}.json').write_text(s)
    # color del terreno: arriba, lo cercano; abajo, 64 km hasta el horizonte
    if (SAL / f'{k}.webp').exists() and '--sat' not in sys.argv: print(k, 'edif', len(o['edif']), 'tribunas', len(G), len(s) // 1024, 'KB', flush=True); return
    c1 = sat(t, 14, bx[0], bx[1], by[0], by[1], 384, 384); c2 = sat(t, 10, -32000, 32000, -32000, 32000, 384, 384); im = Image.fromarray(np.vstack([c1, c2]).clip(0, 255).astype(np.uint8)); im.save(SAL / f'{k}.webp', quality=78, method=6)
    print(f"{k:12s} edif {len(E)}/{tot} bosque {len(o['bosque'])} ({B.area / 1e6:.2f} km²) agua {len(A)} vías {len(L)} campo {len(o['campo'])} plazas {len(o['plazas'])} json {len(s) // 1024} KB gz {len(gzip.compress(s.encode())) // 1024} KB img {(SAL / f'{k}.webp').stat().st_size // 1024} KB", flush=True)
if __name__ == '__main__':
    for k in [a for a in sys.argv[1:] if a[0] != '-'] or R: hace(k)
