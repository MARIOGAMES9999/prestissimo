// ───────────────────────── Clasificación: Q1, Q2 y Q3 con todos los coches rodando de verdad, o una vuelta lanzada contra quien va primero ─────────────────────────
// J.q guarda la sesión y c.q lo de cada coche. Estados de un coche: box, sale (vuelta de salida o de enfriar), lanza (cronometrada) y vuelve.
// Estados de la sesión: previa, verde, roja, bandera (a cuadros) y fin. Las pantallas están en 12i_clasif.js.
const TZP = 6, DUR_Q = { real: 1, media: .5, corta: .3 }; // metros entre muestras de una traza · parte de la duración oficial
const gaussQ = () => { let u = 0; for (let i = 0; i < 4; i++) u += Math.random(); return (u - 2) * 1.732; }, sinTiempo = t => !isFinite(t);
const hayClasif = () => esCarrera() && CFG.modo !== 'elim' && !J.humanos && !J.momento && !CFG.caos ? CFG.clasif | 0 : 0;
const trazaQ = () => { const n = Math.ceil(J.T.L / TZP) + 2, f = () => new Float32Array(n); return { n, k: -1, t: f(), x: f(), z: f(), p: f(), l: f() }; };
// Formato oficial: 18, 15 y 13 minutos, y con 22 coches caen seis en cada corte. En MotoGP, dos tandas de 15: diez directos a la Q2 y suben dos
function formatoQ(n, moto) {
  const tv = J.perfilYo.tiempo * 1.05, k = DUR_Q[CFG.clDur] ?? .5, seg = m => Math.round(Math.max(m * 60 * k, tv * 2.7 + 85)); // en circuitos larguísimos, lo justo para dos intentos
  if (n < 5) return [{ n: 'Q1', seg: seg(12), pasan: 0 }]; if (moto) { const q2 = Math.min(12, Math.max(4, Math.round(n * .55))); return [{ n: 'Q1', seg: seg(15), pasan: 2, dir: q2 - 2 }, { n: 'Q2', seg: seg(15), pasan: 0 }]; }
  const q3 = n >= 15 ? 10 : Math.max(3, Math.round(n * .48)), e1 = Math.ceil((n - q3) / 2); return [{ n: 'Q1', seg: seg(18), pasan: n - e1 }, { n: 'Q2', seg: seg(15), pasan: q3 }, { n: 'Q3', seg: seg(13), pasan: 0 }];
}
const ordQ = L => L.slice().sort((a, b) => (a.q.mejor === b.q.mejor ? 0 : a.q.mejor - b.q.mejor) || a.q.tMej - b.q.tMej || a.q.base - b.q.base);
const posQ = () => { const Q = J.q; return Q.G || [...ordQ(Q.en), ...(Q.dir || []), ...Q.fuera]; };
const iaLleva = c => !!c.ia && (!c.yo || !!J.iaYo), velQ = i => J.perfilYo.V[i], tvQ = () => J.perfilYo.tiempo * 1.06;
const combQ = v => J.mult ? clamp(v * J.T.L / 1000 * 1.16 * J.mult / AUTON * 1.05, .012, 1) : J.sim ? clamp(.035 * v, .05, .35) : 1;
const gomaQ = () => { const m = J.amb.mojado || 0; return m > .55 ? 'L' : m > .2 ? 'I' : 'B'; };
function gomasQ(c, k, u = 0, listas) { ponCompuesto(c, k); c.uso = [u, u, u, u]; c.temp = [84, 84, 84, 84]; const G = c.guardaM?.sim ? c.guardaM : c, S = G.sim; if (S) { const t = listas ? S.op : realDe(c.e).cal ? 82 : 62; S.ts = [t, t, t, t]; G.temp = [t, t, t, t]; const b = listas ? 420 : 220; S.tb = [b, b, b, b]; } }

