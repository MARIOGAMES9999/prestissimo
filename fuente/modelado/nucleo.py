"""Taller de modelado de Prestissimo (Blender + campos de distancia).
Eje x lateral, y arriba, z hacia delante, en metros. Las carrocerías se definen como volúmenes que se funden entre sí,
se convierten en malla, se simplifican con Blender y se guardan con normales exactas y sombreado de contacto."""
import base64, json, math, zlib
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
F = np.float32
# ── campos ──
def curva(P):
    """interpolación suave por puntos [(z, valor), …]"""
    P = sorted(P); f = PchipInterpolator([p[0] for p in P], [p[1] for p in P], extrapolate=False); a, b = P[0], P[-1]
    return lambda z: np.where(z <= a[0], a[1], np.where(z >= b[0], b[1], np.nan_to_num(f(np.clip(z, a[0], b[0]))))).astype(F)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def corta(a, b, k): return -une(-a, b, k)  # quita b de a
def inter(a, b, k): return -une(-a, -b, k)
def elipse(u, v, a, b, n=2.0): # distancia aproximada a una superelipse
    q = (np.abs(u / a) ** n + np.abs(v / b) ** n + 1e-9) ** (1 / n); m = np.sqrt((u * u + v * v) + 1e-9); return m * (1 - 1 / np.maximum(q, 1e-4))
class Tubo:
    """tubo por secciones: z → centro (x, y), semiancho, semialto arriba y abajo, exponente"""
    def __init__(s, E, cols='y w a b n x'):
        c = cols.split(); s.f = {k: curva([(e[0], e[i + 1]) for e in E]) for i, k in enumerate(c) if len(E[0]) > i + 1}; s.z0 = min(e[0] for e in E); s.z1 = max(e[0] for e in E)
    def __call__(s, x, y, z, tapa=.02):
        g = lambda k, d: s.f[k](z) if k in s.f else F(d)
        yc, w, a = g('y', 0), g('w', .1), g('a', .1); b = s.f['b'](z) if 'b' in s.f else a; n = g('n', 2.5); u = x - g('x', 0); v = y - yc
        d = elipse(u, v, w, np.where(v > 0, a, b), n); e = np.maximum(s.z0 - z, z - s.z1)
        return inter(d, e, tapa) if tapa else np.maximum(d, e)
def esfera(x, y, z, c, r): r = r if hasattr(r, '__len__') else (r, r, r); u, v, w = (x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]; k = np.sqrt(u * u + v * v + w * w + 1e-9); return (k - 1) * min(r)
def caja(x, y, z, c, h, r=.01): q = [np.abs(p - o) - (m - r) for p, o, m in zip((x, y, z), c, h)]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def poligono(u, v, P): # distancia con signo a un polígono plano
    d = np.full(u.shape, 1e9, F); s = np.ones(u.shape, F); n = len(P); j = n - 1
    for i in range(n):
        ex, ey = P[j][0] - P[i][0], P[j][1] - P[i][1]; wx, wy = u - P[i][0], v - P[i][1]; t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c1, c2, c3 = v >= P[i][1], v < P[j][1], ex * wy > ey * wx; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s); j = i
    return s * np.sqrt(d)
def redondea(P, r, n=5): # esquinas redondeadas
    O = []; m = len(P)
    for i in range(m):
        a, b, c = np.array(P[i - 1], float), np.array(P[i], float), np.array(P[(i + 1) % m], float); q = r[i] if hasattr(r, '__len__') else r; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); k = min(q, lu * .48, lv * .48)
        if k < 1e-4: O.append(tuple(b)); continue
        p, s = b + u / lu * k, b + v / lv * k
        for t in np.linspace(0, 1, n + 1): O.append(tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * s))
    return O
