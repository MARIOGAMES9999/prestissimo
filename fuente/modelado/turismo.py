"""Coches con carrocería cerrada. Cada ficha describe el volumen con curvas: anchura por alturas, perfil superior, planta del morro y de la zaga y habitáculo; las lunas, tomas, faros y pasos de rueda se vacían de verdad.
Partes: P pintura · V lunas · N interior de huecos · K plástico y carbono · M metal · F luz delantera · R luz trasera · L cristal de faro · I interior · A asientos · J jaula"""
import sys, time, json
from nucleo import *
from scipy.interpolate import RectBivariateSpline
from fichas import FICHAS
def elipseP(cx, cy, a, b, n=20): return [(cx + a * math.cos(t), cy + b * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
def simP(P): return [(-x, y) for x, y in P][::-1]
def monta(id, lod=0, prueba=False):
    S = FICHAS[id]; LIGERO[0] = lod; h = [.008, .016][lod] * (1.6 if prueba else 1); nq = lambda a, b: b if lod else a; W, a, b, R0 = S['W'], S['a'], S['b'], S['R']; zf, zr = S['zf'], S['zr']; R = {k: [] for k in 'PVNKMFRLIAJ'}
    st = sorted(S['anchos'], key=lambda e: e[0]); An = RectBivariateSpline([e[0] for e in st], S['Y'], np.array([e[1] for e in st]) * W, kx=3, ky=3, s=0); y0, y1, z0, z1 = S['Y'][0], S['Y'][-1], st[0][0], st[-1][0]
    ancho = lambda y, z: An.ev(np.clip(z, z0, z1), np.clip(y, y0, y1)).astype(F); T = curva(S['alto']); G = curva(S['techo']); gw = curva(S['hab']); rf = curva(S['proaY']); rr = curva(S['popaY']); belt = S['cint']; zc1, zc0 = S['techo'][0][0] - .02, min(p[0] for p in S['techo']) + .02; pend = lambda f, z: np.sqrt(1 + ((f(z + .01) - f(z - .01)) / .02) ** 2); Ra = R0 + S.get('arco', .045); ym = S.get('bajo', .13)
    def cuerpo(x, y, z):
        ax = np.abs(x); u = np.minimum(ax / W, 1.1); s = (ax - ancho(y, z)) * .97
        for zw in (a, -b): r = np.sqrt((z - zw) ** 2 + (y - R0) ** 2); s = s - S.get('aleta', .012) * np.exp(-((r - Ra - .02) / .06) ** 2) * (y > R0 * .4)
        t = y - T(z) + S.get('corona', .05) * u ** 2.4
        for bx, bw, bh, ba, bb in S.get('bultos', []): t = t - bh * np.exp(-((ax - bx) / bw) ** 2) * np.clip((z - ba) / .25, 0, 1) * np.clip((bb - z) / .25, 0, 1)
        t = t / pend(T, z); f = (z - (zf - S['proa'][0] * u ** S['proa'][1] + rf(y))) * .86; e = ((zr + S['popa'][0] * u ** S['popa'][1] - rr(y)) - z) * .9
        return inter(inter(inter(inter(s, t, S.get('hombro', .085)), f, .06), e, .05), ym - y, .035)
    def cab(x, y, z, o=0): # habitáculo
        ax = np.abs(x); s = (ax - (gw(z) - (y - belt) * S['tum'] - .12 * np.maximum(y - belt, 0) ** 2)) * .92; t = (y - G(z) + .035 * (ax / .7) ** 2) / pend(G, z); return np.maximum(np.maximum(inter(s + o, t + o, .06), belt - .2 - y), np.maximum(z - zc1, zc0 - z))
    fuera = lambda x, y, z: une(cuerpo(x, y, z), cab(x, y, z), S.get('union', .03))
    paso = lambda x, y, z: np.minimum(*[np.maximum(np.sqrt((z - zw) ** 2 + (y - R0) ** 2) - Ra, S.get('xpaso', W - .36) - np.abs(x)) for zw in (a, -b)])
    LUN = [('l', redondea(P, .03, 4), 0) for P in S['lunas']] + [('f', redondea(S['parabrisas'][0], .05, 4), S['parabrisas'][1]), ('t', redondea(S['luneta'][0], .05, 4), S['luneta'][1])]
    def luna(q, x, y, z, m=0): k, P, zz = q; return np.maximum(poligono(z, y, P), .28 - np.abs(x)) if k == 'l' else np.maximum(poligono(x, y, P), zz - z if k == 'f' else z - zz)
    HU = []; [HU.append((k, redondea(P, S.get('rhu', .018), 3) if len(P) < 12 else P, d)) for k, P, d in S['huecos']]
    def hueco(q, x, y, z, base): k, P, d = q; p = poligono(z, y, P) if k == 'l' else poligono(np.abs(x) if min(e[0] for e in P) > .02 else x, y, P); lim = .3 - np.abs(x) if k == 'l' else (a + .2 - z if k in 'fF' else z + b + .28); return np.maximum(np.maximum(p, -d - base), lim)
    dentro = lambda x, y, z: np.minimum(np.maximum(cab(x, y, z, .042), S.get('dmin', -9) - y), np.maximum(np.maximum(np.abs(x) - (gw(z) - .07), np.maximum(z - S['tablero'] - .1, S['fondo'] - z)), np.maximum(.3 - y, y - belt - .02)))
    def vacio(x, y, z, base):
        v = paso(x, y, z)
        for q in HU: v = np.minimum(v, hueco(q, x, y, z, base))
        if not lod:
            v = np.minimum(v, dentro(x, y, z))
            for q in LUN: v = np.minimum(v, np.maximum(luna(q, x, y, z), -base - .07))
        return v
    def todo(x, y, z): e = fuera(x, y, z); return corta(e, vacio(x, y, z, e), .0025)
    v, t = malla(todo, ((0, W + .06), (ym - .03, S['H'] + .05), (zr - .03, zf + .03)), h); v = afila(v, fuera, lambda x, y, z: vacio(x, y, z, fuera(x, y, z)), h); c = v[t].mean(1); e = fuera(*c.T); neg = vacio(*c.T, e) < .0012
    for m, k, ob in ((~neg, 'P', nq(21000, 3000)), (neg, 'N', nq(6500, 700))): R[k].append(espejo(*simplifica(*compacta(v, t[m]), ob)))
    # lunas y cristales: la propia superficie, un poco hundida
    of = -.003 if lod else .007; v, t = malla(lambda x, y, z: fuera(x, y, z) + of, ((0, W + .06), (belt - .12, S['H'] + .05), (zr, zf)), h * 1.25); c = v[t].mean(1); m = np.zeros(len(t), bool)
    for q in LUN: m |= luna(q, *c.T) < (0 if lod else .012)
    R['V'].append(espejo(*simplifica(*compacta(v, t[m]), nq(2600, 420))))
    sup = lambda f, x, y, s=1: _zeta(fuera, x, y, s, zf, zr)
    for k, P, lado in S.get('faros', []): # cristal transparente delante; lente roja detrás
        P = redondea(P, .02, 3) if len(P) < 12 else P; s = 1 if lado == 'f' else -1; xs = [p[0] for p in P]; ys = [p[1] for p in P]; lz = ((0, W + .05), (min(ys) - .03, max(ys) + .03), ((.6, zf + .02) if s > 0 else (zr - .02, -.8))); v, t = malla(lambda x, y, z: fuera(x, y, z) + .003, lz, h * .8); c = v[t].mean(1); m = poligono(c[:, 0], c[:, 1], P) < .006; nx = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); m &= nx[:, 2] * s > 0
        if m.any(): R['L' if s > 0 else 'R'].append(espejo(*simplifica(*compacta(v, t[m]), nq(500, 90))))
        if s > 0:
            if k == 'redondo': cx, cy = np.mean(xs), np.mean(ys); r = (max(xs) - min(xs)) / 2; z = sup(fuera, cx, cy); m2 = torno([(-.075, .001), (-.07, r * .5), (-.045, r * .8), (-.012, r * .97)], nq(28, 10)); w = (np.c_[m2[0][:, 1] + cx, m2[0][:, 2] + cy, m2[0][:, 0] + z].astype(F), m2[1]); R['M'].append(espejo(*w)); g = torno([(-.05, .001), (-.035, r * .3), (-.05, r * .42)], nq(18, 8)); R['F'].append(espejo(np.c_[g[0][:, 1] + cx, g[0][:, 2] + cy, g[0][:, 0] + z].astype(F), g[1]))
            else:
                x0, x1 = min(xs) + .03, max(xs) - .03; yy = lambda x, f: (lambda q: q[0] + (q[1] - q[0]) * f)(_corte(P, x)); C = [(x, yy(x, .2), sup(fuera, x, yy(x, .2)) - .022) for x in np.linspace(x0, x1, nq(12, 5))]; R['F'].append(espejo(*cano(C, .0075, nq(8, 4))))
                for f in (.28, .56, .82)[:nq(3, 1)]: x = x0 + (x1 - x0) * f; r = min(.034, (lambda q: (q[1] - q[0]) * .28)(_corte(P, x))); y = yy(x, .58); z = sup(fuera, x, y) - .045; g = torno([(.02, .001), (.014, r * .6), (0, r)], nq(16, 8)); R['F' if f < .6 else 'M'].append(espejo(np.c_[g[0][:, 1] + x, g[0][:, 2] + y, g[0][:, 0] + z].astype(F), g[1])); g = torno([(-.02, r * 1.02), (.012, r * 1.18), (.012, r * 1.02)], nq(18, 8)); R['M'].append(espejo(np.c_[g[0][:, 1] + x, g[0][:, 2] + y, g[0][:, 0] + z].astype(F), g[1]))
    # rejillas
    for k, P, n, tipo in S.get('rejillas', []):
        xs = [p[0] for p in P]; ys = [p[1] for p in P]; s = 1 if k == 'f' else -1; sim = min(xs) > .02; L = []
        if tipo in 'hp':
            for y in np.linspace(min(ys), max(ys), n + 2)[1:-1]: q = _corte([(p[1], p[0]) for p in P], y); L.append([(x, y, sup(fuera, abs(x), y, s) - s * .03) for x in np.linspace(q[0], q[1], nq(9, 4))])
        if tipo in 'vp':
            for x in np.linspace(min(xs), max(xs), (n if tipo == 'v' else n * 3) + 2)[1:-1]: q = _corte(P, x); L.append([(x, y, sup(fuera, abs(x), y, s) - s * (.02 if tipo == 'v' else .034)) for y in np.linspace(q[0], q[1], nq(4, 2))])
        for C in L if not lod else L[::3]: w = cano(C, .0045 if tipo == 'p' else .008, 5, plano=.8); R[S.get('matrej', 'K')].append(espejo(*w) if sim else w)
    # interior
    if not lod:
        zt = S['tablero']; ya = belt - .035; xv = S.get('asiento', (.34,))[0]; g = S['gw0']; R['I'].append(bloque((0, ya - .07, zt), (g - .06, .075, .17), .045, 4)); R['I'].append(bloque((xv, ya + .015, zt - .1), (.17, .045, .08), .03, 3)); R['I'].append(bloque((0, .43, zt - .55), (.085, .13, .55), .03, 3)); R['K'].append(cano(np.linspace((xv, ya - .06, zt - .1), (xv, ya - .02, zt - .26), 4), .03, 10)); R['I'].append(bloque((0, .32, (zt + S['fondo']) / 2), (g - .08, .02, (zt - S['fondo']) / 2 + .1), .01))
        xa, y0a, ks = S.get('asiento', (.34, 0, 1)); L = []
        for s in (1, -1):
            zs = zt - .72 + S.get('asz', 0); yb = .36; L += [bloque((s * xa, yb + .06, zs), (.21, .06, .24), .045, 4), gira(bloque((s * xa, yb + .4, zs - .27), (.21, .34, .06), .05, 4), 'x', -.26, (s * xa, yb + .08, zs - .25)), gira(bloque((s * xa, yb + .72, zs - .27), (.12, .085, .045), .035, 3), 'x', -.2, (s * xa, yb + .08, zs - .25))]
            for q in (.16, -.16): L.append(gira(bloque((s * xa + q, yb + .38, zs - .22), (.035, .26, .07), .03, 3), 'x', -.26, (s * xa, yb + .08, zs - .25)))
        R['A'] += [(v * np.array([1, ks, 1], F) + np.array([0, y0a, 0], F), t) for v, t in L]
        if S.get('jaula'):
            for s in (1, -1):
                C = [(s * (float(gw(np.array([z]))[0]) - .1 - (y - belt) * S['tum'] * .9), y, z) for z, y in S['jaula']]; R['J'].append(cano(spline(C, 34), .02, 8))
            for i in range(1, len(S['jaula']) - 1): z, y = S['jaula'][i]; x = float(gw(np.array([z]))[0]) - .1 - (y - belt) * S['tum'] * .9; R['J'].append(cano(np.linspace((-x, y, z), (x, y, z), 3), .02, 8))
            z, y = S['jaula'][len(S['jaula']) // 2 + 1]; R['J'].append(cano(np.linspace((.5, y, z), (-.55, .4, z), 3), .018, 8)); R['J'].append(cano(np.linspace((-.5, y, z), (.55, .4, z), 3), .018, 8))
    # piezas propias de cada coche
    S['extra'](R, S, lod, nq, lambda x, y, s=1: sup(fuera, x, y, s), lambda x, z: _y(fuera, x, z, S['H'] + .1), lambda y, z: float(ancho(np.array([y]), np.array([z]))[0]))
    info = {k: S[k] for k in ('zf', 'zr', 'H', 'cint', 'lineas', 'num', 'esc') if k in S}; info['W'] = W; info['tab'] = S['tablero']; info['xa'] = S.get('asiento', (.34, 0, 1))[0]; info['yc'] = S.get('yc', S['H'] - .245); info['asz'] = S.get('asz', 0); return {k: junta(L) for k, L in R.items() if L}, info
def _corte(P, x): # alturas mínima y máxima de un polígono en x
    Y = []; n = len(P)
    for i in range(n):
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]
        if (x0 - x) * (x1 - x) <= 0 and abs(x1 - x0) > 1e-9: Y.append(y0 + (y1 - y0) * (x - x0) / (x1 - x0))
    return (min(Y), max(Y)) if Y else (P[0][1], P[0][1])
def _raiz(q, A):
    V = [q(s) for s in A]
    for i in range(len(A) - 1):
        if V[i] > 0 >= V[i + 1]:
            p, r = A[i], A[i + 1]
            for _ in range(16): m = (p + r) / 2; p, r = (m, r) if q(m) > 0 else (p, m)
            return float(r)
    return float(A[-1])
def _zeta(f, x, y, s, zf, zr): u = lambda v: np.array([v], F); return _raiz(lambda z: float(f(u(x), u(y), u(z))[0]), np.linspace(zf + .03, .6, 70) if s > 0 else np.linspace(zr - .03, -.8, 70))
def _y(f, x, z, y1): u = lambda v: np.array([v], F); return _raiz(lambda y: float(f(u(x), u(y), u(z))[0]), np.linspace(y1, .2, 80))
def acaba(G, rayos): P = {k: normales(np.asarray(v, F), np.asarray(t), 40 if k in 'PVNLR' else 34) for k, (v, t) in G.items()}; S = {k: q for k, q in P.items() if k not in 'VL'}; A = oclusion(S, rayos); return {k: (*q, A[k] if k in A else np.ones(len(q[0]), F)) for k, q in P.items()}
if __name__ == '__main__':
    import pathlib; id = sys.argv[1]; t0 = time.time()
    if 'p' in sys.argv: G, i = monta(id, 0, True); print(id, {k: len(t) for k, (v, t) in G.items()}, round(time.time() - t0), 's'); np.save(f'/tmp/t_{id}.npy', np.array([G], dtype=object), allow_pickle=True)
    else:
        D = {}
        for lod, n in ((0, 'hi'), (1, 'lo')): G, info = monta(id, lod); D[n] = empaqueta(acaba(G, 32 if not lod else 24)); print(id, n, sum(e['ni'] // 3 for e in D[n]['meta']), len(D[n]['d']) // 1024, 'KB', round(time.time() - t0), 's', flush=True)
        D['info'] = info; (pathlib.Path(__file__).parent.parent / 'recursos' / f'mod_{id}.json').write_text(json.dumps(D))