async function iniciaClasificacion(tipo) {
  const L = J.coches, yo = J.yo, moto = !!yo.e.moto, Q = J.q = { tipo, moto, L, k: 0, F: tipo === 2 ? formatoQ(L.length, moto) : [{ n: 'Clasificación', seg: 0, pasan: 0 }], est: 'previa', t: 0, seg: 0, gar: 1, vel: 1, gB: J.amb.gBase || 1, mult0: J.mult, pen: 0, en: L.slice(), dir: [], fuera: [], tq: 0, nMej: 0, tOut: J.perfilYo.tiempo * 1.3 + 22, msg: [], av: {}, estorbos: new Set(), fan: CFG.clFan !== 0, foco: null, auto: 1, cam: 5 };
  J.fase = 'quali'; J.tCar = 0; J.pos = L.slice(); if (J.mult) J.mult = Math.min(J.mult, 1); // en clasificación, el desgaste siempre es el real
  L.forEach((c, i) => { c.q0 = { comp: c.comp, comb: c.comb, plan: (c.plan || []).slice() }; c.plan = []; c.fuera = c.yo ? 0 : 1; c.vuelta = -1; c.mejor = Infinity; c.ultima = null; const con = c.g?.st?.con ?? 82; c.q = { base: i, mejor: Infinity, tMej: 0, est: 'box', lanz: 0, nv: 0, nt: 0, sec: ['', '', ''], tz: trazaQ(), mz: null, k0: c.ia?.consist ?? 1, sig: (.0014 + (100 - con) * .00008) * (1 - .6 * (c.ia?.pro || 0)), perr: (.05 + (100 - con) * .0035) * (1 - .85 * (c.ia?.pro || 0)), jue: { B: 6, M: 2 }, usa: [], plan: [], hist: [], rit: 1, arm: [1, 2, 3, 5].map(n => ({ n, a: gaussQ() * [.0034, .0036, .003, .002][n > 3 ? 3 : n - 1], f: Math.random() * TAU })) }; });
  const R = L.filter(c => !c.yo); if (J.cl) preparaCieloQ(Q);
  if (tipo === 1) { await tandaRapida(R, 'Los rivales marcan sus tiempos'); ordenaLanzada(Q, R); }
  else if (Q.F[0].dir) { await tandaRapida(R, 'Repasando los entrenamientos del viernes'); const V = R.map(c => [c, c.q.mejor]).concat([[yo, J.rec?.m ?? Infinity]]).sort((a, b) => a[1] - b[1]).map(x => x[0]); Q.dir = V.slice(0, Q.F[0].dir); Q.en = V.slice(Q.F[0].dir); V.forEach((c, i) => c.q.base = i); }
  L.forEach(c => { if (tipo === 2) limpiaQ(c); c.fuera = c.yo ? 0 : 1; c.fantasma = false; }); Q.dentro = Q.en.includes(yo); aparcaYo(); if (tipo === 2) abreTanda();
}
const limpiaQ = c => Object.assign(c.q, { mejor: Infinity, tMej: 0, est: 'box', lanz: 0, nt: 0, sec: ['', '', ''], mzP: c.q.mz || c.q.mzP, mz: null, plan: [], err: null, inval: 0 }) && (c.mejor = Infinity, c.secB = [Infinity, Infinity, Infinity], c.secC = ['', '', '']);
// ── Vueltas de los rivales a toda velocidad, con la misma física que en pista: cada uno solo, lanzado y con el depósito casi vacío ──
function antesDeMeta(V, seg) { const T = J.T; let t = 0, i = T.N - 1; while (t < seg && i > T.N * .55) { t += T.ds / Math.max(8, V[i] * .93); i--; } return i; }
function ponLanzado(c, i, V, k = .9) {
  const T = J.T, v = Math.max(8, V[i] * k), M = c.e.marchas; coloca(c, i, clamp(T.linea[i], -T.hw + 1.4, T.hw - 1.4)); c.vuelta = -1; c.idxP = c.idx; c.tV = 0; c.kTel = 0; c.sA = undefined; c.u = v; c.w = c.w.map(() => v / c.e.R); let g = 1; while (g < M.length && v / c.e.R * M[g - 1] * 60 / TAU > c.e.rpm * .88) g++; c.marcha = g; c.rpm = c.e.rpm * .7; c.cambio = 0; c.impulso = 0; c.bateria = 1; c.danos = 0; c.alaRota = false; c.enPit = false; c.parada = null; c.limitador = 0; c.golpe = 0; c.caida = null; if (c.ia) Object.assign(c.ia, { tS: -1, off: 0, offObj: 0, pit: 0, pasa: null, lanz: 0, lo: undefined, hi: undefined, atasco: 0 });
}
async function tandaRapida(C, texto) {
  const Q = J.q, h4 = H * 4, lim = tvQ() * 1.7 + 25, gm = gomaQ(), n = C.length; let t = 0, t0 = performance.now(); Q.tanda = 1; const O = C.slice().sort((a, b) => (a.q.ord ?? a.q.base) - (b.q.ord ?? b.q.base));
  O.forEach((c, i) => { const q = c.q; c.fuera = 0; c.fantasma = true; ponLanzado(c, antesDeMeta(c.ia.V, 9), c.ia.V); gomasQ(c, gm, 0, 1); c.comb = combQ(1.6); q.est = 'sale'; q.lanz = 0; q.nt = 0; q.ok = 0; q.kv = gaussQ() * q.sig * 1.2; q.err = errorQ(c); q.amb = { ...J.amb, gBase: (J.amb.mojado || 0) > .1 ? Q.gB : Q.gB * (.993 + .008 * (n > 1 ? i / (n - 1) : 1)) }; });
  while (t < lim && C.some(c => !c.q.ok)) {
    for (const c of C) { const q = c.q; if (q.ok) continue; desgasta(c, h4, q.amb, J.mult); c.ia.consist = q.k0 * (1 + (q.lanz ? q.kv : 0)) * estiloQ(c) * pasoErrQ(c, h4); pasoIA(c.ia, h4, [c], true); cajaAuto(c); if (c.ia.reponer) { c.ia.reponer = false; const v = c.vuelta; coloca(c, c.idx, J.T.linea[c.idx]); c.vuelta = v; c.idxP = c.idx; } for (let k = 0; k < 4 && !q.ok; k++) { pasoCoche(c, H, q.amb); cronometra(c, H); } } t += h4;
    if (performance.now() - t0 > 70) { if (texto) await avance(texto, .9 + .04 * Math.min(1, t / lim * 1.5)); else await respira(); t0 = performance.now(); if (J.q !== Q) return; }
  }
  Q.tanda = 0; for (const c of C) { c.fuera = 1; c.fantasma = false; c.q.ok = 0; c.ia.consist = c.q.k0; c.q.est = 'box'; c.q.lanz = 0; c.golpe = 0; c.evento = null; }
}
// Un error por vuelta como mucho: un bloqueo, una pasada de frenada o, con mala suerte, salirse y perder el tiempo
const errorQ = c => Math.random() < c.q.perr * (1 + (J.amb.mojado || 0)) ? { s: (.08 + Math.random() * .8) * J.T.L, t: .7 + Math.random() * 1.5, k: .8 + Math.random() * .12, mal: Math.random() < .3 } : null;
// Nadie es el mejor en todas las curvas: cada piloto reparte su ritmo a su manera a lo largo de la vuelta
const estiloQ = c => { const x = c.idx / J.T.N * TAU; let k = 1; for (const h of c.q.arm) k += h.a * Math.sin(h.n * x + h.f); return k; };
function pasoErrQ(c, dt) { const e = c.q.err; if (!e || !c.q.lanz || e.t <= 0 || c.idx * J.T.ds < e.s) return 1; e.t -= dt; if (e.mal) { c.q.inval = 1; e.mal = false; } return e.k; }

