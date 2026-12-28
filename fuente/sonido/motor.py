"""De una grabación real a bucles de motor por régimen.
1) pista(): sigue la frecuencia de explosiones; 2) fija(): afina la fase hasta seguir cada ciclo; 3) ciclos(): estira el tiempo para que
todos los ciclos duren lo mismo; 4) bucle(): recorta un número entero de ciclos, quita el fondo que no gira con el motor y cierra el bucle."""
import numpy as np, soundfile as sf, os
from scipy.signal import stft, butter, sosfiltfilt, resample_poly, medfilt
from scipy.ndimage import median_filter, uniform_filter1d, gaussian_filter1d
SR = 48000; CR = os.environ.get('CRUDO', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'crudo'))
def carga(i, t0=0, t1=None, canal=None):
    x, sr = sf.read(f'{CR}/{i}.flac', always_2d=True); assert sr == SR
    x = x[int(t0 * SR):int(t1 * SR) if t1 else None]; return (x.mean(1) if canal is None else x[:, canal]).astype(float)
def pista(x, fmin, fmax, nh=6, hop=.008, win=.085, salto=9., rig=260., medios=.55, sub=None):
    """Frecuencia dominante f(t) entre fmin y fmax con nh armónicos (Viterbi). medios: castigo a la energía entre armónicos."""
    n = int(win * SR); n += n % 2; h = int(hop * SR); nf = 8192; f, t, Z = stft(x, SR, nperseg=n, noverlap=n - h, nfft=nf); df = f[1]; Z = Z[:min(len(f), int(fmax * (nh + .6) / df) + 8)]; L = np.log(np.abs(Z) + 1e-6)
    L -= uniform_filter1d(L, int(280 / df) | 1, axis=0, mode='nearest'); L = np.clip(L, -.7, 3.2); C = np.exp(np.arange(np.log(fmin), np.log(fmax), .004)); S = np.zeros((len(C), L.shape[1]))
    for k in range(1, nh + 1):
        b = C * k / df; ok = b < L.shape[0] - 2; i = b[ok].astype(int); u = (b[ok] - i)[:, None]; S[ok] += (L[i] * (1 - u) + L[i + 1] * u) / k ** .35
        b = C * (k - .5) / df; ok = b < L.shape[0] - 2; i = b[ok].astype(int); S[ok] -= medios * L[i] / k ** .35
    if sub: S += sub(C)[:, None]
    S /= S.std(); D = np.abs(np.log(C)[:, None] - np.log(C)[None]); T = np.minimum(rig * D ** 1.0 * .12 / 1., salto); P = S[:, 0]; B = np.zeros((S.shape[1], len(C)), int)
    for j in range(1, S.shape[1]): Q = P[None] - T; B[j] = Q.argmax(1); P = Q[np.arange(len(C)), B[j]] + S[:, j]
    c = [P.argmax()]
    for j in range(S.shape[1] - 1, 0, -1): c.append(B[j][c[-1]])
    return t, C[np.array(c[::-1])]
def fija(x, t, f, mult=(1, 2, 3), bw=(14, 12, 10)):
    """Integra f y corrige la fase con el propio armónico: devuelve la fase (en periodos de f) muestra a muestra."""
    n = np.arange(len(x)) / SR; fi = np.interp(n, t, gaussian_filter1d(f, 1.2)); ph = np.cumsum(fi) / SR
    for m, w in zip(mult, bw):
        z = x * np.exp(-2j * np.pi * ph * m); sos = butter(2, w, fs=SR, output='sos'); d = 64; zr = sosfiltfilt(sos, z.real); zi = sosfiltfilt(sos, z.imag); a = (zr + 1j * zi)[::d]; p = np.unwrap(np.angle(a)) / 2 / np.pi / m; am = np.abs(a); q = am / (np.percentile(am, 70) + 1e-9)
        dp = np.gradient(p); dp *= np.clip((q - .12) / .25, 0, 1); p = np.cumsum(dp); ph = ph + np.interp(np.arange(len(x)), np.arange(len(p)) * d, p)
    return ph
