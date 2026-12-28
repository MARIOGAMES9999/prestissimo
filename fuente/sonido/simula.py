"""Compara la grabación real con el banco conduciendo la misma curva de vueltas: python simula.py salida.png banco:id:t0:t1:b …"""
import sys, json, subprocess; from motor import *; from fuentes import F; from PIL import Image, ImageDraw
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'recursos', '')
def banco(k):
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{SAL}son_{k}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout; return np.frombuffer(r, np.float32).astype(float), json.load(open(f'{SAL}son_{k}.json'))['L']
def toca(k, rpm, gas):
    x, L = banco(k); o = np.zeros(len(rpm)); ph = np.cumsum(rpm) / 120 / SR; lr = np.log(rpm)
    for c in (1, 0):
        B = sorted([l for l in L if l[0] == c], key=lambda l: l[1])
        if not B: continue
        R = np.log([l[1] for l in B]); w = gas if c and any(l[0] == 0 for l in L) else 1 - gas if any(l[0] == 0 for l in L) else np.ones(len(gas))
        for j, l in enumerate(B):
            g = np.ones(len(rpm)); 
            if j: u = np.clip((lr - R[j - 1]) / (R[j] - R[j - 1]), 0, 1); g *= np.sin(np.clip((u - .2) / .6, 0, 1) * np.pi / 2) ** .8
            if j < len(B) - 1: u = np.clip((lr - R[j]) / (R[j + 1] - R[j]), 0, 1); g *= np.cos(np.clip((u - .2) / .6, 0, 1) * np.pi / 2) ** .8
            m = g * w > 1e-4
            if not m.any(): continue
            T = l[1] / 120; pos = ((ph[m] / T) % l[3] + l[2]) * SR; i = pos.astype(int); f = pos - i; o[m] += (x[i] * (1 - f) + x[np.minimum(i + 1, len(x) - 1)] * f) * g[m] * w[m] * l[4]
    return o
if __name__ == '__main__':
    A = sys.argv[2:]; W, H = 840, 210; im = Image.new('RGB', (W * 2, (H + 14) * len(A))); d = ImageDraw.Draw(im)
    def esp(x, fm): f, t, Z = stft(x, SR, nperseg=4096, noverlap=4096 - max(128, len(x) // 850), nfft=8192); S = 20 * np.log10(np.abs(Z[f <= fm]) + 1e-7); S = np.clip((S - np.percentile(S, 40)) / (np.percentile(S, 99.8) - np.percentile(S, 40)), 0, 1)[::-1]; return Image.fromarray((S * 255).astype('uint8')).resize((W - 6, H))
    for q, a in enumerate(A):
        k, i, t0, t1, fm = a.split(':')[:5]; i = int(i); t0, t1, fm = float(t0), float(t1), float(fm); x = carga(i, t0, t1); G = []; F2 = F.get(k, [])
        for g in F2:
            if g['i'] == i and g['G'][0][0] >= t0 - .01 and g['G'][-1][0] <= t1 + .01: z = segmento(dict(g)); G += [(u, r, g['c'] == 'on') for u, r in zip(z['tc'][1:], z['r'] * g.get('esc', 1))]
        n = np.arange(len(x)) / SR + t0; P = a.split(':')[5:]
        if P: # pasada: mismas rpm fijas, velocidad y distancia que el coche real
            from construye import PAS, doppler; p = dict(PAS[i][int(P[0])]); p['v'] = p['kmh'] / 3.6; o = float(P[1]); G = [(u, doppler(u, p) * 60 / o, True) for u in np.arange(t0, t1, .01)]
        G.sort(); rp = np.interp(n, [g[0] for g in G], [g[1] for g in G]); ga = gaussian_filter1d(np.interp(n[::48], [g[0] for g in G], [float(g[2]) for g in G]), 8); y = toca(k, rp, np.interp(np.arange(len(n)), np.arange(len(ga)) * 48, ga))
        if P: dd = np.sqrt(p['d'] ** 2 + (p['v'] * (n - p['tc'])) ** 2); y = y * p['d'] / dd
        f_ = 2 ** np.arange(np.log2(90), np.log2(12000), 1 / 3); E1, E2 = (envolvente((np.fft.rfftfreq(len(q_), 1 / SR), np.abs(np.fft.rfft(q_)) ** 2), f_, 1 / 3) for q_ in (x, y)); dif = E1 - E2; dif -= np.median(dif); print(a, 'diferencia media por tercio de octava', round(float(np.abs(dif).mean()), 1), 'dB')
        im.paste(esp(x, fm), (0, q * (H + 14) + 14)); im.paste(esp(y, fm), (W, q * (H + 14) + 14)); d.text((4, q * (H + 14) + 1), f'REAL {k} {i}', fill=(255, 220, 80)); d.text((W + 4, q * (H + 14) + 1), f'JUEGO {k}', fill=(120, 255, 160))
    im.save(sys.argv[1])
