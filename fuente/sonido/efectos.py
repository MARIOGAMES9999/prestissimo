"""Efectos sueltos y bucles de ambiente, también de grabaciones reales -> ../recursos/son_fx.mp3 / .json"""
import json, subprocess; from motor import *; from scipy.signal import find_peaks
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'recursos')
def hp(x, f): return sosfiltfilt(butter(3, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfiltfilt(butter(3, [a, b], 'band', fs=SR, output='sos'), x)
def suelto(i, t0, d, f=40, sub=.004, baj=.12):
    x = hp(carga(i, max(0, t0 - .02), None if t0 == 0 else t0 + d + .1), f); e = np.abs(x); k = int(np.argmax(e > e.max() * .25)); k = max(0, k - int(.004 * SR)); y = x[k:k + int(d * SR)].copy(); baj = min(baj, len(y) / SR * .5); n = int(sub * SR); y[:n] *= np.linspace(0, 1, n); n = int(baj * SR); y[-n:] *= np.linspace(1, 0, n) ** 2; return y / np.abs(y).max()
def lazo(i, tramos, d, f=60, X=.25, plano=1):
    """bucle largo: une tramos de la grabación con fundidos, iguala el nivel y cierra"""
    x = hp(carga(i), f); P = [x[int(a * SR):int(b * SR)] for a, b in tramos]; P = [p / np.sqrt((p ** 2).mean()) for p in P]; o = np.zeros(0); w = np.sin(np.linspace(0, np.pi / 2, int(X * SR))); q = 0
    while len(o) < (d + X) * SR:
        p = P[q % len(P)].copy(); q += 1
        if len(p) < 2 * len(w): continue
        if len(o): p[:len(w)] *= w; o[-len(w):] *= w[::-1]; o = np.concatenate([o[:-len(w)], o[-len(w):] + p[:len(w)], p[len(w):]])
        else: o = p
    n = int(d * SR); y = o[:n].copy(); m = len(w); y[:m] = y[:m] * w + o[n:n + m] * w[::-1]
    if plano: e = np.sqrt(np.maximum(np.fft.irfft(np.fft.rfft(y ** 2) * np.exp(-2 * (np.pi * np.fft.rfftfreq(n) * .12 * SR) ** 2), n), 1e-9)); y = y / np.clip(e, .25, None)
    return y / np.sqrt((y ** 2).mean())
def picos(i, t0, t1, n, d, sep=.12, f=70):
    x = hp(carga(i, t0, t1), f); e = gaussian_filter1d(np.abs(x), 60); p, q = find_peaks(e, distance=int(sep * SR), prominence=np.percentile(e, 90)); p = p[np.argsort(-q['prominences'])][:n]; return [t0 + k / SR - .006 for k in sorted(p)]
if __name__ == '__main__':
    U = {}; T = {}
    pops = [suelto(350672, t, .16, 90, baj=.09) for t in picos(350672, 0, 60, 5, .16)] + [suelto(457733, t, .15, 70, baj=.08) for t in picos(457733, 27.0, 29.5, 2, .15)] + [suelto(385935, 0, .3, 60, baj=.2)]
    for k, y in enumerate(pops): U[f'pop{k}'] = y
    U['choque'] = suelto(346299, 3.55, 2.2, 30, .001, 1.2); U['metal0'] = suelto(385937, 0, 1.0); U['metal1'] = suelto(121658, 0, 1.0); U['metal2'] = suelto(121655, 0, .8); U['plastico'] = suelto(385940, 0, .7); U['aterriza'] = suelto(385933, 0, .8)
    for k, t in enumerate(picos(33191, 0, 12, 3, .5, 1.0, 900)): x = hp(carga(33191, t - .1, t + .75), 700); y = x * np.interp(np.arange(len(x)) / SR, [0, .03, .6, .8], [0, 1, 1, 0]); U[f'pistola{k}'] = y / np.abs(y).max()
    U['valvula'] = suelto(73690, 0, .55, 500, .01, .35)
    U['marcha'] = suelto(385936, 0, .25)
    T['chirrido'] = lazo(325431, [(7.6, 11.1), (14.2, 18.6)], 3.2, 500); T['chirrido2'] = lazo(71738, [(6.2, 10.4)], 2.6, 600); T['grava'] = lazo(385934, [(.3, 3.4)], 2.2, 120); T['tierra'] = lazo(254216, [(11, 14.5)], 2.6, 90); T['roce'] = lazo(385939, [(.6, 6)], 2.4, 200)
    T['rodadura'] = lazo(383470, [(4, 14)], 4, 60); T['lluvia'] = lazo(168128, [(2, 12)], 4, 150); T['publico'] = lazo(221568, [(4, 11)], 5, 200)
    o = [np.concatenate([np.zeros(600), [.95], np.zeros(599)])]; pos = 1200; M = {}
    for D, l in ((U, 0), (T, 1)):
        for k, y in D.items(): g = .92 / np.abs(y).max(); P0 = 2400; z = np.concatenate([y[-P0:], y, y[:P0]]) * g if l else np.concatenate([np.zeros(300), y * g, np.zeros(900)]); o.append(z); M[k] = [l, round((pos + (P0 if l else 300)) / SR, 6), round(len(y) / SR, 6), round(1 / g, 4)]; pos += len(z)
    w = np.concatenate(o); sf.write('/tmp/son_fx.wav', w.astype(np.float32), SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/son_fx.wav', '-c:a', 'libmp3lame', '-b:a', '96k', '-compression_level', '0', f'{SAL}/son_fx.mp3'], check=True); json.dump(dict(U=M, dur=len(w) / SR), open(f'{SAL}/son_fx.json', 'w')); print(round(len(w) / SR, 1), 's', os.path.getsize(f'{SAL}/son_fx.mp3') // 1024, 'KB'); print({k: v[2] for k, v in M.items()})
