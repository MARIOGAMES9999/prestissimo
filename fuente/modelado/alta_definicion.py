"""Paquete en alta definición de la versión instalada: cielos de 8192 px y suelos de 2048 px a partir de los originales de Poly Haven (CC0).
Uso: python3 alta_definicion.py <carpeta con tex/ y hdr/>. Los suelos toman el color de la textura normal del juego y le suman el detalle fino
del original, así que a media distancia se ven idénticos y solo cambia lo que hay cerca."""
import json, re, sys, pathlib
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
R = pathlib.Path(__file__).parent.parent / 'recursos'; D = pathlib.Path(sys.argv[1]); H = R / 'hd'; H.mkdir(exist_ok=True)
SUELO = {'g_grass': 'leafy_grass', 'g_dry': 'withered_grass', 'g_gravel': 'sandy_gravel', 'g_rock': 'rock_face_03', 'g_sand': 'aerial_sand', 'asphalt_d': 'asphalt_track'}
NORMAL = {'n_grass': 'leafy_grass', 'n_gravel': 'sandy_gravel', 'n_rock': 'rock_face_03', 'asphalt_n': 'asphalt_track'}
CIELO = {'dia': 'kloofendal_48d_partly_cloudy_puresky', 'tarde': 'rocky_ridge_puresky', 'lluvia': 'kloofendal_overcast_puresky', 'noche': 'kloppenheim_02_puresky', 'niebla': 'kloppenheim_01_puresky'}
def esc(a, n): # reescala teselable: se repite el borde antes de interpolar
    m = a.shape[0]; b = np.pad(a, ((8, 8), (8, 8), (0, 0)), mode='wrap'); f = n / m; im = [Image.fromarray(b[..., c].astype(np.float32), 'F').resize((round((m + 16) * f),) * 2, Image.BICUBIC if n > m else Image.LANCZOS) for c in range(3)]; q = round(8 * f); return np.stack([np.asarray(i)[q:q + n, q:q + n] for i in im], -1)
def suelo(k):
    nor = k in NORMAL; L = np.asarray(Image.open(R / f'{k}.webp').convert('RGB')).astype(np.float32); m = L.shape[0]; n = 1024 if m == 512 else 2048
    O = np.asarray(Image.open(D / 'tex' / f'{(NORMAL if nor else SUELO)[k]}_{"nor_gl" if nor else "diff"}.jpg').convert('RGB')).astype(np.float32); O = esc(O, n) if O.shape[0] != n else O; b = esc(O, m); g = np.clip(L.std((0, 1)) / np.maximum(b.std((0, 1)), 1), .5, 1.6)
    a = esc(L, n) + (O - esc(b, n)) * g; im = Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)); im.save(H / f'{k}.webp', quality=82, method=5); return k, im.size, (H / f'{k}.webp').stat().st_size // 1024, 'medias', L.mean((0, 1)).round(1).tolist(), np.clip(a, 0, 255).mean((0, 1)).round(1).tolist()
def cielo(k):
    d = (D / 'hdr' / f'{CIELO[k]}.hdr').read_bytes(); p = d.index(b'\n\n') + 2; q = d.index(b'\n', p); A, W = map(int, re.match(rb'-Y (\d+) \+X (\d+)', d[p:q]).groups()); p = q + 1; S = json.load(open(R / 'sky.json'))[k]; M, s = S['M'], S['S']; out = np.zeros((A // 2, W, 3), np.uint8); rn = np.random.default_rng(5)
    for y in range(A // 2):
        assert d[p] == 2 and d[p + 1] == 2; p += 4; ch = []
        for _ in range(4):
            fila = bytearray()
            while len(fila) < W:
                c = d[p]; p += 1
                if c > 128: fila += bytes([d[p]]) * (c - 128); p += 1
                else: fila += d[p:p + c]; p += c
            ch.append(np.frombuffer(bytes(fila), np.uint8))
        a = np.stack(ch[:3], -1).astype(np.float32) * np.ldexp(1.0, ch[3].astype(np.int32) - 136)[:, None]; v = np.log2(1 + np.clip(a, 0, M) * s) / np.log2(1 + M * s) + (rn.random((W, 1)) - .5) / 255; out[y] = (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)
    im = Image.fromarray(out); f = H / f'sky_{k}.jpg'; im.save(f, quality=86, subsampling=0, optimize=True); v = np.asarray(Image.open(R / f'sky_{k}.jpg').convert('RGB')).astype(float); w = np.asarray(im.resize((v.shape[1], v.shape[0]), Image.BOX)).astype(float); return k, im.size, f.stat().st_size // 1024, 'diferencia media con el actual', round(float(np.abs(v - w).mean()), 2)
if __name__ == '__main__':
    with ProcessPoolExecutor(3) as ex:
        for r in ex.map(suelo, [*SUELO, *NORMAL]): print(*r, flush=True)
        for r in ex.map(cielo, CIELO): print(*r, flush=True)
