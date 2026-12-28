"""Construye los bancos: python construye.py banco… -> ../recursos/son_<banco>.mp3 y .json, y una hoja de control"""
import sys, json, subprocess, zlib, os; from motor import *; from fuentes import F, s; from multiprocessing import Pool
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'recursos'); _pas = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pasadas', 'pas_%d.json'); PAS = {i: json.load(open(_pas % i)) for i in (434048, 14830, 14832, 14828, 486427) if os.path.exists(_pas % i)}
def doppler(t, p): u = p['v'] * (t - p['tc']); return p['f0'] / (1 + p['v'] * u / (343 * np.sqrt(p['d'] ** 2 + u * u)))
def pasada(i, k, b, orden, a=-.22, z=.95, **q):
    p = dict(PAS[i][k]); p['v'] = p['kmh'] / 3.6; t = np.linspace(p['tc'] + a, p['tc'] + z, 26); return s(i, b, [(float(u), float(doppler(u, p))) for u in t], rpm=p['f0'] * 60 / orden, v=(p['tc'] + q.pop('va', -.06), p['tc'] + q.pop('vz', .8)), tol=.05, hp=q.pop('hp', 120), **q)
# subida real de vueltas de un V6 híbrido saliendo de la última chicane de Montreal: cubre las vueltas medias de todos
SUBE = [s(434048, 6, [(25.25, 430), (25.65, 505), (26.15, 610)], esc=1 / 1.2, tol=.12, hp=150, mal=.12)]
# reparto de pasadas (índice en pas_434048.json) y carácter de cada fabricante según lo publicado sobre los motores de 2026
CAR = {'mer': dict(ruido=.2, eq=[]), 'fer': dict(ruido=.24, eq=[(3600, -4, 1), (420, 1.5, .8)]), 'rbf': dict(ruido=.38, medio=4, eq=[(900, 3, .7)]), 'hon': dict(ruido=.36, eq=[(260, 5, .7), (5200, -2, 1)]), 'aud': dict(ruido=.42, eq=[(5600, 7, .8), (260, -3, .8)])}
def cfg(k):
    if k.startswith('f1_'):
        e = EQUIPO[k[3:]]; q = dict(CAR[e['m']]); q['eq'] = q['eq'] + e.get('eq', []); return dict(ral=3800, max=13200, paso=1.135, S=[pasada(434048, e['p'], 6, 3)] + [dict(x) for x in SUBE], propio=1, fo=.55, b=6, **q)
    return dict(C[k], S=[dict(x) for x in C[k].get('S', F.get(k, []))])
EQUIPO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'equipos.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'equipos.json')) else {}
C = {
 'jdm': dict(ral=900, max=8200, ruido=.4), 'tcr': dict(ral=1100, max=7400, ruido=.45), 'rally': dict(ral=1400, max=7900, ruido=.5), 'clasico': dict(ral=850, max=8000, ruido=.35), 'hyper': dict(ral=1050, max=8600, ruido=.4), 'gt3': dict(ral=1500, max=9000, ruido=.3),
 'lmh': dict(ral=2400, max=9200, ruido=.35), 'muscle': dict(ral=700, max=7100, ruido=.45), 'suv': dict(ral=700, max=7000, ruido=.3), 'f67': dict(ral=1700, max=9600, ruido=.3), 'kart': dict(ral=2800, max=14500, ruido=.35), 'motogp': dict(ral=4200, max=18600, ruido=.42, fo=.62, medio=6.5, mod=4, res=2, eq=[(240, 4, .9), (3600, 3, .8), (900, -2, .6)]), 'camion': dict(ral=650, max=3300, ruido=.75, paso=1.16), 'fe': dict(ral=1500, max=140000, paso=1.32, ruido=.3, fo=.15, dur=.8, solo=1),
 'super': dict(ral=900, max=9000, ruido=.35), 'f1v10': dict(ral=4500, max=19500, ruido=.28, fo=.5, propio=1), 'f2': dict(ral=2800, max=9400, ruido=.35, propio=1),
}
if 14830 in PAS:
    V10 = [pasada(14830, 0, 5, 2.5, hp=150), pasada(14832, 0, 5, 2.5, hp=150, mal=.03), pasada(14828, 0, 5, 2.5, hp=150, mal=.06)]; C['f1v10']['S'] = V10; C['super']['S'] = F['super'] + [dict(pasada(14830, 0, 5, 2.5, hp=150), mal=.55, fo=.8)]
