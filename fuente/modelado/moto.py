"""Moto de MotoGP: carenado con toma de aire y alerones, colín con aletas, horquilla, basculante y escapes.
Origen en el suelo, a mitad de la batalla; z hacia delante. Las ruedas y el piloto los pone el juego."""
import sys, json, pathlib, time; from nucleo import *; import nucleo
ZD, YD, ZT, YT = .74, .298, -.71, .322 # ejes delantero y trasero
nariz = Tubo([(.14, .775, .222, .165, .26, 2.8), (.30, .785, .232, .16, .27, 2.8), (.46, .79, .222, .148, .25, 2.7), (.62, .79, .194, .124, .20, 2.6), (.75, .782, .158, .098, .145, 2.5), (.85, .77, .122, .074, .10, 2.5), (.91, .76, .088, .052, .066, 2.4), (.945, .752, .046, .028, .034, 2.2), (.957, .75, .012, .008, .01, 2)], 'y w a b n')
cuerpo_ = Tubo([(-.20, .52, .16, .22, .20, 2.7), (-.08, .54, .20, .28, .24, 2.9), (.08, .575, .217, .29, .27, 3), (.24, .62, .221, .28, .28, 3), (.38, .66, .208, .24, .26, 2.8), (.50, .70, .178, .19, .21, 2.6), (.60, .74, .13, .13, .14, 2.4)], 'y w a b n')
panza = Tubo([(-.42, .285, .05, .05, .07, 2.4), (-.33, .29, .11, .09, .10, 2.6), (-.15, .315, .168, .15, .145, 2.8), (.05, .37, .198, .22, .20, 2.9), (.22, .44, .21, .28, .25, 2.9), (.36, .52, .196, .26, .25, 2.7), (.47, .60, .15, .2, .2, 2.5)], 'y w a b n')
deposito = Tubo([(-.27, .845, .085, .05, .1, 2.3), (-.18, .87, .128, .075, .14, 2.5), (-.04, .915, .168, .092, .17, 2.6), (.10, .945, .182, .092, .18, 2.7), (.22, .94, .172, .08, .18, 2.6), (.33, .905, .13, .06, .15, 2.4)], 'y w a b n')
colin = Tubo([(-.955, 1.012, .02, .014, .02, 2), (-.90, 1.008, .058, .034, .045, 2.4), (-.80, .992, .088, .052, .07, 2.7), (-.68, .965, .106, .06, .085, 2.8), (-.56, .925, .112, .056, .085, 2.7), (-.45, .885, .118, .036, .08, 2.6), (-.30, .855, .12, .026, .09, 2.5), (-.18, .85, .115, .026, .1, 2.4)], 'y w a b n')
def hueco_rueda(x, y, z): r = np.sqrt((y - YD) ** 2 + (z - ZD) ** 2) - .352; return np.maximum(r, np.abs(x) - .098)
def bulto(x, y, z): return une(une(nariz(x, y, z, .015), cuerpo_(x, y, z, .02), .06), panza(x, y, z, .02), .045)
def carenado(x, y, z):
    d = bulto(x, y, z); d = corta(d, hueco_rueda(x, y, z), .012)
    boca = np.maximum(elipse(x, y - .752, .074 + (.94 - z) * .10, .030 + (.94 - z) * .07, 3.2), .72 - z); d = corta(d, boca, .006) # toma de aire
    agujero = np.maximum(np.maximum(np.abs(x) - .172, poligono(z, y, HUECO)), -9); d = corta(d, agujero, .008) # hueco para el depósito y las manos
    d = np.maximum(d, -poligono(z, y, ATRAS)) # borde trasero en diagonal
    d = np.maximum(d, -np.maximum(bulto(x, y, z) + .011, np.maximum(z - .34, .26 - y))) # hueco por dentro
    sal = np.maximum(poligono(z, y, SALIDA), .10 - np.abs(x)); return corta(d, sal, .006) # salida del aire caliente