def ciclos(x, ph, base, N):
    """x en el dominio del ciclo de motor: base = armónico del ciclo al que corresponde la frecuencia seguida; N muestras por ciclo."""
    c = ph / base; a, b = int(np.ceil(c[0])), int(np.floor(c[-1])); y4 = resample_poly(x, 4, 1); c4 = np.interp(np.arange(len(y4)) / 4, np.arange(len(c)), c); c4 = np.maximum.accumulate(c4 + np.arange(len(c4)) * 1e-12)
    g = np.arange(a * N, b * N) / N; pos = np.interp(g, c4, np.arange(len(c4))); i = np.clip(pos.astype(int), 1, len(y4) - 3); u = pos - i; y0, y1, y2, y3 = y4[i - 1], y4[i], y4[i + 1], y4[i + 2]
    y = y1 + .5 * u * (y2 - y0 + u * (2 * y0 - 5 * y1 + 4 * y2 - y3 + u * (3 * (y1 - y2) + y3 - y0))); tc = np.interp(np.arange(a, b + 1), c, np.arange(len(c))) / SR
    return y.reshape(-1, N), tc, 120 / np.diff(tc)   # matriz [ciclo, muestra], instante de cada ciclo y rpm de cada ciclo (cuatro tiempos)
def envolvente(P, F, frac=1 / 3):
    """Nivel (dB) suavizado por fracciones de octava, evaluado en F"""
    f, p = P; lf = np.log2(np.maximum(f, 20)); G = np.arange(np.log2(40), np.log2(20000), 1 / 12); E = np.array([10 * np.log10(np.average(p, weights=np.exp(-.5 * ((lf - g) / (frac / 2)) ** 2) + 1e-12) + 1e-14) for g in G]); return np.interp(np.log2(np.maximum(F, 20)), G, E)
def bucle(Y, i0, M, X, rpm, rpm0, cil_h, ruido=.35, corte=60, formante=.5, agudos=19000, resta=1., plano=False):
    """M ciclos desde i0 (más X de fundido) -> bucle exacto de M ciclos a rpm. cil_h: armónicos fuertes por ciclo (explosiones)."""
    N = Y.shape[1]; Z = Y[i0:i0 + M + X].copy(); e = np.sqrt((Z ** 2).mean(1)); e = gaussian_filter1d(e, 1.5, mode='nearest') + 1e-9; Z = Z / e[:, None]; z = Z.ravel(); w = np.sin(np.linspace(0, np.pi / 2, X * N)) ** 2
    z[:X * N] = z[:X * N] * np.sqrt(w) * np.sqrt(w) + z[M * N:(M + X) * N] * (1 - w); z = z[:M * N]; z = aplana(z, N * rpm0 / 120) if plano else z; F = np.fft.rfft(z); b = np.arange(len(F)); f0 = b / M * rpm0 / 120; f1 = b / M * rpm / 120
    of = np.abs((b + M / 2) % M - M / 2); arm = np.exp(-.5 * (of / max(.9, M * .035)) ** 2); lejos = of > M * .3; P = np.abs(F) ** 2
    # suelo de fondo: energía media de lo que no gira con el motor, por zonas
    if lejos.sum() > 40: fn = f0[lejos]; pn = P[lejos]; fon = 10 ** (envolvente((fn, pn), f0, 1 / 3) / 10)
    else: fon = np.zeros(len(F))
    g = np.sqrt(np.maximum(1 - resta * fon / (P + 1e-12), .02)); G = arm * g + (1 - arm) * ruido; F = F * G
    if abs(rpm / rpm0 - 1) > .01 and formante: P2 = np.abs(F) ** 2; F = F * 10 ** (np.clip(formante * (envolvente((f0, P2), f1) - envolvente((f0, P2), f0)), -14, 10) / 20)
    F *= 1 / np.sqrt(1 + (corte / np.maximum(f1, 1)) ** 6); F[f1 > agudos] = 0; F[0] = 0
    n = int(round(M * 120 / rpm * SR)); K = n // 2 + 1; Q = np.zeros(K, complex); m = min(K, len(F)); Q[:m] = F[:m]; y = np.fft.irfft(Q, n) * n / len(z); return y / np.sqrt((y ** 2).mean() + 1e-12)