if 486427 in PAS: C['f2']['S'] = [pasada(486427, k, 6, 3, hp=110, mal=.02 * n) for n, k in enumerate(sorted(range(len(PAS[486427])), key=lambda j: -PAS[486427][j]['q'])[:5])]
def ecualiza(y, eq):
    if not eq: return y
    Y = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); lf = np.log2(np.maximum(f, 20)); g = sum(d * np.exp(-.5 * ((lf - np.log2(c)) / w) ** 2) for c, d, w in eq); return np.fft.irfft(Y * 10 ** (g / 20), len(y))
def perfil(y): Y = np.abs(np.fft.rfft(y)) ** 2; return np.fft.rfftfreq(len(y), 1 / SR), Y
def pesoA(y): Y = np.fft.rfft(y); f = np.maximum(np.fft.rfftfreq(len(y), 1 / SR), 1); A = 12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2)) * 1.26; return np.sqrt(np.mean(np.fft.irfft(Y * A, len(y)) ** 2))
def reten(y, rpm, M, rg):
    """sin grabación reteniendo: se quita la parte aguda de la explosión y se hace irregular, como un motor sin gasolina que arrastra el coche"""
    n = len(y); Y = np.fft.rfft(y); f = np.fft.rfftfreq(n, 1 / SR); f1 = rpm / 120 * 6; Y *= 1 / np.sqrt(1 + (f / max(1500, f1 * 3)) ** 2.2); y = np.fft.irfft(Y, n); g = np.repeat(np.exp(rg.normal(0, .16, M)), int(np.ceil(n / M)))[:n]; return y * suaviza(g, SR * .004)
def ciclo_medio(y, M, H=48): Y = np.fft.rfft(y); h = np.arange(1, H + 1) * M; return np.where(h < len(Y), Y[np.minimum(h, len(Y) - 1)], 0)
def alinea(L):
    """gira cada bucle para que su ciclo de motor empiece en el mismo punto que el del bucle vecino: así se funden sin batir"""
    H = np.arange(1, 49); fs = np.linspace(0, 1, 1440, endpoint=False); ref = {}
    for q in range(len(L)):
        c, i, y = L[q]; C = ciclo_medio(y, i['M']); C = C / (np.abs(C) + np.abs(C).max() * .05) * np.sqrt(np.abs(C)); C /= np.linalg.norm(C) + 1e-9
        R = L[q - 1][1]['_c'] if q and L[q - 1][0] == c else min((l for l in L[:q] if l[0] == 'on'), key=lambda l: abs(np.log(l[1]['rpm'] / i['rpm'])))[1]['_c'] if q else None
        if R is not None:
            v = np.real(np.exp(2j * np.pi * np.outer(fs, H)) @ (C * np.conj(R))); u = fs[v.argmax()]; n = len(y); Y = np.fft.rfft(y); y = np.fft.irfft(Y * np.exp(2j * np.pi * np.arange(len(Y)) / i['M'] * u), n); C = C * np.exp(2j * np.pi * H * u); i['coh'] = float(v.max())
        i['_c'] = C; L[q] = (c, i, y)
    return L
def iguala(L):
    """acerca el timbre de cada bucle al de sus vecinos: que no se note de qué toma viene cada régimen"""
    f0 = 2 ** np.arange(np.log2(60), np.log2(17000), 1 / 6)
    for c in ('on', 'off'):
        J = [q for q in range(len(L)) if L[q][0] == c]
        if len(J) < 3: continue
        E = np.array([envolvente(perfil(L[q][2]), f0, .4) for q in J]); E -= E.mean(1)[:, None]; K = np.exp(-.5 * ((np.arange(len(J))[:, None] - np.arange(len(J))[None]) / 1.3) ** 2); T = K @ E / K.sum(1)[:, None]
        for n, q in enumerate(J): _, i, y = L[q]; f = np.maximum(np.fft.rfftfreq(len(y), 1 / SR), 20); g = np.interp(np.log2(f), np.log2(f0), np.clip(.7 * (T[n] - E[n]), -9, 9)); y = np.fft.irfft(np.fft.rfft(y) * 10 ** (g / 20), len(y)); L[q] = (c, i, y / pesoA(y))
    return L