ATRAS = redondea([(-.6, .455), (-.17, .455), (-.10, .62), (.02, .80), (.06, 1.4), (-.9, 1.4)], .05, 5)
PANEL = redondea([(.52, .82), (.30, .86), (.02, .74), (-.12, .52), (-.02, .33), (.24, .30), (.44, .50)], .06, 5)
HUECO = redondea([(.44, 1.2), (.40, .86), (.28, .80), (-.05, .76), (-.6, .72), (-.6, 1.2)], .03, 4)
SALIDA = redondea([(.10, .66), (.23, .69), (.20, .50), (.03, .43), (.02, .52)], .03, 4)
def tapa(x, y, z): d = deposito(x, y, z, .02); s = np.abs(np.sqrt(np.maximum(x * x, 1e-9)) - .15) ; return corta(d, esfera(np.abs(x), y, z, (.235, .86, -.13), (.085, .10, .17)), .03) # huecos para las rodillas
def cola(x, y, z): d = colin(x, y, z, .015); return corta(d, np.maximum(caja(x, y, z, (0, 1.02, -.42), (.085, .075, .16), .03), -9), .025) # asiento rebajado y tope
cupula_ = Tubo([(.17, .925, .172, .19, .04, 2.5), (.28, .925, .176, .172, .04, 2.5), (.42, .92, .162, .128, .04, 2.4), (.56, .90, .13, .078, .04, 2.3), (.68, .872, .085, .034, .03, 2.2), (.73, .855, .04, .012, .02, 2)], 'y w a b n')
def guarda(x, y, z): # guardabarros delantero
    r = np.sqrt((y - YD) ** 2 + (z - ZD) ** 2); a = np.arctan2(y - YD, z - ZD); d = np.abs(np.sqrt((np.maximum(r - .262, 0)) ** 2 + x * x * .9) - .073) - .0035; return np.maximum(np.maximum(np.maximum(d, .285 - r), np.abs(a - 1.72) - .92), np.abs(x) - .073)