// ── Cronómetro: cada coche guarda por dónde pasó y cuándo. La vuelta se mide al cruzar la línea, sin redondear al paso de la física ──
function grabaQ(c) { const q = c.q, z = q.tz; if (!q.lanz) return; const k = Math.min(z.n - 1, Math.floor((c.idx + c.f) * c.T.ds / TZP)); if (k <= z.k || k - z.k > 40) return; for (let i = z.k + 1; i <= k; i++) { z.t[i] = c.tV; z.x[i] = c.x; z.z[i] = c.z; z.p[i] = c.psi; z.l[i] = c.lean || 0; } z.k = k; }
function cruzaQ(c) {
  const Q = J.q, q = c.q, yo = c.yo, so = clamp((c.idx + c.f) * c.T.ds / Math.max(8, c.u), 0, H), box = !!(c.enPit || c.parada || c.ia?.pit > 1), quiere = q.est === 'sale', mano = yo && !J.iaYo;
  if (Q.tipo === 2 && !Q.tanda && !box && !q.lanz && q.tSal !== undefined && J.tCar - q.tSal < tvQ() * .5) { c.tV = so; return; } // hay circuitos con la salida de boxes antes de la meta: esa pasada no abre vuelta
  if (yo) { CFG.est ??= {}; CFG.est.km = (CFG.est.km || 0) + J.T.L / 1000; cuentaHoy('km', J.T.L / 1000); }
  if (q.lanz) vueltaQ(c, c.tV - so); if (box) { q.lanz = 0; if (yo) J.traza = null; return; } // cruzar la línea por el pit lane no abre vuelta
  if (quiere && Q.tipo === 2 && !q.nt && q.tSal !== undefined) Q.tOut = lerp(Q.tOut, clamp(J.tCar - q.tSal, tvQ() * .8, tvQ() * 2.2), .25);
  const va = (Q.tanda || Q.est === 'verde' && (Q.tipo === 1 ? !q.nt : Q.t > 0)) && (mano || quiere) && !q.ok; c.vuelta = Math.max(0, c.vuelta + 1); q.lanz = va ? 1 : 0; if (va) q.est = 'lanza'; else if (!(q.est === 'sale' && !quiere)) q.est = 'vuelve'; c.tV = so; c.kTel = 0; q.tz.k = -1; q.inval = 0; q.tAm = 0; q.reb = 0; if (yo) { J.invalida = false; J.kT = -1; J.delta = 0; J.traza = va ? trazaLider() : null; if (va && mano) { pitido(880, .09, .08); if (Q.tipo === 1) radio('¡Ahora, a fondo!'); } }
}
function vueltaQ(c, t) {
  const Q = J.q, q = c.q, yo = c.yo, val = !q.inval && !(yo && J.invalida) && t > J.perfilYo.tiempo * .6, m = val && t < q.mejor; q.nv++; q.nt++; c.ultima = t; J.ultVal = val; if (yo) cuentaHoy(val ? 'limp' : 'nada');
  if (m) { q.mejor = c.mejor = t; q.tMej = ++Q.nMej; q.comp = c.comp; q.sec = c.secC.slice(); const z = q.tz; for (let i = z.k + 1; i < z.n; i++) { z.t[i] = t; z.x[i] = c.x; z.z[i] = c.z; z.p[i] = c.psi; z.l[i] = c.lean || 0; } z.k = z.n; q.tz = trazaQ(); q.mz = z; /* traza nueva cada vez: al rebobinar se puede necesitar la anterior */ q.kg = 0; if (c.tel) { const w = c.tel, n = w.v.length; for (let k = c.kTel + 1; k < n; k++) { w.v[k] = c.u; w.g[k] = c.gas; w.f[k] = c.freno; } c.telB = { v: w.v.slice(), g: w.g.slice(), f: w.f.slice() }; } if (!yo) Q.fL = null; }
  const pole = val && t < (J.mejorAbs ?? Infinity); if (pole) { J.mejorAbs = t; J.mejorQ = c; }
  if (yo) { J.traza = null; if (val && !q.reb) vueltaMia(c, val, m); alAcabarVuelta(t, val, m); } else if (Q.tipo === 2 && !Q.tanda) alMejorar(c, m, pole);
  if (Q.tipo === 1 || Q.tanda) { q.ok = 1; q.est = 'vuelve'; return; } if (yo && !J.iaYo) return;
  if (q.rep > 0 && Q.est === 'verde' && Q.t > tvQ() * 1.35 + 4) { q.rep--; q.est = 'sale'; q.kv = gaussQ() * q.sig; q.err = errorQ(c); } else q.est = 'vuelve';
}
// ── Fantasma: en cada instante, el rival que iría delante. Por eso cambia de coche durante la vuelta ──
function listaFan() { const Q = J.q; if (Q.fL) return Q.fL; let L = Q.L.filter(c => !c.yo && c.q.mz && c.q.vis !== 0); if (!L.length) { L = Q.L.filter(c => !c.yo && c.q.mzP && c.q.vis !== 0 && Q.tipo === 2 && Q.en.includes(c)); L.forEach(c => c.q.mg = c.q.mzP); } else L.forEach(c => c.q.mg = c.q.mz); return Q.fL = L; }
function liderQ(t) {
  const Q = J.q; let b = null, s = -1, bu = 0; for (const c of listaFan()) { const q = c.q, z = q.mg; let k = q.kg || 0; if (z.t[k] > t) k = 0; while (k < z.n - 2 && z.t[k + 1] <= t) k++; q.kg = k; const d = z.t[k + 1] - z.t[k], u = d > 1e-4 ? clamp((t - z.t[k]) / d, 0, 1) : 1, x = (k + u) * TZP + (c === Q.lid?.c ? .6 : 0); if (x > s) { s = x; b = c; bu = u; } }
  return b ? { c: b, z: b.q.mg, k: b.q.kg, u: bu, s: Math.min(s, J.T.L) } : null;
}
function trazaLider() { const L = listaFan(); if (!L.length) return null; const n = Math.ceil(J.T.L / 20) + 2, R = new Float32Array(n); for (let i = 0; i < n; i++) { const s = i * 20 / TZP; let m = Infinity; for (const c of L) { const z = c.q.mg, k = Math.min(z.n - 2, Math.floor(s)), t = lerp(z.t[k], z.t[k + 1], s - k); if (t < m) m = t; } R[i] = m; } return R; }

