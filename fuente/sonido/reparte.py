"""Mide el carácter de cada pasada real y la asigna a la escudería cuyo motor se describe así"""
from construye import *
def rasgos(k):
    x = segmento(pasada(434048, k, 6, 3)); rg = np.random.default_rng(1); y, i = haz_bucle([x], float(np.median(x['r'])), 'on', dict(ruido=1, fo=0, resta=0), rg); Y = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); h = np.arange(len(Y)) / i['M']; arm = (np.abs(h - np.round(h)) < .06); m = (f > 150) & (f < 12000)
    med = Y[arm & (np.round(h) % 6 == 3) & m].sum(); ent = Y[arm & (np.round(h) % 6 == 0) & m].sum(); return dict(k=k, rpm=round(i['rpm']), arm=round(Y[arm & (f < 5000) & m].sum() / Y[(f < 5000) & m].sum(), 3), medio=round(10 * np.log10(med / ent), 1), agudo=round(10 * np.log10(Y[(f > 3500) & (f < 11000)].sum() / Y[m].sum()), 1), grave=round(10 * np.log10(Y[(f > 150) & (f < 420)].sum() / Y[m].sum()), 1), q=PAS[434048][k]['q'], niv=PAS[434048][k]['niv'])
if __name__ == '__main__':
    with Pool(4) as po: R = po.map(rasgos, range(18))
    for r in R: print(*[f'{a}={b}' for a, b in r.items()])
    L = [r for r in R if r['q'] >= 2.45]; E = {}; usa = lambda r: L.remove(r)
    def coge(clave, n): 
        q = sorted(L, key=clave)[:n]; [L.remove(r) for r in q]; return q
    a, = coge(lambda r: -r['agudo'], 1); h, = coge(lambda r: -r['grave'], 1); rb = coge(lambda r: -r['medio'], 2); me = coge(lambda r: -r['arm'], 4); fe = coge(lambda r: r['agudo'], 3)
    for t, r in zip(['audi'], [a]): E[t] = dict(m='aud', p=r['k'])
    E['aston'] = dict(m='hon', p=h['k'])
    for t, r in zip(['redbull', 'racingbulls'], rb): E[t] = dict(m='rbf', p=r['k'])
    for t, r in zip(['mercedes', 'mclaren', 'williams', 'alpine'], me): E[t] = dict(m='mer', p=r['k'])
    for t, r in zip(['ferrari', 'haas', 'cadillac'], fe): E[t] = dict(m='fer', p=r['k'])
    json.dump(E, open('equipos.json', 'w'), indent=0); print(E)