def guiada(x, G, nh=5, tol=.09, hop=.008, win=.085):
    """pista() alrededor de una guía aproximada [(t, f), …] dada a mano mirando el espectro"""
    gt, gf = np.array(G, float).T; lo, hi = gf.min() * (1 - tol), gf.max() * (1 + tol); n = int(win * SR); n += n % 2; h = int(hop * SR); nf = 8192; f, t, Z = stft(x, SR, nperseg=n, noverlap=n - h, nfft=nf); df = f[1]
    Z = Z[:min(len(f), int(hi * (nh + .6) / df) + 8)]; L = np.log(np.abs(Z) + 1e-6); L -= uniform_filter1d(L, int(max(200, lo) / df) | 1, axis=0, mode='nearest'); L = np.clip(L, -.7, 3.5); C = np.exp(np.arange(np.log(lo), np.log(hi), .003)); S = np.zeros((len(C), L.shape[1]))
    for k in range(1, nh + 1): b = C * k / df; ok = b < L.shape[0] - 2; i = b[ok].astype(int); u = (b[ok] - i)[:, None]; S[ok] += (L[i] * (1 - u) + L[i + 1] * u) / k ** .3
    S /= S.std(); g = np.interp(t, gt, gf); S -= 60 * np.maximum(np.abs(np.log(C)[:, None] - np.log(g)[None]) - tol, 0); D = np.abs(np.log(C)[:, None] - np.log(C)[None]); T = np.minimum(45 * D, 7); P = S[:, 0]; B = np.zeros((S.shape[1], len(C)), int)
    for j in range(1, S.shape[1]): Q = P[None] - T; B[j] = Q.argmax(1); P = Q[np.arange(len(C)), B[j]] + S[:, j]
    c = [P.argmax()]
    for j in range(S.shape[1] - 1, 0, -1): c.append(B[j][c[-1]])
    return t, C[np.array(c[::-1])]
def segmento(s):
    """s = dict(i, G guía [(t absoluto, Hz)], b armónico del ciclo, c 'on'|'off', rpm real si hay Doppler, corte pasa altos)"""
    G = s['G']; t0, t1 = G[0][0], G[-1][0]; x = carga(s['i'], max(0, t0 - .05), t1 + .05, s.get('canal')); x = sosfiltfilt(butter(3, s.get('hp', 35), 'high', fs=SR, output='sos'), x); a = max(0, t0 - .05); t, f = guiada(x, [(q - a, w) for q, w in G], s.get('nh', 5), s.get('tol', .09))
    fc = np.median(f) / s['b']; bw = float(np.clip(.42 * fc, 3, 16)); ph = fija(x, t, f, *(s.get('fij') or ((1, 2), (bw, bw)))); N = int(min(8192, np.ceil(SR * 1.15 / (f.min() / s['b']) / 8) * 8)); Y, tc, r = ciclos(x, ph, s['b'], N); s['Y'], s['tc'], s['r'], s['N'] = Y, tc + a, gaussian_filter1d(r, 2, mode='nearest'), N; s['f'] = (t + a, f)
    if s.get('rpm'): s['r'] = np.full(len(r), float(s['rpm']))
    e = np.sqrt((Y ** 2).mean(1)); s['e'] = gaussian_filter1d(e, 3, mode='nearest'); return s