// ── Garaje, salida y regreso ──
function enBoxQ(c) { const P = J.T.pit, T = J.T; if (!P) { coloca(c, T.N - Math.round(70 / T.ds), T.hw * .7); c.idxP = c.idx; return; } coloca(c, mod(P.a + Math.round(P.box[c.box]), T.N), P.db * P.sg); c.idxP = c.idx; c.enPit = true; }
function aparcaYo() {
  const c = J.yo, Q = J.q; if (J.iaPit) { J.iaPit = null; if (!J.iaYo) c.ia = null; } if (!J.iaYo) mandoIA(c, false); c.caida = null; c.averia = null; enBoxQ(c); c.parada = { q: 1, t: 0, tp: 9, dur: 1e9, durN: 0, durC: 0, durR: 0, ord: { comp: null, comb: 1, rep: false }, x0: c.x, z0: c.z, psi0: c.psi, c0: c.comb }; c.marcha = 0; c.gas = 0; c.freno = 1; c.limitador = 0; c.vuelta = -1; c.fantasma = true; c.golpe = 0; c.danos = 0; c.alaRota = false; if (c.ia) c.ia.pit = 0; c.q.est = 'box'; c.q.lanz = 0; if (c.q.pue) { const u = Math.max(...c.uso); if (c.q.pue.n) c.q.usa.push({ k: c.comp, u }); else c.q.pue.r.u = u; c.q.pue = null; } J.pidePit = false; J.guia = null; J.traza = null; J.delta = 0; if (J.reb) J.reb.q.length = 0; J.invalida = false; J.volante = J.pg = J.pf = 0; J.corte = true; J.fund = .7; Q.gar = 1; Q.vel = 1; Q.azul = null; Q.tVu = 0; J.amarilla && !Q.en.some(o => o.averia) && (J.amarilla = null); actPitUI(); abreGarajeQ?.();
}
function saleYo(k, usado) { // k: compuesto · usado: juego de la lista de usados, o nada si es nuevo
  const c = J.yo, Q = J.q, P = J.T.pit; if (!Q?.gar || Q.est !== 'verde' && Q.est !== 'previa' || !Q.dentro) return false; if (!usado && c.q.jue[k] !== undefined) c.q.jue[k]--; c.q.pue = usado ? { r: usado } : { n: 1 }; c.parada = null; c.fantasma = false; Q.gar = 0; Q.vel = 1; Q.foco = null; J.foco = null; J.camM = Q.camYo ?? 0; J.corte = true; J.fund = .8; gomasQ(c, k, usado?.u || 0); c.comb = combQ(5); c.bateria = 1; c.q.est = 'sale'; c.q.nt = 0; c.q.tSal = J.tCar; c.q.rit = 1; c.q.kv = gaussQ() * c.q.sig; c.q.rep = 1; c.q.err = null; c.vuelta = -1; c.tV = 0; c.sA = undefined; c.secC = ['', '', '']; J.avisos.vel = 0; J.boxHecho = -1; J.ult = performance.now();
  if (P) { enBoxQ(c); c.marcha = 1; c.limitador = P.lim; if (J.iaYo) { c.ia.pit = 4; c.ia.box = c.box; c.ia.tS = -1; } else if (ayu().box) entregaIA(c, 4, c.box); else mensaje('Sal del garaje', `Límite de ${Math.round(P.lim * 3.6)} km/h hasta el final del pit lane`, 2.6); } else ponLanzado(c, Math.round(J.T.N * .5), J.perfilYo.V, .5);
  cierraGarajeQ?.(); radio('Vuelta de salida. Calienta los neumáticos y deja hueco con el de delante.'); return true;
}
function llegaGarajeQ(c) { if (c.yo) { aparcaYo(); return; } c.parada = null; c.fuera = 1; c.u = 0; c.enPit = false; c.limitador = 0; c.ia.pit = 0; c.ia.consist = c.q.k0; c.q.est = 'box'; c.q.lanz = 0; c.q.tBox = J.tCar; if (J.foco === c) J.q.auto = 1; }
function saleQ(c, r) {
  const q = c.q, P = J.T.pit; c.fuera = 0; c.parada = null; c.averia = null; gomasQ(c, r.comp || gomaQ()); c.comb = combQ(3 + 2 * (r.rep || 0)); c.bateria = 1; c.danos = 0; c.alaRota = false; Object.assign(q, { est: 'sale', rep: r.rep || 0, lanz: 0, nt: 0, tSal: J.tCar, kv: gaussQ() * q.sig, err: errorQ(c), lad: 0, ced: 0, len: 1 });
  if (P) { ponLanzado(c, mod(P.a + Math.round(P.box[c.box]), J.T.N), c.ia.V, 0); enBoxQ(c); c.marcha = 1; c.ia.pit = 4; c.ia.box = c.box; c.limitador = P.lim; c.ia.off = c.d - J.T.linea[c.idx]; } else ponLanzado(c, Math.round(J.T.N * (.35 + Math.random() * .3)), c.ia.V, .7); c.vuelta = -1;
}
const pistaLibreQ = c => { const P = J.T.pit; if (!P) return true; for (const o of J.q.en) if (o !== c && !o.fuera && !o.parada && o.enPit) { const x = (P.box[c.box] - P.of[o.idx]) * J.T.ds; if (x > -11 && x < 32) return false; } return true; };