def saca(f, lim, h, n, mit=True): v, t = malla(f, lim, h, mit); v, t = simplifica(v, t, n); return espejo(v, t) if mit else (v, t)
def corte(m, f, si): v, t = m; c = v[t].mean(1); q = f(*c.T); return compacta(v, t[q if si else ~q])
def monta(lod):
    nucleo.LIGERO[0] = lod; q = lambda a, b: b if lod else a; h = q(.0062, .013); G = {}; nv = q(12, 6)
    G['P'] = [saca(carenado, ((0, .3), (.13, .97), (-.44, .95)), h, q(5200, 900)), saca(tapa, ((0, .22), (.66, 1.06), (-.30, .36)), h, q(1300, 260)), saca(cola, ((0, .15), (.74, 1.08), (-.97, -.16)), h, q(1500, 280)), saca(guarda, ((0, .09), (.25, .72), (.3, 1.05)), h * .72, q(700, 130))]
    v, t = malla(lambda x, y, z: np.maximum(cupula_(x, y, z, .01), .015 - (cupula_(x, y, z, .01) + .02) - 9), ((0, .2), (.88, 1.13), (.16, .75)), h); m = simplifica(v, t, q(520, 110)); G['V'] = [corte(espejo(*m), lambda x, y, z: nariz(x, y, z) > .001, True)]
    # alerones delanteros en dos pisos, con deriva; aletas del colín
    A = [ala([dict(x=.12, y=.835, z=.80, c=.115, ang=-.16, esp=.1), dict(x=.24, y=.828, z=.785, c=.10, ang=-.2, esp=.1), dict(x=.325, y=.79, z=.76, c=.085, ang=-.22, esp=.1, rol=-.5), dict(x=.345, y=.74, z=.75, c=.085, ang=-.2, esp=.1, rol=-1.3)], q(10, 5)), ala([dict(x=.165, y=.665, z=.72, c=.11, ang=-.16, esp=.1), dict(x=.27, y=.662, z=.705, c=.095, ang=-.2, esp=.1), dict(x=.335, y=.70, z=.735, c=.085, ang=-.16, esp=.1, rol=.9), dict(x=.345, y=.75, z=.75, c=.085, ang=-.2, esp=.1, rol=1.3)], q(10, 5))]
    A += [ala([dict(x=.205, y=.42, z=.36, c=.16, ang=-.1, esp=.08), dict(x=.285, y=.40, z=.33, c=.12, ang=-.14, esp=.08)], q(8, 4))]
    A += [placa([(-.95, 1.03), (-.83, 1.035), (-.88, 1.115), (-.965, 1.12)], .006, 'x', .036 + .0, .001), placa([(-.90, .985), (-.79, .985), (-.86, 1.05), (-.93, 1.055)], .006, 'x', .088, .001)]
    G['alas'] = [ambos(m) for m in A]
    # chasis, basculante, mecánica
    K = [placa([(-.755, .352), (-.70, .37), (-.42, .46), (-.16, .47), (-.10, .40), (-.18, .33), (-.45, .345), (-.70, .285), (-.77, .30)], .034, 'x', .118, .006), bloque((.058, .40, -.23), (.06, .055, .055), .012), bloque((0, .46, .10), (.135, .17, .20), .03), placa([(.30, .74), (.12, .80), (-.16, .70), (-.20, .42), (-.10, .40), (.02, .62), (.26, .64)], .03, 'x', .135, .006)]
    K += [bloque((0, .915, .47), (.062, .04, .012), .006), placa([(-.30, .52), (-.21, .50), (-.23, .36), (-.31, .37)], .006, 'x', .165, .001), bloque((0, .60, .455), (.13, .13, .018), .006)]
    G['K'] = [ambos(m) if i not in (2, 4, 6) else m for i, m in enumerate(K)]
    di = np.array([0, .635, -.24]); di = di / np.linalg.norm(di)
    G['oro'] = [ambos(cano([(.102, .60, .624), (.102, .93, .50)], .0285, nv))]; G['M'] = [ambos(cano([(.102, .285, .743), (.102, .62, .616)], .021, nv)), ambos(bloque((.102, .30, .745), (.02, .05, .035), .008)), cano([(-.135, .322, -.71), (.135, .322, -.71)], .014, nv), cano([(-.115, .298, .74), (.115, .298, .74)], .012, nv)]
    G['M'] += [ambos(cano([(.10, .885, .515), (.20, .875, .475), (.335, .86, .40)], .011, nv)), ambos(cano([(.13, .405, -.27), (.235, .40, -.275)], .0085, nv)), ambos(bloque((0.0, .945, .505), (.115, .009, .032), .004))]
    G['N'] = [ambos(cano([(.225, .871, .462), (.35, .858, .392)], .0175, nv)), saca(lambda x, y, z: np.maximum(caja(x, y, z, (0, .895, -.42), (.088, .022, .135), .016), -9), ((0, .1), (.86, .93), (-.57, -.27)), h, q(200, 40))]
    G['N'] += [ambos(cano(spline([(.215, .885, .50), (.27, .885, .505), (.35, .87, .455), (.372, .862, .42)], q(12, 5)), .0062, 6))]
    # escapes: bajo y del colín
    G['E'] = [torno([(0, .031), (.004, .036), (.13, .034), (.20, .028)], q(20, 8)), cano(spline([(.02, .40, .10), (.09, .33, -.08), (.13, .315, -.28), (.145, .335, -.44)], q(16, 6)), .026, nv), cano(spline([(0, .55, -.12), (.055, .66, -.30), (.062, .82, -.50), (.055, .915, -.70)], q(16, 6)), .023, nv)]
    m = G['E'][0]; v = m[0][:, [1, 2, 0]] * np.array([1, 1, 1], F); G['E'][0] = orienta((v * np.array([1, 1, -1], F) + np.array([.148, .34, -.43], F), m[1])); G['E'].append(orienta((v * np.array([.92, .92, -.8], F) + np.array([.054, .92, -.70], F), m[1])))
    G['luz'] = [bloque((0, .982, -.945), (.022, .010, .004), .002)]
    return {k: junta([(np.asarray(v, F), np.asarray(t)) for v, t in L]) for k, L in G.items()}
if __name__ == '__main__':
    t0 = time.time()
    if len(sys.argv) > 1 and sys.argv[1] == 'p': G = monta(0); np.save('/tmp/t_moto.npy', np.array([{k if k != 'alas' else 'alaK': v for k, v in G.items()}], dtype=object), allow_pickle=True); print({k: len(t) for k, (v, t) in G.items()}, round(time.time() - t0), 's'); sys.exit()
    D = {}
    for lod, n in ((0, 'hi'), (1, 'lo')):
        G = monta(lod); P = {k: normales(v, t, 36) for k, (v, t) in G.items()}; ao = oclusion({k: p for k, p in P.items() if k != 'V'}, 40 if not lod else 24, .4); ao['V'] = np.ones(len(P['V'][0]), F); D[n] = empaqueta({k: (*p, ao[k]) for k, p in P.items()}); print(n, {k: len(p[2]) for k, p in P.items()}, len(D[n]['d']) // 1024, 'KB', round(time.time() - t0), 's', flush=True)
    D['info'] = {}; (pathlib.Path(__file__).parent.parent / 'recursos/mod_moto.json').write_text(json.dumps(D))