# ── malla a partir de un campo ──
def _campo(f, X, Y, Z, trozo=24):
    V = np.empty((len(X), len(Y), len(Z)), F); xs, ys = np.meshgrid(X, Y, indexing='ij'); xs, ys = xs[..., None], ys[..., None]
    for i in range(0, len(Z), trozo):
        z = Z[i:i + trozo][None, None, :]; V[:, :, i:i + trozo] = f(np.broadcast_to(xs, xs.shape[:2] + (z.shape[2],)), np.broadcast_to(ys, ys.shape[:2] + (z.shape[2],)), np.broadcast_to(z, xs.shape[:2] + (z.shape[2],)))
    return V
def grad(f, P, e=1.5e-3):
    G = np.empty_like(P)
    for k in range(3): d = np.zeros(3, F); d[k] = e; A, B = P + d, P - d; G[:, k] = f(A[:, 0], A[:, 1], A[:, 2]) - f(B[:, 0], B[:, 1], B[:, 2])
    return G / (2 * e)
def malla(f, lim, h, mitad=True):
    """isosuperficie de f; con mitad=True solo x ≥ 0"""
    (x0, x1), (y0, y1), (z0, z1) = lim; x0 = 0 if mitad else x0; ax = [np.arange(a, b + h, h, dtype=F) for a, b in ((x0, x1), (y0, y1), (z0, z1))]; V = _campo(f, *ax); v, t, _, _ = marching_cubes(V, 0, spacing=(h, h, h)); v = v.astype(F) + np.array([ax[0][0], ax[1][0], ax[2][0]], F); borde = v[:, 0] < 1e-5
    for _ in range(3):
        g = grad(f, v); m = np.maximum((g * g).sum(1), .05); d = f(v[:, 0], v[:, 1], v[:, 2]); s = np.clip(d / m, -h, h)[:, None] * g
        if mitad: s[borde, 0] = 0
        v -= s
    if mitad: v[borde, 0] = 0
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; nn = np.cross(b - a, c - a); return v, (t if (nn * grad(f, (a + b + c) / 3)).sum() > 0 else t[:, ::-1])
# ── Blender: simplificar, biselar, subdividir ──
def aBlender(v, t, n='m'): m = bpy.data.meshes.new(n); m.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in t]); m.update(); o = bpy.data.objects.new(n, m); bpy.context.scene.collection.objects.link(o); return o
def deBlender(o):
    d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d).to_mesh(); e.calc_loop_triangles(); v = np.empty(len(e.vertices) * 3, F); e.vertices.foreach_get('co', v); t = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', t); return v.reshape(-1, 3), t.reshape(-1, 3)
def quita(o): m = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
def simplifica(v, t, objetivo):
    if len(t) <= objetivo: return v, t
    o = aBlender(v, t); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = objetivo / len(t); m.use_collapse_triangulate = True; r = deBlender(o); quita(o); return r
def bisela(v, t, an, seg=2, ang=30):
    o = aBlender(v, t); m = o.modifiers.new('b', 'BEVEL'); m.width = an; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(ang); m.harden_normals = False; r = deBlender(o); quita(o); return r
def subdivide(v, t, n): o = aBlender(v, t); m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; r = deBlender(o); quita(o); return r
def compacta(v, t): u, i = np.unique(t.ravel(), return_inverse=True); return v[u], i.reshape(-1, 3)
def espejo(v, t, n=None): # duplica al otro lado
    w = v * np.array([-1, 1, 1], F); r = [np.concatenate([v, w]), np.concatenate([t, t[:, ::-1] + len(v)])]; 
    if n is not None: r.append(np.concatenate([n, n * np.array([-1, 1, 1], F)]))
    return r
def afila(v, f, g, h, n=6): # lleva a la arista viva los vértices que caen junto al corte entre dos superficies
    m = (np.abs(f(*v.T)) < h * 1.05) & (np.abs(g(*v.T)) < h * 1.05); w = v[m].copy(); b = w[:, 0] < 1e-6
    for _ in range(n):
        for q in (f, g): d = q(*w.T); r = grad(q, w); w -= (d / np.maximum((r * r).sum(1), .2))[:, None].clip(-h, h) * r
        w[b, 0] = 0
    ok = np.linalg.norm(w - v[m], axis=1) < h * 1.6; i = np.where(m)[0][ok]; v[i] = w[ok]; return v