// ── Rebobinar en clasificación: vuelve atrás la sesión entera, con su reloj, los tiempos y lo que hacía cada rival ──
const QSES = ['t', 'est', 'tb', 'tr', 'tOut', 'inc', 'pen', 'nMej', 'tVu', 'pA'];
const copiaQ = q => ({ ...q, sec: q.sec.slice(), plan: q.plan.slice(), hist: q.hist.slice(), usa: q.usa.slice(), jue: { ...q.jue }, err: q.err && { ...q.err } });
function fotoQ() { const Q = J.q, s = {}; for (const k of QSES) s[k] = Q[k]; return { s, msg: Q.msg.slice(), es: new Set(Q.estorbos), av: { ...Q.av }, C: Q.L.map(c => [c, copiaQ(c.q), c.q.tz.k]) }; }
function ponFotoQ(F) { const Q = J.q; Object.assign(Q, F.s); Q.msg = F.msg.slice(); Q.estorbos = new Set(F.es); Q.av = { ...F.av }; Q.azul = null; Q.fL = null; for (const [c, q, k] of F.C) { Object.assign(c.q, copiaQ(q)); c.q.tz.k = k; } J.traza = J.yo.q.lanz ? trazaLider() : null; }

// ── Tandas ──
function abreTanda() {
  const Q = J.q, F = Q.F[Q.k]; Q.seg = Q.t = F.seg; Q.est = 'verde'; Q.fL = null; Q.av = {}; Q.tb = 0; J.mejorAbs = Infinity; J.mejorQ = null; J.secB = [Infinity, Infinity, Infinity]; J.amarilla = null; for (const c of Q.en) { limpiaQ(c); if (!c.yo) c.fuera = 1; } Q.dentro = Q.en.includes(J.yo) && !J.yo.q.baja; evolucionQ(); planesQ();
  Q.inc = (CFG.averias || J.ev?.fia) && Math.random() < (J.T.c.street ? .22 : .13) + (J.amb.mojado || 0) * .15 ? { t: F.seg * (.2 + Math.random() * .55) } : null; anotaQ(`${F.n} en marcha: ${F.pasan ? `pasan ${F.pasan}` : 'se decide la pole'}.`); abreGarajeQ?.();
}
// Cuándo sale cada rival. El último intento se apura para empezar la vuelta con el tiempo casi cumplido, cuando más agarra la pista
function planesQ() {
  const Q = J.q, tv = tvQ(), tO = Q.tOut, seg = Q.t, ya = Q.seg - Q.t, ciclo = tO + tv * 2.35 + 50, lib = seg - tO; for (const c of Q.en) {
    const q = c.q; q.plan = []; if (c.yo || q.baja || lib < 3) continue; const n = clamp(1 + Math.floor((seg - tO - 12) / ciclo), 1, Q.k ? 2 : 3), fin = Math.max(1 + Math.random() * 3, lib - (6 + (n > 1 ? Math.random() ** 1.5 * Math.min(130, Math.max(70, seg * .2)) : Math.random() ** 1.15 * lib * .92)));
    if (n === 1 && seg > tO + tv * 3.7 && Math.random() < .55) { q.plan.push({ t: ya + clamp(Math.random() * seg * .16, 2, seg - tO - tv * 2.5), rep: 1 }); continue; } for (let i = 0; i < n - 1; i++) q.plan.push({ t: ya + clamp(fin * (i + .04 + Math.random() * .42) / (n - 1), 2, Math.max(2, fin - ciclo * (n - 1 - i))), rep: 0 }); q.plan.push({ t: ya + fin, rep: 0, ult: n > 1 });
  }
}
function evolucionQ() { const Q = J.q, tot = Q.F.reduce((a, f) => a + f.seg, 0), ya = Q.F.slice(0, Q.k).reduce((a, f) => a + f.seg, 0) + Q.seg - Q.t; Q.evo = clamp(ya / tot, 0, 1); J.amb.gBase = Q.gB * ((J.amb.mojado || 0) > .1 ? 1 : .988 + .016 * Q.evo ** .7); } // cada coche que pasa deja goma y la pista agarra más
const seguroQ = c => { const Q = J.q, F = Q.F[Q.k], O = ordQ(Q.en), i = O.indexOf(c), corte = O[F.pasan]?.q.mejor; return !!F.pasan && i < F.pasan * .5 && isFinite(c.q.mejor) && (sinTiempo(corte) || corte - c.q.mejor > tvQ() * .0065); };
function pasoQ(dt) {
  const Q = J.q; if (!Q || J.fase !== 'quali') return; const yo = J.yo; if (Q.tipo === 1) return pasoLanzQ(dt); if (Q.est === 'previa' || Q.est === 'fin') return;
  if (Q.est === 'verde') { Q.t -= dt; evolucionQ(); if (Q.t <= 0) banderaCuadros(); else if (Q.inc && Q.seg - Q.t > Q.inc.t) incidenteQ(); } else if (Q.est === 'roja') pasoRoja(dt); else if (Q.est === 'bandera') Q.tb += dt;
  if ((Q.tq -= dt) > 0) return; const d = .1 - Q.tq; Q.tq = .1; for (const c of Q.en) if (iaLleva(c)) cerebroQ(c, d); traficoQ(d); if (!Q.gar) yoEnPista(d); avisosQ();
  if (Q.est === 'bandera') { const q = Q.en.some(c => c.q.lanz && !c.fuera && !c.averia); if (!q || Q.tb > tvQ() * 1.6) { if (!Q.gar && Q.tb > 3 && !yo.q.lanz || Q.gar || Q.tb > tvQ() * 1.6) finTanda(); } }
}
function cerebroQ(c, dt) {
  const Q = J.q, q = c.q, ia = c.ia, T = J.T, P = T.pit; if (c.averia || c.caida) return;
  if (q.est === 'box') { if (c.yo || Q.est !== 'verde' || !q.plan.length || q.baja || Q.seg - Q.t < q.plan[0].t || !pistaLibreQ(c)) return; const r = q.plan.shift(); if (Q.t < Q.tOut * .8 || r.ult && seguroQ(c) && Math.random() < .8) return; saleQ(c, r); return; }
  if (c.enPit || ia.pit > 1) { ia.consist = q.k0; return; } const dl = mod(T.N - c.idx, T.N) * T.ds, vm = T.L / tvQ(); let f = 1;
  if (q.est === 'sale') { const prisa = Q.t - dl / (vm * .8) < 4; f = prisa ? .97 : .8; if (!prisa && dl > 430 && dl < Math.min(1700, T.L * .4)) for (const o of Q.en) if (o !== c && !o.fuera && !o.enPit && !o.parada) { const x = mod(o.idx - c.idx, T.N) * T.ds; if (x < 330 && x > 0 && (o.q.est !== 'vuelve')) { f = x < 130 ? .42 : .56; break; } } if (dl < 430) f = 1; }
  else if (q.est === 'lanza') { f = (1 + q.kv) * estiloQ(c) * pasoErrQ(c, dt); if (enAmarilla(c)) { q.lanz = 0; q.est = 'vuelve'; f = .8; if (Q.t > Q.tOut + 40) q.plan.push({ t: Q.seg - Q.t + 45 + Math.random() * 30, rep: 0 }); } }
  else { f = .74; if (!ia.pit) { if (P) { const x = distEntrada(c); if (x > 240 && x < T.L * .82) ia.pit = 1; } else if (dl < T.L * .8) llegaGarajeQ(c); } } ia.consist = q.k0 * f;
}
// En clasificación, un rival lanzado y otro que va de paseo no se molestan: el lento ya se ha apartado. Contigo sí hay que tener cuidado
const ajenosQ = (a, b) => !!b.q && !a.q.len !== !b.q.len && !(a.yo && !J.iaYo) && !(b.yo && !J.iaYo);
const enAmarilla = c => { const A = J.amarilla; if (!A) return false; const x = mod(A.i - c.idx, J.T.N) * J.T.ds; return x < 340 || x > J.T.L - 50; };
// Los que van despacio se apartan de quien viene lanzado. Si quien estorba eres tú, hay investigación
function lentoQ(c) { const q = c.q; return q.est !== 'lanza' || !q.lanz || c.yo && !J.iaYo && q.rit < .74; }
function traficoQ(dt) {
  const Q = J.q, T = J.T, yo = J.yo, V = Q.en.filter(c => !c.fuera && !c.parada && !c.enPit && !c.averia && !(c.ia?.pit > 1)); Q.azul = null; for (const c of V) { c.q.len = lentoQ(c); if (!c.q.len) c.q.ced = 0; }
  for (const c of V) { if (!c.q.len) continue; let m = 1e9, w = null; for (const o of V) { if (o === c || o.q.len) continue; const x = mod(c.idx - o.idx, T.N) * T.ds; if (x < 45 + o.u * 4.4 && x < m && o.u > c.u * .85) { m = x; w = o; } } if (!w) { c.q.ced = c.q.lad = 0; continue; } if (!c.yo || J.iaYo) { c.q.lad ||= T.linea[(c.idx + Math.round(c.u * 1.4 / T.ds)) % T.N] > 0 ? -1 : 1; c.q.ced = c.q.lad; } else { Q.azul = { o: w, t: m / Math.max(12, w.u) }; if (m < 42 && Math.abs(c.d - w.d) < (c.e.ancho + w.e.ancho) / 2 + .7) { c.q.tEs = (c.q.tEs || 0) + dt; const k = w.rid + '|' + w.q.nv; if (c.q.tEs > .7 && !Q.estorbos.has(k)) { Q.estorbos.add(k); if (vigilado()) { Q.pen = Math.min(12, Q.pen + 3); dirCarrera('Has estorbado a ' + w.nombre, 'Tres puestos de sanción en la parrilla', 'roja', 6); radio('Le has estorbado en su vuelta lanzada. Nos sancionan con tres puestos.'); } } } else c.q.tEs = 0; } }
}
function yoEnPista(dt) {
  const Q = J.q, c = J.yo, q = c.q, P = J.T.pit; const v = velQ(c.idx); q.rit += (clamp(c.u / Math.max(6, v), 0, 1.1) - q.rit) * Math.min(1, dt / 5); if (J.iaYo) return; if (q.lanz && enAmarilla(c)) { if (c.u > v * .93) q.tAm = (q.tAm || 0) + dt; if (q.tAm > 1.1 && !q.inval) { q.inval = 1; J.invalida = true; dirCarrera('Vuelta anulada', 'No has levantado con bandera amarilla', 'amarilla', 5); } }
  if (!P) { if (q.est === 'vuelve' && (Q.tVu = (Q.tVu || 0) + dt) > 6) aparcaYo(); } else if (Q.est === 'bandera' && !q.lanz) { if ((Q.tVu = (Q.tVu || 0) + dt) > 3.4) aparcaYo(); }
}
function volverYa() { const Q = J.q; if (!Q || Q.gar || Q.tipo === 1) return; anotaQ('Vuelves al garaje.'); aparcaYo(); }
function banderaCuadros() { const Q = J.q; Q.t = 0; Q.est = 'bandera'; Q.tb = 0; Q.tVu = 0; for (const c of Q.en) if (c.q.est === 'sale' && !(c.yo && !J.iaYo)) c.q.est = 'vuelve'; dirCarrera('Bandera a cuadros', 'Quien tenga una vuelta empezada puede acabarla', 'verde', 5); anotaQ('Bandera a cuadros.'); pitido(1040, .4, .14); if (!Q.gar) radio(J.yo.q.lanz ? 'Bandera a cuadros. Esta es la última: acábala.' : 'Bandera a cuadros. Se acabó la tanda.'); }
// ── Incidentes: alguien se queda tirado. Bandera amarilla en la zona y, según dónde pare, bandera roja ──
function incidenteQ() { const Q = J.q, T = J.T, L = Q.en.filter(c => !c.yo && !c.fuera && c.q.est === 'lanza' && !c.enPit && Math.abs(progDe(c) - progDe(J.yo)) % T.L > 60 && (!T.pit || T.pit.of[c.idx] < 0)); if (!L.length) return; Q.inc = null; const c = L[Math.floor(Math.random() * L.length)]; c.q.lanz = 0; c.q.baja = 1; rompe(c); anotaQ(`${c.nombre} se queda tirado.`); }
function amarillaQ(c, lejos) { const Q = J.q; J.amarilla = { i: c.idx, t: 26 }; dirCarrera('Bandera amarilla', `${c.nombre}, parado ${lejos ? 'fuera de la pista' : 'en la pista'}`, 'amarilla', 5); if (Q.est !== 'verde' || lejos && Math.random() < .6) return; Q.est = 'roja'; Q.tr = 0; for (const o of Q.en) { o.q.lanz = 0; if (o.q.est !== 'box') o.q.est = 'vuelve'; } if (!Q.gar) { J.invalida = true; J.traza = null; } dirCarrera('Bandera roja', 'Sesión detenida: todos a boxes', 'roja', 6); anotaQ('Bandera roja. El reloj se para.'); radio('Bandera roja, bandera roja. Levanta y vuelve a boxes.'); pitido(330, .5, .2); }
function pasoRoja(dt) { const Q = J.q; Q.tr += dt; if (Q.tr > 5 && !Q.gar) aparcaYo(); if (Q.tr > 14) for (const c of Q.en) if (!c.yo && !c.fuera && c !== J.foco) llegaGarajeQ(c); if (Q.tr < 24) return; for (const c of Q.en) if (!c.yo) { c.averia = null; if (!c.fuera) llegaGarajeQ(c); } J.amarilla = null; if (Q.t < Q.tOut * .9) { anotaQ('No queda tiempo para otra vuelta: la tanda acaba aquí.'); dirCarrera('No se reanuda', 'La tanda termina con los tiempos marcados', 'roja', 5); return finTanda(); } Q.est = 'verde'; planesQ(); dirCarrera('Se reanuda la sesión', `Quedan ${relojQ(Q.t)}`, 'verde', 5); anotaQ(`Se reanuda. Quedan ${relojQ(Q.t)}.`); radio('Se reanuda la sesión.'); }
function finTanda() {
  const Q = J.q, F = Q.F[Q.k], O = ordQ(Q.en), n = F.pasan || O.length; for (const c of Q.en) { c.averia = null; if (!c.yo) { if (!c.fuera) llegaGarajeQ(c); } c.q.hist[Q.k] = { t: c.q.mejor, p: O.indexOf(c) + 1, sec: c.q.sec, comp: c.q.comp }; } if (!Q.gar) aparcaYo(); J.amarilla = null; Q.est = 'fin'; Q.t = 0; Q.vel = 1; Q.res = { k: Q.k, n: F.n, O, pasan: F.pasan, mejor: O[0].q.mejor };
  if (F.pasan) { Q.fuera = [...O.slice(n), ...Q.fuera]; Q.en = [...Q.dir, ...O.slice(0, n)]; Q.dir = []; Q.dentro = Q.en.includes(J.yo) && !J.yo.q.baja; } else Q.fin = O; if (Q.k === Q.F.length - 1) { Q.fin = O; Q.dentro = false; } else if (Q.en.includes(J.yo) && Q.k + 1 === 2) logro('q3'); if (!Q.rapida) resultadoQ?.();
}
function otraTanda() { const Q = J.q; Q.k++; abreTanda(); }
// Lo que quede sin ti, resuelto con vueltas de verdad pero a toda velocidad
async function resuelveQ() { const Q = J.q; Q.rapida = 1; while (Q.est !== 'fin' || Q.k < Q.F.length - 1) { if (Q.est === 'fin') { Q.k++; J.mejorAbs = Infinity; J.secB = [Infinity, Infinity, Infinity]; Q.fL = null; Q.en.forEach(limpiaQ); } else for (const c of Q.en) if (!c.yo && !c.fuera) llegaGarajeQ(c); Q.est = 'verde'; Q.t = Q.seg = Q.F[Q.k].seg; J.amb.gBase = Q.gB * (.994 + .008 * (Q.k + 1) / Q.F.length); const C = Q.en.filter(c => !c.yo && !c.q.baja), M = new Map(C.map(c => [c, [c.q.mejor, c.q.sec, c.q.comp, c.q.mz]])); J.estado = 'cargando'; await tandaRapida(C); if (J.q === Q) J.estado = 'carrera'; if (J.q !== Q) return; for (const c of C) { const [t, s, k, z] = M.get(c); if (t < c.q.mejor) Object.assign(c.q, { mejor: t, sec: s, comp: k, mz: z }); } finTanda(); } Q.rapida = 0; J.ult = performance.now(); parrillaQ(); }

