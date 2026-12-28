"""Monoplaza de efecto suelo (medidas de 2026). Partes por material: P pintura · K carbono · N negro mate · M metal · H halo · C cámara · T traje · S cinturones · E espejo · flap (pivota) · ala (alerón delantero, se rompe)"""
import sys, time
from nucleo import *
ZA, ZB = 1.853, -1.547
def monta(lod=0, estilo='f1', prueba=False):
    f2 = estilo == 'f2'; v10 = estilo == 'v10'; fe = estilo == 'fe'; h = [.0075, .013][lod] * (1.6 if prueba else 1); nq = lambda a, b: a if not lod else b; LIGERO[0] = lod; R = {k: [] for k in ('P', 'K', 'N', 'M', 'H', 'C', 'T', 'S', 'E')}; al = {'P': [], 'K': []}
    # ── carrocería: monocasco, cubierta de motor y pontones fundidos ──
    tub = Tubo([(2.95, .235, .07, .03, .028, 2.4), (2.86, .243, .1, .05, .045, 2.6), (2.6, .287, .122, .068, .064, 2.8), (2.3, .352, .142, .092, .092, 3), (2.05, .41, .163, .12, .115, 3.3), (1.853, .445, .178, .14, .13, 3.7), (1.6, .465, .195, .15, .145, 4), (1.2, .475, .226, .16, .17, 4.2), (.8, .472, .276, .172, .21, 4.2), (.5, .463, .318, .188, .24, 4.2), (.1, .46, .335, .2, .25, 4.2), (-.3, .46, .328, .19, .25, 4), (-.6, .45, .285, .17, .24, 3.5), (-1, .42, .2, .14, .2, 3), (-1.5, .36, .12, .1, .12, 2.8), (-1.82, .335, .08, .07, .07, 2.6)], 'y w a b n')
    if v10: tub = Tubo([(2.9, .40, .06, .03, .028, 2.4), (2.8, .405, .095, .05, .045, 2.6), (2.5, .435, .115, .07, .07, 2.8), (2.2, .47, .135, .09, .095, 3), (1.853, .5, .165, .115, .13, 3.6), (1.4, .505, .195, .125, .16, 4), (.9, .5, .25, .14, .2, 4.2), (.5, .48, .3, .165, .24, 4.2), (.1, .47, .31, .18, .25, 4.2), (-.3, .46, .3, .18, .25, 4), (-.6, .44, .25, .17, .24, 3.5), (-1, .4, .18, .14, .2, 3), (-1.5, .34, .11, .1, .12, 2.8), (-1.82, .32, .075, .07, .07, 2.6)], 'y w a b n')
    if fe: tub = Tubo([(2.98, .16, .03, .02, .02, 2.2), (2.8, .19, .08, .04, .04, 2.6), (2.4, .27, .13, .075, .08, 2.8), (2.0, .35, .17, .11, .13, 3), (1.853, .38, .18, .125, .145, 3.2), (1.4, .43, .22, .15, .19, 3.6), (.8, .47, .3, .165, .24, 3.8), (.5, .47, .35, .17, .27, 3.8), (.1, .47, .39, .18, .3, 3.6), (-.3, .46, .42, .19, .3, 3.4), (-.8, .43, .4, .17, .27, 3.2), (-1.3, .38, .3, .14, .2, 3), (-1.75, .34, .16, .1, .12, 2.8)], 'y w a b n')
    cap = Tubo([(-.17, .872, .112, .08, .078, 2.7), (-.3, .862, .128, .088, .12, 2.7), (-.6, .785, .15, .128, .2, 2.4), (-1, .665, .152, .148, .2, 2.3), (-1.4, .535, .125, .138, .16, 2.3), (-1.75, .44, .094, .1, .1, 2.3), (-1.97, .412, .074, .07, .07, 2.3)], 'y w a b n')
    if v10: cap = Tubo([(-.12, .915, .1, .1, .09, 2.3), (-.3, .9, .115, .11, .14, 2.4), (-.6, .8, .13, .15, .2, 2.4), (-.95, .63, .135, .15, .2, 2.3), (-1.3, .49, .115, .13, .16, 2.3), (-1.75, .4, .08, .09, .09, 2.3), (-1.97, .375, .06, .06, .06, 2.3)], 'y w a b n')
    if fe: cap = Tubo([(-.17, .84, .1, .07, .07, 2.5), (-.35, .82, .12, .085, .12, 2.5), (-.8, .7, .13, .13, .2, 2.4), (-1.3, .52, .11, .12, .16, 2.3), (-1.75, .4, .08, .08, .1, 2.3)], 'y w a b n')
    hombro = Tubo([(-.1, .7, .2, .06, .12, 2.6), (-.3, .69, .23, .09, .14, 2.6), (-.7, .6, .23, .11, .16, 2.5), (-1.1, .5, .17, .1, .14, 2.4), (-1.5, .41, .11, .08, .1, 2.4)], 'y w a b n')
    pod = Tubo([(.5, .478, .158, .094, .1, 4.4, .505), (.38, .474, .186, .112, .13, 4, .51), (.1, .455, .207, .122, .2, 3.4, .5), (-.3, .41, .203, .112, .21, 3, .465), (-.7, .35, .172, .1, .18, 2.8, .39), (-1.1, .29, .122, .086, .14, 2.6, .295), (-1.5, .25, .068, .062, .1, 2.4, .205)], 'y w a b n x')
    if v10: pod = Tubo([(.62, .455, .175, .16, .15, 4.4, .5), (.45, .455, .2, .175, .17, 4, .51), (.1, .43, .205, .17, .2, 3.6, .5), (-.4, .37, .185, .14, .19, 3.2, .45), (-.9, .29, .13, .1, .14, 2.8, .34), (-1.3, .24, .07, .07, .09, 2.4, .22)], 'y w a b n x')
    if fe: pod = Tubo([(.55, .37, .14, .09, .12, 3.4, .5), (.3, .37, .2, .1, .16, 3.2, .52), (-.2, .35, .24, .1, .18, 3, .5), (-.8, .31, .2, .09, .15, 2.8, .42), (-1.3, .27, .1, .07, .11, 2.6, .3)], 'y w a b n x')
    soc = Tubo([(.9, .205, .2, .15, .2, 2.6, .86), (.45, .2, .235, .165, .2, 2.5, .8), (0, .185, .215, .15, .2, 2.4, .8), (-.45, .16, .17, .115, .16, 2.3, .78), (-.9, .13, .1, .07, .12, 2.2, .72), (-1.1, .12, .02, .02, .02, 2, .7)], 'y w a b n x')
    boca = Tubo([(.62, .487, .132, .069, .066, 4.6, .515), (.4, .482, .135, .072, .07, 4.4, .515), (.05, .46, .12, .07, .08, 3.6, .5)], 'y w a b n x'); toma = Tubo([(-.05, .876, .083, .054, .052, 2.7), (-.45, .866, .08, .05, .05, 2.6)], 'y w a b n'); cola = Tubo([(-2.2, .412, .058, .053, .053, 2.3), (-1.72, .418, .06, .05, .05, 2.3)], 'y w a b n')
    if v10: boca = Tubo([(.75, .46, .145, .125, .115, 4.4, .51), (.45, .455, .15, .13, .12, 4.2, .515), (.1, .43, .13, .12, .12, 3.6, .5)], 'y w a b n x'); toma = Tubo([(.05, .925, .074, .078, .07, 2.3), (-.4, .905, .07, .07, .065, 2.3)], 'y w a b n')
    if fe: boca = Tubo([(.7, .375, .11, .05, .05, 4, .5), (.15, .36, .1, .05, .05, 3.4, .5)], 'y w a b n x'); toma = Tubo([(-.05, .845, .07, .045, .045, 2.6), (-.4, .83, .065, .04, .04, 2.6)], 'y w a b n')
    CAB = redondea([(.13, .7), (.2, .5), (.238, .2), (.225, -.02), (.15, -.15), (-.15, -.15), (-.225, -.02), (-.238, .2), (-.2, .5), (-.13, .7)], .09, 4)
    cab = lambda x, y, z: inter(poligono(x, z, CAB), .43 - y, .03)
    base = lambda x, y, z: corta(une(une(une(tub(x, y, z), cap(x, y, z), .07), hombro(x, y, z), .06), pod(x, y, z, .03), .075), soc(x, y, z), .05)
    huecos = lambda x, y, z: np.minimum(np.minimum(cab(x, y, z), boca(x, y, z, .01)), np.minimum(toma(x, y, z, .01), cola(x, y, z, .01)))
    cuerpo = lambda x, y, z: corta(base(x, y, z), huecos(x, y, z), .009)
    v, t = malla(cuerpo, ((0, .78), (.08, 1.0), (-2.05, 3.0)), h); c = v[t].mean(1); d = grad(cuerpo, c); d /= np.linalg.norm(d, axis=1)[:, None]; q = c + d * .0; neg = huecos(q[:, 0], q[:, 1], q[:, 2]) < .0035
    for m, k, ob in ((~neg, 'P', nq(15500, 2300)), (neg, 'N', nq(2600, 420))): w = simplifica(*compacta(v, t[m]), ob); R[k].append(espejo(*w))
    alto = lambda x, z, y0=.2, y1=1.05: _raiz(cuerpo, x, z, y0, y1)
    # ── reposacabezas, piloto y cinturones ──
    rep = lambda x, y, z: inter(corta(inter(poligono(x, z, CAB) + .006, .7 + .045 * np.clip((.1 - z) / .25, 0, 1) - .03 * np.clip((z - .1) / .5, 0, 1) - y, .02) * 1.0 if False else np.maximum(poligono(x, z, CAB) + .006, y - (.692 + .05 * np.clip((.1 - z) / .25, 0, 1) - .035 * np.clip((z - .1) / .5, 0, 1))), inter(poligono(x, z, CAB) + .062, .45 - y, .01), .018), .5 - y, .01)
    w = malla(rep, ((0, .26), (.48, .78), (-.18, .5)), h * .9); R['N'].append(espejo(*simplifica(*w, nq(1100, 200))))
    for s in (1, -1):
        R['T'].append(cano(spline([(s * .1, .55, -.02), (s * .19, .575, .02), (s * .215, .54, .14), (s * .19, .5, .27), (s * .15, .54, .4)], nq(18, 8)), np.linspace(.075, .042, nq(18, 8)), nq(12, 7))); R['N'].append(cano([(s * .15, .54, .4), (s * .128, .57, .45), (s * .118, .59, .475)], [.043, .046, .036], nq(12, 7))); R['S'].append(cano(spline([(s * .075, .655, -.1), (s * .08, .652, -.03), (s * .06, .6, .05), (s * .03, .52, .1)], nq(12, 6)), .026, 8, plano=.14))
    R['T'].append(cano([(0, .4, .05), (0, .5, .02), (0, .6, -.02), (0, .635, -.03)], [.15, .17, .12, .07], nq(18, 8)))
    # ── suelo, difusor, derivas y tabla lateral ──
    ex = curva([(1.2, .36), (1.08, .56), (.95, .66), (.7, .72), (.3, .745), (-.5, .75), (-.95, .73), (-1.08, .66), (-1.2, .5), (-1.35, .44), (-2.0, .43)]); G = []
    for z in np.linspace(1.2, -2.0, nq(56, 14)):
        X = float(ex(np.array([z]))[0]); fil = []
        for u in np.linspace(0, 1, nq(18, 6)): x = X * u; y = .062 + .11 * max(0, (z - .82) / .38) ** 1.6 * min(1, max(0, (x - .2) / .12)) + .012 * max(0, u - .93) / .07 * (z > -.95) + .215 * max(0, (-1.32 - z) / .68) ** 1.35; fil.append((x, y, z))
        G.append(fil)
    v, t = rejilla(G); o = aBlender(v, t); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .011; m.offset = 1; w = deBlender(o); quita(o); w = orienta(espejo(*w)); R['K'].append(w); R['K'].append(bloque((0, .05, -.1), (.15, .012, 1.0), .004))
    for i, x in enumerate((.27, .36, .45, .54)): pl = placa(redondea([(1.17 - i * .035, .07), (.72, .06), (.7, .1), (.9 - i * .02, .19), (1.15 - i * .04, .2)], .03), .007, 'x'); vv = pl[0].copy(); vv[:, 0] = x + (vv[:, 2] - .7) * (-.06 - i * .015) + vv[:, 0]; R['K'].append(espejo(vv, pl[1]))
    if v10:
        for x, z0, z1, yt in ((.42, 1.25, .72, .42), (.56, 1.05, .62, .5)): pl = placa(redondea([(z0, .1), (z1, .09), (z1 - .04, yt), (z0 - .16, yt - .05), (z0 - .02, .24)], .05), .008, 'x'); vv = pl[0].copy(); vv[:, 0] += x + (z0 - vv[:, 2]) * .22; R['K'].append(espejo(vv, pl[1]))
    elif not f2 and not fe:
        for i in range(4): pl = placa(redondea([(.98 - i * .085, .1 + i * .012), (.925 - i * .085, .1 + i * .012), (.87 - i * .085, .4 - i * .03), (.92 - i * .085, .41 - i * .03)], .018), .006, 'x'); vv = pl[0].copy(); vv[:, 0] += .715 + .02 * i - (vv[:, 1] - .1) * .12; R['K'].append(espejo(vv, pl[1]))
        for y, z0, z1 in ((.13, .99, .62), (.34, .9, .56)): R['K'].append(espejo(*placa(redondea([(.69, z0), (.735, z0 - .03), (.775, z1), (.72, z1)], .015), .007, 'y', y)))
        R['K'].append(espejo(*ala([{'x': .735, 'y': .115, 'z': .42, 'c': .1, 'ang': .12, 'esp': .07}, {'x': .79, 'y': .118, 'z': .39, 'c': .1, 'ang': .12, 'esp': .07}], 6)))
        for i in range(5): R['K'].append(espejo(*placa(redondea([(.2 - i * .16, .075), (.09 - i * .16, .075), (.075 - i * .16, .125), (.17 - i * .16, .125)], .01), .005, 'x', .762)))
    for x in (0, .13, .26): pl = placa(redondea([(-1.4, .07), (-1.96, .1), (-2.03, .27), (-1.78, .16)], .02), .006, 'x'); vv = pl[0].copy(); vv[:, 0] += x; R['K'].append((vv, pl[1])); x and R['K'].append(mueve(pl, (-x, 0, 0)))
    R['K'].append(espejo(*placa(redondea([(-1.36, .07), (-2.02, .08), (-2.06, .31), (-1.72, .25)], .03), .008, 'x', .432)))
    # ── alerón delantero: tres planos, derivas curvas y soportes ──
    sp = .9 if not f2 else .93; sp = .88 if v10 else sp; X = [0, .11, .24, .42, .6, .76, .86, sp - .01]; le = lambda x: 2.985 - .3 * (x / sp) ** 1.7; ns = nq(11, 4); el = []
    el.append(('K', ala([{'x': x, 'y': .135 - .05 * min(1, x / .35) ** 1.5 + .045 * max(0, (x - .6) / .3) ** 2, 'z': le(x), 'c': .25 - .05 * x, 'ang': .06 + .05 * x, 'esp': .11, 'comba': .05} for x in X], ns)))
    for j, (dz, dy, a0, a1, c0, c1) in enumerate(((.205, .035, .34, .2, .17, .14), (.335, .098, .62, .34, .15, .115), (.44, .17, .8, .45, .11, .09))[:1 if fe else 2 if v10 else 3 if f2 else 2]): el.append(('P', ala([{'x': x, 'y': .128 - .045 * min(1, x / .35) ** 1.5 + dy * (1 - .42 * max(0, (x - .4) / .5)) + .05 * max(0, (x - .55) / .35) ** 2, 'z': le(x) - dz + .05 * (x / sp) ** 2, 'c': c0 + (c1 - c0) * x / sp, 'ang': a0 + (a1 - a0) * (x / sp) ** 1.4, 'esp': .1, 'comba': .07} for x in [.105 + .02 * j] + X[2:]], ns)))
    for k, m in el: al[k].append(espejo(*m))
    pl = placa(redondea([(2.78, .055), (2.24, .05), (2.2, .15), (2.27, .29), (2.42, .315), (2.62, .24), (2.77, .13)], [.02, .03, .03, .05, .06, .08, .04]), .009, 'x', 0, .003); vv = pl[0].copy(); vv[:, 0] += sp + .045 * np.clip((2.62 - vv[:, 2]) / .42, 0, 1) ** 2 - .03 * np.clip((vv[:, 1] - .1) / .2, 0, 1); al['P'].append(espejo(vv, pl[1])); al['K'].append(espejo(*placa(redondea([(sp - .05, 2.78), (sp + .01, 2.76), (sp + .055, 2.28), (sp - .02, 2.23)], .02), .008, 'y', .055))); al['K'].append(espejo(*ala([{'x': sp - .005, 'y': .16, 'z': 2.6, 'c': .19, 'ang': .3, 'esp': .07}, {'x': sp + .05, 'y': .185, 'z': 2.55, 'c': .15, 'ang': .34, 'esp': .07}], 6)))
    for x in (.62, .36): al['K'].append(espejo(*placa(redondea([(2.78, .085), (2.45, .1), (2.42, .19), (2.55, .17)], .02), .005, 'x', x)))
    al['K'].append(espejo(*placa(redondea([(2.93, .125), (2.68, .115), (2.62, .24 if not v10 else .4), (2.86, .22 if not v10 else .39)], .02), .013, 'x', .066)))
    # ── alerón trasero, cuellos de cisne, estructura de choque y luz ──
    sr = .485; XR = [0, .16, .32, .43, sr]; bj = lambda x: -.035 * math.cos(min(1, x / sr) * math.pi / 2) ** 1.4; R['P' if f2 else 'K'].append(espejo(*ala([{'x': x, 'y': .815 + bj(x), 'z': -1.84, 'c': .25, 'ang': .17, 'esp': .11, 'comba': .085} for x in XR], ns)))
    fl = [espejo(*ala([{'x': x, 'y': .862 + bj(x) * .6, 'z': -2.075, 'c': .125, 'ang': .72, 'esp': .1, 'comba': .08} for x in XR], ns))]
    if not f2 and not v10 and not fe: fl.append(espejo(*ala([{'x': x, 'y': .93 + bj(x) * .35, 'z': -2.155, 'c': .085, 'ang': 1.02, 'esp': .1, 'comba': .06} for x in XR], nq(9, 5)))); fl.append(bloque((0, .925, -2.12), (.022, .03, .05), .008))
    piv = np.array([0, .87, -2.09], F); fl = junta(fl); fl = (fl[0] - piv, fl[1])
    pl = placa(redondea([(-1.75, .44), (-2.06, .4), (-2.2, .52), (-2.235, .74), (-2.25, .985), (-1.86, .955), (-1.79, .86), (-1.77, .62)], [.05, .06, .08, .1, .03, .05, .05, .05]), .009, 'x', sr, .003); R['P'].append(espejo(*pl))
    for i in range(3): R['K'].append(espejo(*placa([(-2.2 - .004 * i, .6 + i * .05), (-2.255 - .004 * i, .6 + i * .05), (-2.258 - .004 * i, .628 + i * .05), (-2.2 - .004 * i, .628 + i * .05)], .006, 'x', sr)))
    if v10: R['K'].append(espejo(*ala([{'x': x, 'y': .4, 'z': -1.84, 'c': .22, 'ang': .22, 'esp': .1, 'comba': .07} for x in (0, .25, sr)], ns))); R['K'].append(placa(redondea([(-1.7, .34), (-1.95, .34), (-2.02, .8), (-1.86, .8)], .02), .014, 'x', .05)); R['K'].append(placa(redondea([(-1.7, .34), (-1.95, .34), (-2.02, .8), (-1.86, .8)], .02), .014, 'x', -.05))
    for x in (() if v10 else (.075, -.075)): R['K'].append(cano(spline([(x, .42, -1.68), (x, .62, -1.71), (x, .84, -1.77), (x, .905, -1.86), (x, .872, -1.93), (x, .805, -1.95)], nq(26, 7)), .03, nq(12, 5), plano=.3))
    ch = Tubo([(-1.6, .325, .075, .07, .07, 3), (-1.95, .31, .055, .05, .05, 3.4), (-2.3, .305, .04, .045, .045, 4)], 'y w a b n'); w = malla(lambda x, y, z: ch(x, y, z, .015), ((0, .1), (.2, .42), (-2.32, -1.58)), h * 1.2); R['K'].append(espejo(*simplifica(*w, nq(500, 120)))); R['N'].append(bloque((0, .305, -2.305), (.032, .05, .008), .004)); luz = [bloque((0, .305, -2.314), (.026, .042, .004), .003)] + [bloque((s * (sr + .001), .74, -2.245), (.004, .085, .004), .002) for s in (1, -1)]
    R['M'].append(torno([(0, .046), (.0, .052), (.24, .052), (.24, .046), (.02, .04)], nq(24, 12))); v, t = R['M'][-1]; R['M'][-1] = (np.c_[v[:, 1], v[:, 2] + .418, -1.93 - v[:, 0]].astype(F), t[:, ::-1])
    if v10: # deflectores y chimeneas de la época
        R['P'].append(espejo(*placa(redondea([(-.05, .5), (-.42, .48), (-.4, .72), (-.2, .74)], .06), .06, 'x', .5, .02))); R['P'].append(espejo(*ala([{'x': .55, 'y': .5, 'z': -.72, 'c': .28, 'ang': .35, 'esp': .08}, {'x': .74, 'y': .49, 'z': -.78, 'c': .22, 'ang': .4, 'esp': .08}], 6))); R['P'].append(espejo(*placa(redondea([(-.72, .4), (-1.05, .46), (-1.05, .66), (-.8, .56)], .04), .009, 'x', .745)))
        for x in (.2,): R['M'].append(espejo(*cano(spline([(x, .5, -.8), (x, .56, -.95), (x - .01, .57, -1.12)], 10), .042, 12)))
    if fe: # colas verticales del eléctrico
        pl = placa(redondea([(-.95, .4), (-2.2, .34), (-2.34, .78), (-2.1, .84), (-1.5, .62)], [.1, .05, .05, .06, .2]), .014, 'x', .47, .004); R['P'].append(espejo(*pl))
    # ── aleta, halo, espejos, cámaras y sensores ──
    aleta = placa(redondea([(-.5, .9), (-1.0, .872), (-1.5, .8), (-1.7, .74), (-1.72, .5), (-1.2, .52), (-.6, .74)], [.05, .2, .1, .03, .05, .05, .05]), .009, 'x', 0, .003)
    m = nq(46, 18); C = spline([(.262, .655, -.27), (.285, .78, -.13), (.292, .862, .06), (.262, .902, .28), (.165, .922, .47), (0, .928, .555), (-.165, .922, .47), (-.262, .902, .28), (-.292, .862, .06), (-.285, .78, -.13), (-.262, .655, -.27)], m)
    if v10: C = spline([(.24, .68, -.12), (.2, .72, -.16), (0, .73, -.17), (-.2, .72, -.16), (-.24, .68, -.12)], nq(14, 7))
    R['H'].append(cano(C, .0245 if not v10 else .03, nq(12, 7), plano=1.25)); v10 or R['H'].append(cano(spline([(0, .93, .545), (0, .84, .615), (0, .74, .7), (0, .63, .79)], nq(14, 6)), np.linspace(.03, .042, nq(14, 6)), nq(12, 7), plano=.36))
    for s in (1,):
        es = lambda x, y, z: inter(caja(x, y, z, (.6, .715, .69), (.092, .036, .05), .03), z * 0 + (.655 - z), .004); w = malla(es, ((.48, .72), (.66, .77), (.63, .76)), h * .8, False); R['P'].append(espejo(*simplifica(*w, nq(420, 110)))); R['E'].append(espejo(*bloque((.6, .715, .654), (.078, .026, .002), .001)))
        R['K'].append(espejo(*cano([(.27, .6, .66), (.42, .655, .7), (.56, .69, .7)], .014, 8, plano=.35))); R['K'].append(espejo(*cano([(.5, .56, .5), (.6, .62, .6), (.66, .69, .68)], .012, 8, plano=.35)))
    R['C'].append(bloque((0, 1.005, -.24), (.075, .021, .05), .012)); R['K'].append(placa(redondea([(-.2, .93), (-.29, .93), (-.27, 1.0), (-.21, 1.0)], .01), .014, 'x')); R['K'].append(cano([(0, .955, -.17), (0, .985, -.165)], .004, 6)); 
    for z, a in ((1.42, .07), (1.28, .05)): R['N'].append(cano([(0, .6, z), (0, .62 + a, z - .012)], .0045, 6))
    R['N'].append(cano([(.05, .6, 1.62), (.05, .65, 1.63), (.05, .665, 1.7)], .004, 6)); R['K'].append(espejo(*bloque((.205, .42, 2.12), (.03, .018, .05), .01)))
    if lod: R['K'] = [w for w in R['K'] if len(w[1]) > 12 or w[0][:, 1].max() > .2]
    # ── branquias de refrigeración sobre los pontones ──
    if not lod and not fe:
        for i in range(6 if v10 else 9):
            z = -.16 - i * .072; P = [(x, alto(x, z) + .0035, z + (x - .3) * .25) for x in np.linspace(.27 + i * .004, .43 - i * .012, 7)]; R['N'].append(espejo(*cano(P, .0105, 6, plano=.35, giro=.5)))
    # ── suspensión con perfil, ejes y conductos de freno ──
    br = lambda p, q, c=.024: R['K'].append(espejo(*cano(np.linspace(p, q, 3), c, nq(10, 5), plano=.3)))
    for p, q, c in (((.15, .535, ZA + .2), (.7, .505, ZA + .01), .026), ((.16, .515, ZA - .3), (.7, .5, ZA - .02), .026), ((.13, .285, ZA + .22), (.72, .2, ZA + .02), .028), ((.16, .275, ZA - .28), (.72, .195, ZA - .03), .028), ((.15, .54, ZA - .02), (.69, .235, ZA), .02), ((.14, .37, ZA + .13), (.71, .33, ZA + .12), .018), ((.1, .47, ZB + .3), (.64, .5, ZB + .02), .026), ((.085, .45, ZB - .2), (.64, .49, ZB - .03), .026), ((.1, .24, ZB + .34), (.66, .2, ZB + .03), .028), ((.07, .25, ZB - .2), (.66, .2, ZB - .04), .028), ((.1, .3, ZB + .08), (.62, .46, ZB + .03), .02)): br(p, q, c)
    R['M'].append(espejo(*cano([(.06, .345, ZB), (.6, .355, ZB)], .021, nq(12, 7))))
    G = {k: junta(L) for k, L in R.items() if L}; G['aleta'] = aleta; G['flap'] = fl; G['luz'] = junta(luz); G['alaP'] = junta(al['P']); G['alaK'] = junta(al['K']); return G, cuerpo