def monta(Y, c, w, M, X, L, rg):
    """M + X ciclos alrededor de c: seguidos si caben; si no, tramos reales de L ciclos enlazados en fase"""
    n = len(Y); a, b = max(0, int(c - w)), min(n, int(c + w) + 1)
    if b - a >= M + X: s = int(np.clip(c - (M + X) // 2, a, b - M - X)); return Y[s:s + M + X]
    N = Y.shape[1]; L = min(L, max(2, b - a - X - 1)); o = np.zeros(((M + X + L + X) * N)); k = 0; ant = -99; wd = np.sin(np.linspace(0, np.pi / 2, X * N, endpoint=False))
    while k < M + X:
        for _ in range(8):
            s = int(rg.integers(a, max(a + 1, b - L - X + 1)))
            if abs(s - ant) > max(1, (b - a) // 6): break
        q = Y[s:s + L + X].ravel().copy(); q /= np.sqrt((q ** 2).mean()) + 1e-12; m = len(q) // N
        if k: q[:X * N] *= wd
        q[-X * N:] *= wd[::-1]; o[k * N:k * N + len(q)] += q; k += m - X; ant = s
    return o[:(M + X) * N].reshape(-1, N)
def suaviza(x, sg):
    """gaussiana circular de desviación sg muestras, por FFT"""
    n = len(x); w = np.fft.rfftfreq(n); return np.fft.irfft(np.fft.rfft(x) * np.exp(-2 * (np.pi * w * sg) ** 2), n)
def aplana(z, SRc, sig=.06):
    """quita las ondulaciones lentas de nivel por bandas (paso del coche, viento) sin tocar el temblor de ciclo a ciclo. z periódico"""
    n = len(z); F = np.fft.rfft(z); f = np.fft.rfftfreq(n, 1 / SRc); e = [0, 160, 350, 700, 1400, 2800, 5600, 11000, 1e9]; o = np.zeros(n); lf = np.log2(np.maximum(f, 1))
    for a, b in zip(e[:-1], e[1:]):
        g = np.clip((lf - np.log2(max(a, .5))) * 3 + .5, 0, 1) * np.clip((np.log2(b) - lf) * 3 + .5, 0, 1); q = np.fft.irfft(F * np.sin(g * np.pi / 2), n) if a else np.fft.irfft(F * np.clip((np.log2(b) - lf) * 3 + .5, 0, 1), n)
        v = np.maximum(suaviza(q ** 2, sig * SRc), 0) + 1e-12; o += q * np.clip(np.sqrt(v.mean() / v), .4, 2.5)
    return o
def haz_bucle(segs, rpm, carga_, cf, rg, dur=1.0):
    S = [s for s in segs if s['c'] == carga_]; m = None
    for s in S:
        d = np.abs(np.log(s['r'] / rpm)); q = s['e'] / np.percentile(s['e'], 90); J = d * 3 + s.get('mal', 0) + np.clip(.5 - q, 0, 1) * .6; J = gaussian_filter1d(J, 3, mode='nearest'); j = int(J.argmin())
        if m is None or J[j] < m[0]: m = (J[j], s, j)
    _, s, j = m; Y, rj = s['Y'], s['r']; r0 = float(np.exp(np.mean(np.log(rj[max(0, j - 3):j + 4])))); fc = rpm / 120; M = max(6, int(round(dur * fc))); X = max(1, int(round(.03 * fc))); L = max(3, int(round(s.get('tramo', .22) * fc))); near = np.abs(np.log(rj / r0)) < s.get('cerca', .07); a = j
    while a > 0 and near[a - 1]: a -= 1
    b = j
    while b < len(rj) - 1 and near[b + 1]: b += 1
    if s.get('v'): va, vb = s['v']; a, b = max(a, int(np.searchsorted(s['tc'], va))), min(b, int(np.searchsorted(s['tc'], vb)) - 1)
    c, w = (a + b) / 2 if b - a < 2 * (M + X) or s.get('rpm') else j, max(3, (b - a) / 2); Z = monta(Y, c, w, M, X, L, rg); N = Y.shape[1]; e = np.sqrt((Z ** 2).mean(1)); e = gaussian_filter1d(e, 2, mode='nearest') + 1e-9; Z = Z / e[:, None]
    y = bucle(Z, 0, M, X, rpm, r0, s['b'], ruido=s.get('ruido', cf.get('ruido', .35)), corte=cf.get('corte', 55), formante=s.get('fo', cf.get('fo', .5)), resta=s.get('resta', 1.), plano=True); return y, dict(rpm=M * 120 * SR / len(y), de=s['i'], r0=r0, M=M)