// ── Vuelta lanzada: salen de uno en uno, de menos a más rápido. Tú ruedas cuando ya hay tiempos que batir y aún quedan rivales por salir ──
function ordenaLanzada(Q, R) {
  const O = R.slice().sort((a, b) => (a.mg || 0) - (b.mg || 0) + gaussQ() * .006), n = O.length, h = clamp(Math.round(n * (.6 + Math.random() * .22)), Math.min(1, n), n); Q.orden = [...O.slice(0, h), J.yo, ...O.slice(h)]; Q.turno = h; R.forEach(c => { const q = c.q; q.real = { t: q.mejor, sec: q.sec, mz: q.mz, secB: c.secB.slice() }; q.vis = Q.orden.indexOf(c) < h ? 1 : 0; if (!q.vis) { q.mejor = c.mejor = Infinity; } }); J.secB = [0, 1, 2].map(a => Math.min(Infinity, ...R.filter(c => c.q.vis).map(c => c.secB[a]))); J.mejorAbs = Math.min(Infinity, ...R.filter(c => c.q.vis).map(c => c.q.mejor)); Q.fL = null; sectoresQ();
}
function sectoresQ() { const V = J.q.L.filter(c => c.yo ? isFinite(c.q.mejor) : c.q.vis && isFinite(c.q.mejor)), m = [0, 1, 2].map(a => Math.min(...V.map(c => c.secB[a]))); for (const c of V) c.q.sec = m.map((x, a) => c.secB[a] <= x ? 'm' : 'v'); }
function empiezaLanzada() { const Q = J.q, c = J.yo; if (Q.est !== 'previa') return; if (J.reb) J.reb.q.length = 0; c.parada = null; c.fantasma = false; ponLanzado(c, antesDeMeta(J.perfilYo.V, 9), J.perfilYo.V, .82); gomasQ(c, gomaQ(), 0, 1); c.comb = combQ(2); c.q.est = 'sale'; c.q.nt = 0; c.q.ok = 0; J.volante = 0; J.pg = 1; J.sMan = null; J.foco = null; J.camM = Q.camYo ?? 0; J.corte = true; J.fund = .8; Q.gar = 0; Q.est = 'verde'; cierraGarajeQ?.(); cuentaEnPista(); }
// La cuenta atrás congela la imagen: antes hay que pintar el coche ya en su sitio
function cuentaEnPista() { for (let k = 0; k < 2; k++) { J.corte = true; J.fund = 0; J.tH = 1; J.tCu = 1; pintaCuadro(.016); } J.corte = true; const q = CFG.cuenta; CFG.cuenta = 1; reanuda(); CFG.cuenta = q; }
function pasoLanzQ(dt) { const Q = J.q, c = J.yo; if (Q.est === 'verde' && !Q.gar) { yoEnPista(dt); if (c.q.ok) { Q.est = 'fin'; Q.tb = 0; } } else if (Q.est === 'fin' && !Q.gar) { Q.tb += dt; if (Q.tb > 2.8) { aparcaYo(); revelaQ?.(); } } }
function pierdeVuelta() { const Q = J.q; if (!Q || Q.tipo !== 1 || Q.gar) return; J.yo.q.ok = 1; Q.est = 'fin'; aparcaYo(); revelaQ?.(); }
const enseñaQ = c => { const q = c.q, r = q.real; q.vis = 1; q.mejor = c.mejor = r.t; q.tMej = ++J.q.nMej; sectoresQ(); J.secB = J.secB.map((s, a) => Math.min(s, r.secB[a])); if (r.t < J.mejorAbs) J.mejorAbs = r.t; };

