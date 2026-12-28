"""Quita las nubes que quedan en el color del terreno: donde el satélite vio blanco, se pone el color típico de alrededor"""
import json, sys, pathlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation
R = pathlib.Path(__file__).parent.parent / 'recursos'; B = {c['id']: c['bio'] for c in json.load(open(R / 'circuitos.json'))}; L = []
for f in sorted((R / 'entorno').glob('*.webp')):
    k = f.stem; bio = B[k]; a = np.asarray(Image.open(f).convert('RGB')).astype(float); h = a.shape[0] // 2; q = []
    for i in (0, 1):
        p = a[i * h:(i + 1) * h]; m = (p.min(2) > 118) & (p.max(2) - p.min(2) < 34); q.append(m.mean())
    L.append((k, bio, *[round(100 * v) for v in q]))
    if bio in ('desierto', 'urbano', 'tropicalurbano') or k not in ('jp-motegi', 'jp-1962') or '--ver' in sys.argv: continue
    o = a.copy()
    for i in (0, 1):
        p = a[i * h:(i + 1) * h]; m = (p.min(2) > 104) & (p.max(2) - p.min(2) < 42); m = binary_dilation(m, iterations=3); v = ~m; w = gaussian_filter(v.astype(float), 22) + 1e-3; col = np.median(p[v], 0) if v.any() else np.array([70, 85, 55]); fill = np.stack([(gaussian_filter(p[..., c] * v, 22) + col[c] * 1e-3) / w for c in range(3)], -1); s = gaussian_filter(m.astype(float), 2.2)[..., None]; o[i * h:(i + 1) * h] = p * (1 - s) + fill * s
    Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(f, quality=80, method=6); print('corregido', k, q)
print([x for x in L if max(x[2:]) >= 5])