def hace(k):
    q = cfg(k); rg = np.random.default_rng(zlib.crc32(k.encode())); S = []
    for x in q['S']:
        x = segmento(x); x['r'] = x['r'] * x.get('esc', 1); S.append(x)
    p = q.get('paso', 1.15); n = int(np.ceil(np.log(q['max'] / q['ral']) / np.log(p))); on = [q['ral'] * (q['max'] / q['ral']) ** (j / n) for j in range(n + 1)]; m = max(4, n // 2); off = [q['ral'] * (q['max'] / q['ral']) ** (j / m) for j in range(m + 1)]; hayoff = any(x['c'] == 'off' for x in S); L = []; ref = None
    if q.get('propio'): own = S[0]; yo, io = haz_bucle([own], float(np.median(own['r'])), 'on', q, rg); yo = ecualiza(yo, q.get('eq')); ref = (perfil(yo), io['rpm'])
    for c, G in (('on', on), ('off', [] if q.get('solo') else off)):
        for r in G:
            cc = c if c == 'on' or hayoff else 'on'; y, i = haz_bucle(S, r, cc, q, rg, q.get('dur', 1.0) * (1.4 if r < 1800 else 1))
            if q.get('medio'): # refuerza los medios órdenes (explosión irregular de la V a 90 grados)
                Y = np.fft.rfft(y); h = np.arange(len(Y)) / i['M']; Y[(np.abs(h - np.round(h)) < .08) & (np.round(h) % q.get('mod', 6) == q.get('res', 3))] *= 10 ** (q['medio'] / 20); y = np.fft.irfft(Y, len(y))
            y = ecualiza(y, q.get('eq'))
            if ref and i['de'] != S[0]['i'] or ref and i['r0'] != ref[1] and abs(np.log(i['r0'] / np.median(S[0]['r']))) > .02:
                f, P = perfil(y); sh = (i['rpm'] / ref[1]) ** (1 - q.get('fo', .5)); T = envolvente(ref[0], f / sh, .5); g = np.clip(.8 * (T - envolvente((f, P), f, .5)), -16, 14); g -= g[(f > 200) & (f < 4000)].mean(); y = np.fft.irfft(np.fft.rfft(y) * 10 ** (g / 20), len(y))
            if c == 'off' and not hayoff: y = reten(y, r, i['M'], rg)
            y = y / pesoA(y); L.append((c, i, y))
    L = alinea(iguala(L)); pk = max(np.abs(y).max() for _, _, y in L); lim = .9 / np.percentile([np.abs(y).max() for _, _, y in L], 60); P0 = 2400; o = [np.concatenate([np.zeros(600), [.95], np.zeros(599)])]; meta = []; pos = 1200
    for c, i, y in L:
        g = min(lim, .97 / np.abs(y).max()); z = np.concatenate([y[-P0:], y, y[:P0]]) * g; o += [z, np.zeros(240)]; meta.append([c == 'on' and 1 or 0, round(i['rpm'], 2), round((pos + P0) / SR, 6), round(len(y) / SR, 6), round(1 / g, 4)]); pos += len(z) + 240
    w = np.concatenate(o).astype(np.float32); sf.write(f'/tmp/son_{k}.wav', w, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'/tmp/son_{k}.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', q.get('kbps', '96k'), '-compression_level', '0', f'{SAL}/son_{k}.mp3'], check=True)
    json.dump(dict(L=meta, dur=len(w) / SR), open(f'{SAL}/son_{k}.json', 'w')); clic = max(abs(y[0] - y[-1]) / (np.abs(np.diff(y)).max()) for _, _, y in L); return k, len([1 for a in L if a[0] == 'on']), len(L), round(len(w) / SR, 1), os.path.getsize(f'{SAL}/son_{k}.mp3') // 1024, round(clic, 2), round(float(np.mean([a[1].get('coh', 1) for a in L])), 2), sorted({a[1]['de'] for a in L})
if __name__ == '__main__':
    K = sys.argv[1:] or list(C) + ['f1_' + e for e in EQUIPO]
    with Pool(4) as po:
        for r in po.imap_unordered(hace, K): print(*r, flush=True)