LIGERO = [0]
def orienta(m): # caras hacia fuera, pieza a pieza
    v, t = np.asarray(m[0], F), np.asarray(m[1]); _, p = np.unique(np.round(v * 1e5).astype(np.int64), axis=0, return_inverse=True); p = p.ravel(); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    q = p[t]; n = p.max() + 1; A = coo_matrix((np.ones(len(q) * 2), (np.r_[q[:, 0], q[:, 1]], np.r_[q[:, 1], q[:, 2]])), shape=(n, n)); _, L = connected_components(A, False); l = L[q[:, 0]]; o = np.zeros((L.max() + 1, 3)); c = np.bincount(L, minlength=L.max() + 1); [np.add.at(o[:, k], L[p], v[:, k]) for k in range(3)]; w = np.bincount(L[p], minlength=len(c)); o /= np.maximum(w, 1)[:, None]; a, b, d = (v[t[:, k]] - o[l] for k in range(3)); vol = np.bincount(l, (np.cross(a, b) * d).sum(1), minlength=len(c)); t = t.copy(); m2 = vol[l] < 0; t[m2] = t[m2][:, ::-1]; return v, t
def _ori(f): return lambda *a, **k: orienta(f(*a, **k))
# ── geometría directa ──
def rejilla(P, cerrada=False, cierraU=False): # P[i][j] → malla
    P = np.asarray(P, F); a, b = P.shape[:2]; v = P.reshape(-1, 3); T = []; 
    for i in range(a - (0 if cierraU else 1)):
        for j in range(b - (0 if cerrada else 1)): p, q = i * b + j, ((i + 1) % a) * b + j; r, s = i * b + (j + 1) % b, ((i + 1) % a) * b + (j + 1) % b; T += [(p, q, r), (q, s, r)]
    return v, np.array(T)