// ── Parrilla final y paso a la carrera ──
function parrillaFinal() { const Q = J.q, yo = J.yo; let G = Q.tipo === 1 ? ordQ(Q.L) : [...(Q.fin || ordQ(Q.en)), ...Q.fuera]; Q.poleT = G[0].q.mejor; Q.poleC = G[0]; Q.p0 = G.indexOf(yo) + 1; if (Q.pen) { const i = G.indexOf(yo); G = G.filter(c => c !== yo); G.splice(Math.min(G.length, i + Q.pen), 0, yo); } return Q.G = G; }
function aCarreraQ() {
  const Q = J.q, L = Q.G || parrillaFinal(), yo = J.yo, p = L.indexOf(yo) + 1; if (J.ev) { J.ev.pole = Q.poleC.g?.id; J.ev.sale = p; } if (Q.p0 === 1) { cuentaHoy('pol'); logro('pole'); if (Q.tipo === 1) logro('fan1'); } J.q = null; J.amb.gBase = Q.gB; J.mult = Q.mult0; quitaFanQ?.(); J.coches = L; J.foco = null; J.camM = Q.camYo ?? J.camM; if (J.iaYo) { mandoIA(yo, false); J.iaYo = null; } J.iaPit = null; yo.ia = null;
  L.forEach(c => { const z = c.q0; c.fuera = 0; c.fantasma = false; c.parada = null; c.averia = null; c.caida = null; c.enPit = false; c.limitador = 0; c.danos = 0; c.alaRota = false; c.bateria = 1; c.u = 0; if (c.ia) { c.ia.consist = c.q.k0; c.ia.pasa = null; c.ia.lanz = 0; c.ia.lo = c.ia.hi = undefined; } gomasQ(c, z.comp); c.temp = c.guardaM?.sim || c.sim ? c.temp : [70, 70, 70, 70]; c.comb = z.comb; c.plan = z.plan; c.paradas = 0; c.q = c.q0 = null; }); if (yo.sim) { yo.sim.sus = 0; }
  parrilla(L, true); if (J.cl) { J.amb.mojado = J.amb.m0 || 0; iniciaClima(); } iniciaDireccion(); J.pos = L.slice(); J.mejorAbs = Infinity; J.mejorQ = null; J.traza = null; J.delta = 0; J.fase = 'intro'; J.tFase = 0; J.tCar = 0; J.cuenta = 0; J.corte = true; J.fund = 1; J.invalida = false; J.posA = undefined; J.pidePit = false; J.boxHecho = null; J.finOrden = []; J.avisos = {}; J.rampa = 1; J.replayIni?.(); document.body.classList.remove('enGaraje'); $('hud').hidden = false; $('hTabla').hidden = false; $('bReb').hidden = CFG.rebob === 'no'; actPitUI(); J.planYo = null; if (tocaPrevia()) abrePrevia();
}
// Con cielo cambiante, la lluvia puede caer en mitad de la clasificación: quien haya marcado tiempo antes, sale ganando
function preparaCieloQ(Q) { if (J.amb.plan) { const r = J.cl.r; J.cl.ev = r ? [[-99, 1e9, r]] : []; if (Q.tipo === 1) return; if (r) return; } if (Q.tipo === 1) { J.cl.ev = []; return; } const d = Q.F.reduce((a, f) => a + f.seg, 0); J.cl.ev = Math.random() < .6 ? [[d * (.18 + Math.random() * .5), 0, .4 + Math.random() * .5]] : []; for (const e of J.cl.ev) e[1] = e[0] + d * (.14 + Math.random() * .2); }
const relojQ = t => { const s = Math.max(0, Math.ceil(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function anotaQ(t) { const Q = J.q; Q.msg.unshift({ t, h: relojQ(Q.t) }); Q.msg.length = Math.min(8, Q.msg.length); }
