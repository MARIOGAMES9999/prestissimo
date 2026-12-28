"""Mapas abiertos (OpenStreetMap a través de OpenFreeMap): descarga y lectura de teselas vectoriales."""
import json, math, os, pathlib, urllib.request, gzip, time, concurrent.futures as cf
import mapbox_vector_tile as mvt
D = pathlib.Path(__file__).parent; T = D / 'teselas'; Z = 14
def _plantilla(): # dirección de la versión vigente de los mapas
    f = D / 'plantilla.txt'
    if f.exists() and '{z}' in f.read_text(): return f.read_text()
    t = json.loads(urllib.request.urlopen(urllib.request.Request('https://tiles.openfreemap.org/planet', headers={'User-Agent': 'juego-aficionado/1.0'}), timeout=30).read())['tiles'][0]; f.write_text(t); return t
PLT = _plantilla()
def tesela(x, y, z=Z):
    f = T / f'{z}_{x}_{y}.pbf'
    if not f.exists():
        for k in range(5):
            try:
                b = urllib.request.urlopen(urllib.request.Request(PLT.format(z=z, x=x, y=y), headers={'User-Agent': 'juego-aficionado/1.0', 'Accept-Encoding': 'gzip'}), timeout=40).read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; f.write_bytes(b); break
            except urllib.error.HTTPError as e:
                if e.code in (404, 204): f.write_bytes(b''); break
                time.sleep(1.5 * (k + 1))
            except Exception: time.sleep(1.5 * (k + 1))
        else: raise SystemExit(f'no se puede bajar {z}/{x}/{y}')
    return f.read_bytes()
fx = lambda lo, z=Z: (lo + 180) / 360 * 2 ** z
fy = lambda la, z=Z: (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * 2 ** z
def capas(la0, lo0, bx, by, quiere, z=Z):
    """Objetos de las capas pedidas, ya en metros locales (x al este, y al norte). Cada tesela aporta sus propios trozos."""
    mx = 111320 * math.cos(math.radians(la0)); my = 110950
    X0, X1 = int(fx(lo0 + bx[0] / mx, z)), int(fx(lo0 + bx[1] / mx, z)); Y0, Y1 = int(fy(la0 + by[1] / my, z)), int(fy(la0 + by[0] / my, z)); ks = [(x, y) for x in range(X0, X1 + 1) for y in range(Y0, Y1 + 1)]
    with cf.ThreadPoolExecutor(6) as ex: B = list(ex.map(lambda k: tesela(*k, z), ks))
    for (tx, ty), b in zip(ks, B):
        if not b: continue
        n = 2 ** z
        def tr(c, E):
            lo = (tx + c[0] / E) / n * 360 - 180; la = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (ty + c[1] / E) / n)))); return ((lo - lo0) * mx, (la - la0) * my)
        J = mvt.decode(b, default_options={'y_coord_down': True})
        for capa in quiere:
            if capa not in J: continue
            E = J[capa]['extent']
            def rec(c): return tr(c, E) if isinstance(c[0], (int, float)) else [rec(q) for q in c]
            for f in J[capa]['features']:
                g = f['geometry']; yield capa, f['properties'], g['type'], rec(g['coordinates']), (tx, ty)