def marco(C): # ejes a lo largo de una curva
    C = np.asarray(C, float); t = np.gradient(C, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; up = np.array([0, 1, 0.]) if abs(t[0][1]) < .9 else np.array([1., 0, 0]); N = []; n = np.cross(np.cross(t[0], up), t[0])
    for q in t: n = n - q * n.dot(q); n /= np.linalg.norm(n) + 1e-9; N.append(n.copy())
    N = np.array(N); return C, t, N, np.cross(t, N)
def cano(C, r, nv=10, plano=1.0, giro=None): # tubo por una curva; r número o lista; plano aplasta la sección
    C, t, N, B = marco(C); r = np.broadcast_to(np.asarray(r, float), (len(C),)); G = []
    for i in range(len(C)):
        n, b = N[i], B[i]
        if giro is not None: c, s = math.cos(giro), math.sin(giro); n, b = n * c + b * s, b * c - n * s
        G.append([C[i] + r[i] * (math.cos(a) * n * plano + math.sin(a) * b) for a in np.linspace(0, 2 * math.pi, nv, endpoint=False)])
    v, T = rejilla(G, True); k = len(v); v = np.concatenate([v, [C[0], C[-1]]]).astype(F); m = len(C); T = T.tolist()
    for j in range(nv): T += [(k, j, (j + 1) % nv), (k + 1, (m - 1) * nv + (j + 1) % nv, (m - 1) * nv + j)]
    return v, np.array(T)[:, ::-1]
def spline(P, n=40):
    from scipy.interpolate import CubicSpline; P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(d, P)(np.linspace(0, d[-1], n))
def perfil(c, esp, comba, n=12): # perfil alar invertido, cuerda 1 → puntos (t, h) en bucle
    t = .5 - .5 * np.cos(np.linspace(0, np.pi, n + 1)); y = 5 * esp * (.2969 * np.sqrt(t) - .126 * t - .3516 * t ** 2 + .2843 * t ** 3 - .1015 * t ** 4); k = -4 * comba * t * (1 - t); a = np.c_[t, k + y * .75]; b = np.c_[t, k - y]; return np.concatenate([a, b[-2:0:-1]])
def ala(E, n=12): # E: lista de secciones {x, y, z, cuerda, ang (rad), esp, comba, alabeo (rad)}; borde de ataque en (x, y, z)
    G = []
    for e in E:
        Q = perfil(1, e.get('esp', .1), e.get('comba', .06), n); c, a, r = e['c'], e.get('ang', 0), e.get('rol', 0); u = Q[:, 0] * c; h = Q[:, 1] * c; dy = u * math.sin(a) + h * math.cos(a); dz = -u * math.cos(a) + h * math.sin(a); G.append(np.c_[e['x'] - dy * math.sin(r), e['y'] + dy * math.cos(r), e['z'] + dz])
    v, T = rejilla(G, True); m = len(G[0]); T = T.tolist()
    for i0, s in ((0, 1), (len(G) - 1, -1)): # tapas
        o = i0 * m
        for j in range(1, m // 2): a, b, c2, d = o + j, o + j + 1, o + (m - j) % m, o + (m - j - 1) % m; q = [(a, b, c2), (b, d, c2)]; T += q if s > 0 else [x[::-1] for x in q]
    return v, np.array(T)
def placa(P, esp, eje='x', c=0, bis=.0025, seg=2): # polígono plano con grosor y canto redondeado; eje x: P=(z,y); y: P=(x,z); z: P=(x,y)
    bm = bmesh.new(); f = {'x': lambda u, v, w: (w, v, u), 'y': lambda u, v, w: (u, w, v), 'z': lambda u, v, w: (u, v, w)}[eje]; A = [bm.verts.new(f(u, v, c - esp / 2)) for u, v in P]; B = [bm.verts.new(f(u, v, c + esp / 2)) for u, v in P]; n = len(P); bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); m = bpy.data.meshes.new('p'); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('p', m); bpy.context.scene.collection.objects.link(o)
    if bis and not LIGERO[0]: q = o.modifiers.new('b', 'BEVEL'); q.width = bis; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(35)
    r = deBlender(o); quita(o); return r
def bloque(c, h, r=.006, seg=2):
    if LIGERO[0]: v, f = _cubo(c, h); return np.array(v, F), np.array([x for q in f for x in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))])
    o = aBlender(*_cubo(c, h)); m = o.modifiers.new('b', 'BEVEL'); m.width = r; m.segments = seg; q = deBlender(o); quita(o); return q