def _raiz(f, x, z, y0, y1):
    a, b = y1, y0; q = lambda y: float(f(np.array([x], F), np.array([y], F), np.array([z], F))[0]); ys = np.linspace(a, b, 60); 
    for i in range(59):
        if q(ys[i]) > 0 >= q(ys[i + 1]):
            hi, lo = ys[i], ys[i + 1]
            for _ in range(18): m = (hi + lo) / 2; hi, lo = (m, lo) if q(m) > 0 else (hi, m)
            return lo
    return b
def acaba(G, cuerpo, rayos): # normales exactas en la carrocería, por ángulo en lo demás, y sombreado
    P = {}
    for k, (v, t) in G.items(): P[k] = normales(np.asarray(v, F), np.asarray(t), 42 if k in ('P', 'N', 'T') else 34)
    piv = np.array([0, .87, -2.09], F); Q = {k: ((v + piv if k == 'flap' else v), n, t) for k, (v, n, t) in P.items()}; A = oclusion(Q, rayos); return {k: (*P[k], A[k]) for k in P}
if __name__ == '__main__':
    t0 = time.time(); lod = int(sys.argv[2]) if len(sys.argv) > 2 else 0; G, c = monta(lod, sys.argv[1] if len(sys.argv) > 1 else 'f1', 'p' in sys.argv); print({k: len(t) for k, (v, t) in G.items()}, 'total', sum(len(t) for v, t in G.values()), round(time.time() - t0, 1), 's'); np.save('/tmp/f1_prev.npy', np.array([G], dtype=object), allow_pickle=True)