def _cubo(c, h): v = [[c[0] + sx * h[0], c[1] + sy * h[1], c[2] + sz * h[2]] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; return v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
def torno(P, n=48, eje='x', c=(0, 0, 0)): # revolución alrededor del eje x: P = [(x, r)]
    G = [[(p[0], p[1] * math.cos(a), p[1] * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for p in P]; v, t = rejilla(G, True); return v + np.array(c, F), t
def gira(m, eje, a, c=(0, 0, 0)): v, t = m; c = np.array(c, F); q = v - c; s, k = math.sin(a), math.cos(a); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[eje]; w = q.copy(); w[:, i] = q[:, i] * k - q[:, j] * s; w[:, j] = q[:, i] * s + q[:, j] * k; return w + c, t
def mueve(m, d): return m[0] + np.array(d, F), m[1]
def junta(L): V = []; T = []; o = 0; [(V.append(v), T.append(np.asarray(t) + (o_ := sum(len(q) for q in V[:-1])))) for v, t in L]; return np.concatenate(V).astype(F), np.concatenate(T)
def ambos(m): return junta([m, espejo(*m)])
cano, ala, placa, bloque, torno = map(_ori, (cano, ala, placa, bloque, torno))
# ── normales, sombreado de contacto y archivo ──
def normales(v, t, ang=38): # suaviza por ángulo y duplica en las aristas vivas
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); u = n / np.maximum(ar, 1e-12)[:, None]; k = math.cos(math.radians(ang)); w = np.round(v * 2e4).astype(np.int64); _, pos = np.unique(w, axis=0, return_inverse=True); pos = pos.ravel(); L = {}
    for i, q in enumerate(t):
        for e in q: L.setdefault(pos[e], []).append(i)
    V, N, T, H = [], [], [], {}
    for i, q in enumerate(t):
        r = []
        for e in q:
            s = L[pos[e]]; z = u[s] @ u[i] > k; m = (n[s] * z[:, None]).sum(0); m = m / (np.linalg.norm(m) + 1e-12); h = (pos[e], *np.round(m * 60).astype(int)); 
            if h not in H: H[h] = len(V); V.append(v[e]); N.append(m)
            r.append(H[h])
        T.append(r)
    return np.array(V, F), np.array(N, F), np.array(T)
def oclusion(partes, rayos=40, lejos=.55, suelo=True):
    """sombreado de contacto por vértice: partes = {nombre: (v, n, t)}"""
    V = np.concatenate([p[0] for p in partes.values()]); o = 0; T = []
    for p in partes.values(): T.append(p[2] + o); o += len(p[0])
    arbol = BVHTree.FromPolygons([Vector(map(float, q)) for q in V], [tuple(map(int, q)) for q in np.concatenate(T)]); R = np.random.default_rng(3); i = np.arange(rayos) + .5; ph = np.arccos(1 - i / rayos); th = np.pi * (1 + 5 ** .5) * i; D = np.c_[np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph)]; out = {}
    for k, (v, n, t) in partes.items():
        A = np.empty(len(v), F)
        for q in range(len(v)):
            m = n[q]; a = np.array([1, 0, 0]) if abs(m[0]) < .8 else np.array([0, 1, 0]); x = np.cross(a, m); x /= np.linalg.norm(x) + 1e-9; y = np.cross(m, x); W = D[:, :1] * x + D[:, 1:2] * y + D[:, 2:] * m; p = Vector(map(float, v[q] + m * .004)); s = 0; tot = 0
            for w, c in zip(W, D[:, 2]):
                tot += c; h = arbol.ray_cast(p, Vector(w), lejos)
                if h[0] is not None: s += c * (1 - .55 * (h[3] / lejos))
                elif suelo and w[1] < -.05: d = -p[1] / w[1]; s += c * .55 * max(0, 1 - d / lejos) if d < lejos else 0
            A[q] = 1 - s / tot
        out[k] = A
    return out
def empaqueta(partes): # {nombre: (v, n, t, ao)} → metadatos y binario comprimido
    M = []; B = b''
    par = lambda a: np.frombuffer(np.asarray(a).astype('<u2').tobytes(), np.uint8).reshape(-1, 2).T.tobytes()
    for k, (v, n, t, ao) in partes.items():
        lo, hi = v.min(0), v.max(0); hi = np.maximum(hi, lo + 1e-6); assert len(v) < 65536, (k, len(v)); P = np.round((v - lo) / (hi - lo) * 65535).astype(np.int64); dP = P.copy(); dP[1:] -= P[:-1]; I = t.ravel().astype(np.int64); dI = I.copy(); dI[1:] -= I[:-1]; Q = np.clip(np.round(n * 127), -127, 127).astype(np.int16); dQ = Q.copy(); dQ[1:] -= Q[:-1]; A = np.clip(np.round(ao * 255), 0, 255).astype(np.int16); dA = A.copy(); dA[1:] -= A[:-1]; e = {'n': k, 'nv': len(v), 'ni': t.size, 'lo': [round(float(x), 5) for x in lo], 'hi': [round(float(x), 5) for x in hi], 'p': len(B)}; B += par(dP.ravel() & 65535); e['q'] = len(B); B += (dQ.ravel() & 255).astype(np.uint8).tobytes(); e['o'] = len(B); B += (dA & 255).astype(np.uint8).tobytes(); e['i'] = len(B); B += par(dI & 65535); M.append(e)
    z = zlib.compressobj(9, zlib.DEFLATED, -15); return {'meta': M, 'd': base64.b64encode(z.compress(B) + z.flush()).decode()}
