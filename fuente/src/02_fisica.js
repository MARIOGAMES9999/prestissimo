// ───────────────────────── Física del vehículo ─────────────────────────
// Modelo de 4 ruedas con deslizamiento combinado, transferencia de pesos, aerodinámica,
// transmisión con cambio de marchas y rueda libre resuelta de forma implícita.
const G = 9.81, RHO = 1.2, KPY = .115, KPX = .1, MC = 1.42, MB = Math.tan(Math.PI / 2 / MC);
const curvaNeum = r => Math.sin(MC * Math.atan(MB * r));
// Curvas de par normalizadas (fracción de régimen → fracción de par)
const PAR = {
  atmosferico: [[0, .45], [.2, .62], [.4, .8], [.6, .95], [.75, 1], [.88, .97], [1, .86]],
  turbo: [[0, .3], [.15, .5], [.3, .92], [.4, 1], [.65, 1], [.8, .92], [1, .74]],
  f1: [[0, .35], [.3, .6], [.55, .9], [.7, 1], [.85, .97], [1, .84]],
  v8: [[0, .6], [.2, .84], [.45, 1], [.65, .99], [.85, .86], [1, .68]],
  electrico: [[0, 1], [.35, 1], [.5, .72], [.7, .5], [1, .33]],
};
const interpPar = (t, x) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return Math.max(0, t[t.length - 1][1] - (x - 1) * 8); };
function prepararEspec(e) { // deriva constantes a partir de la ficha
  const s = { ...e }; const t = PAR[s.par]; let pm = 0; for (let x = .05; x <= 1; x += .01) pm = Math.max(pm, interpPar(t, x) * x);
  s.parMax = s.kw * 1000 / (pm * s.rpm * TAU / 60); s.b = s.bat * (1 - s.repD); s.a = s.bat - s.b; // a: cdg→eje delantero
  s.a = s.bat * (1 - s.repD); s.b = s.bat * s.repD; s.Izz = s.m * s.a * s.b * (s.inercia || 1.05); s.Iw = s.iw || 1.3; s.R = s.R || .34;
  const vmax = s.vmax / 3.6; if (!s.marchas) { const n = s.nm, r = []; const v1 = s.v1 / 3.6, vg = s.vtop ? s.vtop / 3.6 : vmax * 1.03; for (let i = 0; i < n; i++) { const v = n === 1 ? vg * 1.01 : v1 * (vg / v1) ** ((i / (n - 1)) ** .86); r.push(s.rpm * TAU / 60 * s.R / v); } s.marchas = r; }
  s.cda = s.cda || 2 * s.kw * 1000 * .9 / (RHO * vmax ** 3); s.kd = .5 * RHO * s.cda; s.kl = .5 * RHO * s.cla;
  return s;
}
function nuevoCoche(esp, T) {
  return { e: esp, T, x: 0, z: 0, y: 0, psi: 0, u: 0, v: 0, r: 0, w: [0, 0, 0, 0], ax: 0, ay: 0, marcha: 1, rpm: esp.ral || 1000, cambio: 0, ultimoCambio: 9, dir: 0, gas: 0, freno: 0, mano: 0, automatico: true, tc: 1, abs: 1, esp: .5, tcF: 1, absF: [1, 1, 1, 1], idx: 0, f: 0, d: 0, sup: [0, 0, 0, 0], desl: [0, 0, 0, 0], Fz: [0, 0, 0, 0], agarre: 1, bateria: 1, ers: 0, drs: 0, rebufo: 0, golpe: 0, golpeX: 0, golpeZ: 0, temp: [70, 70, 70, 70], prox: { i: 0, f: 0, d: 0 }, vueltas: 0, s: 0, parado: 0, danos: 0, cabeceo: 0, balanceo: 0, vib: 0, comp: 'M', uso: [0, 0, 0, 0], comb: 1, gw: 1, km: 0, enPit: false, limitador: 0, impulso: 0, alaRota: false, agarreAmb: 1 };
}
function coloca(c, i, d) { const T = c.T; i = mod(i, T.N); c.x = T.px[i] + T.nx[i] * d; c.z = T.pz[i] + T.nz[i] * d; c.psi = T.rumbo[i]; c.idx = i; c.d = d; c.f = 0; c.u = c.v = c.r = 0; c.w = [0, 0, 0, 0]; c.marcha = 1; c.ax = c.ay = 0; c.y = T.py[i] + T.bk[i] * d; c.s = i * T.ds; }
const AG = { [SUP.ASF]: 1, [SUP.PIANO]: .95, [SUP.HIERBA]: .46, [SUP.GRAVA]: .55, [SUP.ESCAPE]: .97 };
const RESIST = { [SUP.ASF]: .012, [SUP.PIANO]: .016, [SUP.HIERBA]: .075, [SUP.GRAVA]: .3, [SUP.ESCAPE]: .013 };
const _P = [0, 0, 0, 0];
// ───────────────────────── Neumáticos, combustible y daños ─────────────────────────
const COMP = { B: { n: 'Blando', col: '#e0201b', g: 1.035, vida: 85 }, M: { n: 'Medio', col: '#f2c21a', g: 1, vida: 140 }, D: { n: 'Duro', col: '#f1f1ee', g: .972, vida: 215 }, I: { n: 'Intermedio', c: 'Interm.', col: '#1fa24a', g: .92, vida: 130 }, L: { n: 'Lluvia', col: '#1d6fd6', g: .86, vida: 130 } };
// Adherencia relativa de cada compuesto según lo mojada que esté la pista (0 seca, 1 empapada)
// Los de seco pierden siempre al mismo ritmo que sube el agua, sin escalones: con la pista al 30 % queda un 89 %, al 50 % un 79 % y empapada la mitad
function agarreComp(k, m) { const c = COMP[k] || COMP.M; if (k === 'I') return c.g + .02 * smooth(0, .3, m) - .2 * smooth(.4, 1, m); if (k === 'L') return c.g + .01 * smooth(.1, .6, m) - .02 * smooth(.8, 1, m); return c.g * (1 - .5 * Math.max(0, m) ** 1.25); }
const factorUso = u => 1 - .13 * u - .26 * smooth(.72, 1, u); // pierde poco a poco y, al final, se desploma
const usoMedio = c => (c.uso[0] + c.uso[1] + c.uso[2] + c.uso[3]) / 4;
const DESGASTE = { no: 0, real: 1, x2: 2, x4: 4, x10: 10 }; const AUTON = 130; // km por depósito a ritmo real
// Deslizar gasta más que rodar, pero con medida: una vuelta forzada de principio a fin gasta como dos limpias. Antes, cada segundo deslizando costaba como dieciocho rodando
const GDES = .00006;
function desgasta(c, dt, amb, mult, danosOn) { // se llama a 60 Hz
  const m = amb.mojado || 0, V = Math.hypot(c.u, c.v), km = V * dt / 1000; c.km += km; c.gw = agarreComp(c.comp, m) * (amb.gBase || 1) * factorUso(usoMedio(c)) * (c.e.sus ? 1 - .008 * c.e.sus * m : 1); c.agarreAmb = c.gw; if (!mult) return; const cc = COMP[c.comp], seco = (c.comp === 'I' ? 2.4 : c.comp === 'L' ? 3.4 : 1), f = lerp(seco, 1, smooth(.1, .45, m));
  for (let q = 0; q < 4; q++) { const s = Math.min(3.5, c.desl[q]); c.uso[q] = Math.min(1, c.uso[q] + (km / cc.vida * mult * f * (.72 + .38 * s) + s * s * dt * GDES * mult) * (c.fDes || 1) * (c.rDes || 1)); }
  c.comb = Math.max(0, c.comb - km / AUTON * mult * (.38 + 1.02 * c.gas) * (c.rCom || 1));
}
function pasoCoche(c, dt, amb) {
  if (c.caida) return pasoCaida(c, dt, amb); const mo = c.e.moto; if (mo) { const m = G * (c.ia && (!c.yo || J.iaYo) ? 3.2 : 2.3) * (1 + (c.ay / G) ** 2) * c.e.bat / Math.max(30, c.u * c.u) * dt; c.dirM = (c.dirM ?? 0) + clamp(c.dir - (c.dirM ?? 0), -m, m); } // una moto no gira hasta que se tumba: el cambio de dirección tiene un límite
  const e = c.e, dirE = mo ? c.dirM : c.dir, T = c.T, i = c.idx, da = c.danos; const sn = Math.sin(c.psi), cs = Math.cos(c.psi);
  // orientación relativa a la pista
  const ct = cs * T.tz[i] + sn * T.tx[i], st = sn * T.nx[i] + cs * T.nz[i]; // avance·tangente, avance·normal(izq)
  const hw2 = e.via / 2; const lat = (xl, zf) => c.d + zf * st + xl * ct;
  c.sup[0] = superficie(T, i, lat(hw2, e.a)); c.sup[1] = superficie(T, i, lat(-hw2, e.a)); c.sup[2] = superficie(T, i, lat(hw2, -e.b)); c.sup[3] = superficie(T, i, lat(-hw2, -e.b));
  const v2 = c.u * c.u + c.v * c.v, V = Math.sqrt(v2); const drs = c.drs ? 1 : 0;
  const S = c.sim, SM = S || c.simM, ma = SM ? e.m + SM.kg * c.comb : e.m; // en Simulación pesa el combustible
  const ql = e.kl * v2 * (1 - (S ? .2 : .28) * drs) * (1 - (S ? .36 : .22) * c.rebufo) * (1 - .22 * da), qd = e.kd * (1 - (SM ? .13 : .14) * drs) * (1 - (SM ? .17 : .24) * c.rebufo) * (1 + .16 * da);
  const g = Math.max(2.2, G + clamp(T.kv[i], -.012, .012) * c.u * c.u * (T.puente[i] ? .3 : 1)); // compresiones y cambios de rasante
  const P = ma * g, h = mo ? c.ax > 0 ? .60 : .47 : e.hcg, dL = clamp(ma * c.ax * h / e.bat, -P * (mo ? .5 : .45), P * (mo ? .5 : .45)), dT = mo ? 0 : ma * c.ay * h / e.via;
  const aeroD = ql * (e.repA - (S ? .055 * c.rebufo : 0)) * (c.alaRota ? .45 : 1), aeroT = ql * (1 - e.repA), Fd = Math.max(0, P * e.b / e.bat - dL + aeroD), Ft = Math.max(0, P * e.a / e.bat + dL + aeroT); // delantero / trasero
  const rb = e.rigD || .55; const F = c.Fz; const dF = clamp(dT * rb, -Fd * .48, Fd * .48), dR = clamp(dT * (1 - rb), -Ft * .48, Ft * .48);
  F[0] = Fd / 2 - dF; F[1] = Fd / 2 + dF; F[2] = Ft / 2 - dR; F[3] = Ft / 2 + dR; // ay>0 (izq.) carga las de la derecha
  const lev = mo ? clamp(Ft / (P * .08), .3, 1) : 1; if (mo) { // rueda delantera o trasera en el aire
    const ca = c.gas > .5 && c.u > 6 ? smooth(.13, .01, Fd / P) * .20 : 0, sp = c.freno > .4 && c.u > 9 ? smooth(.11, .01, Ft / P) * .11 : 0; c.caballito = (c.caballito || 0) + (ca - (c.caballito || 0)) * Math.min(1, dt * (ca > (c.caballito || 0) ? 2.6 : 5)); c.stoppie = (c.stoppie || 0) + (sp - (c.stoppie || 0)) * Math.min(1, dt * 5); if (Fd < P * .05 && c.u > 4) c.tcF = Math.max(.45, c.tcF - 9 * dt); }
  if (S) cargaPianos(c, S, F, V);
  // motor
  const m = e.marchas, rel = m[Math.abs(c.marcha) - 1] || m[0], atras = c.marcha < 0; const electr = e.par === 'electrico';
  const wm = e.trac === 'T' ? (c.w[2] + c.w[3]) / 2 : e.trac === 'D' ? (c.w[0] + c.w[1]) / 2 : (c.w[0] + c.w[1] + c.w[2] + c.w[3]) / 4;
  let rpmR = Math.abs(wm) * rel * 60 / TAU; const embr = electr ? 0 : lerp(e.ral, e.rpm * .52, c.gas); let rpmObj = Math.max(rpmR, c.marcha === 0 ? lerp(e.ral, e.rpm * .9, c.gas) : rpmR < embr ? embr : rpmR);
  c.rpm += (rpmObj - c.rpm) * Math.min(1, dt * (rpmR > embr ? 60 : 9)); if (electr) c.rpm = rpmR;
  c.ultimoCambio += dt; if (c.cambio > 0) c.cambio -= dt;
  let gas = c.gas * c.tcF; if (c.cambio > 0) gas = 0; if (c.limitador && c.u > c.limitador - .4) gas = Math.min(gas, clamp((c.limitador - c.u) * 1.5, 0, 1)); const lim = c.rpm > e.rpm * 1.005 ? 0 : 1;
  let par = gas * lim * e.parMax * interpPar(PAR[e.par], clamp(c.rpm / e.rpm, 0, 1.05)) * (e.potF || 1) * (c.comb > 0 ? SM ? 1 : 1.018 - .03 * c.comb : .1) * (SM ? motorSim(c, SM, gas, rpmR, dt) : 1) * (1 - .12 * da) * (1 + .05 * c.impulso);
  if (c.ers && c.bateria > 0 && gas > .5 && e.ersKw) { par += e.ersKw * 1000 / Math.max(80, c.rpm * TAU / 60); c.bateria = Math.max(0, c.bateria - dt / (SM ? 33 : 26)); }
  if (e.ersKw && c.freno > .1 && c.u > 15) c.bateria = Math.min(1, c.bateria + dt / (SM ? 34 : 22) * c.freno);
  if (c.gas < .05 && c.marcha !== 0 && c.cambio <= 0) par -= e.parMax * (e.retencion || .09) * (SM ? 1.15 : 1) * clamp(c.rpm / e.rpm, 0, 1) * (c.u > 3 ? 1 : 0);
  let Tm = par * rel * .93 * (atras ? -1 : 1); if (c.marcha === 0) Tm = 0;
  const kd = e.trac === 'D' ? 1 : e.trac === '4' ? (e.repPar || .4) : 0;
  const dif = Math.min(e.dif || 45, .3 * e.Iw / dt), /* acoplamiento estable aunque la rueda pese poco */ TD = Tm * kd / 2, TT = Tm * (1 - kd) / 2, dfD = clamp((c.w[0] - c.w[1]) * dif * (kd ? 1 : 0), -900, 900), dfT = clamp((c.w[2] - c.w[3]) * dif * (kd < 1 ? 1 : 0), -1400, 1400);
  _P[0] = TD - dfD; _P[1] = TD + dfD; _P[2] = TT - dfT; _P[3] = TT + dfT;
  // moto: cuánto se puede tumbar aquí y ahora, y cuánto agarre queda para acelerar o frenar
  let ayMx = 0, eli = 1; if (mo) { const a = k => S ? AGSIM[k] : c.suave && AGSUA[k] || AG[k], gm = S ? (S.gt[0] + S.gt[2]) / 2 * S.pista : 1; ayMx = (e.muD * a(c.sup[0]) + e.muT * a(c.sup[2])) / 2 * c.gw * c.agarre * (1 + .05 * c.impulso) * gm * (g + ql / ma); eli = Math.sqrt(Math.max(.1, 1 - (c.ay / Math.max(2, ayMx)) ** 2)); }
  // neumáticos
  const cd = Math.cos(dirE), sd = Math.sin(dirE); let Fx = 0, Fy = 0, Mz = 0, maxK = 0, humo = 0; const llu = c.gw, bg = 1 + .05 * c.impulso; let vib = 0;
  for (let q = 0; q < 4; q++) {
    const del = q < 2, xl = q & 1 ? -hw2 : hw2, zf = del ? e.a : -e.b; const vf = c.u - c.r * xl, vl = c.v + c.r * zf;
    const fw = del ? vf * cd + vl * sd : vf, la = del ? -vf * sd + vl * cd : vl, den = Math.max(Math.abs(fw), 3.2);
    const su = c.sup[q]; let mu = (del ? e.muD : e.muT) * (S ? AGSIM[su] : c.suave && AGSUA[su] || AG[su]) * (su >= SUP.HIERBA && su !== SUP.ESCAPE ? lerp(1, llu, .6) : llu) * (1 - (S ? .085 : .055) * (F[q] / ((P + ql) / 4) - 1)) * c.agarre * bg * (S ? S.gt[q] * S.pista * (del ? .975 : 1.02) : 1); mu = Math.max(.15, mu); if (mo) mu *= eli;
    let sy = la / den / KPY; if (S) { S.sy[q] += (sy - S.sy[q]) * Math.min(1, (Math.abs(fw) + 2) * dt / .3); sy = S.sy[q]; } /* el neumático tarda unos decímetros en apoyarse */ const kx = (c.w[q] * e.R - fw) / den; const sx = kx / KPX; const ro = Math.max(.02, Math.hypot(sx, sy)), D = mu * F[q] * curvaNeum(ro) / ro; const Kx = D / (KPX * den);
    // freno con ABS
    let Tb = c.freno * e.freno * (del ? e.repF + (S ? S.rep : 0) : 1 - e.repF - (S ? S.rep : 0)) / 2 * e.R * (S ? S.gb[q] : 1) * (del ? lev : 1); if (!del && c.mano) Tb += c.mano * 5200;
    if (c.abs && c.freno > 0 && !(c.mano && !del)) { const ob = S && !del ? -.55 : -1.02; c.absF[q] = clamp(c.absF[q] + (sx < ob ? -26 : 11) * dt * (sx < ob ? Math.min(2, -sx) : 1), .12, 1); Tb *= c.absF[q]; } else c.absF[q] = 1;
    const I = e.Iw + (del ? (kd ? .5 : 0) : (kd < 1 ? .9 : 0)) * Math.min(1.2, e.kw / 500), a = 1 + dt / I * e.R * e.R * Kx; let wn = (c.w[q] + dt / I * (_P[q] + e.R * Kx * fw)) / a; const db = dt / I * Tb / a; wn = Math.abs(wn) <= db ? 0 : wn - Math.sign(wn) * db; c.w[q] = wn;
    const fx = Kx * (wn * e.R - fw), fy = -D * sy; const kk = (wn * e.R - fw) / den; if ((q < 2 ? kd > 0 : kd < 1)) maxK = Math.max(maxK, (Tm > 0 ? Math.abs(kk) : 0) / (1 - .62 * Math.min(1, sy * sy)));
    const X = del ? fx * cd - fy * sd : fx, Y = del ? fx * sd + fy * cd : fy; Fx += X; Fy += Y; Mz += zf * Y - xl * X;
    const des = Math.hypot(kk * Math.abs(fw), la); if (S) calorRueda(c, S, q, D * ro, des, F[q], Tb, V, dt, amb); c.desl[q] = des * smooth(.9, 1.7, Math.hypot(kk / KPX, sy));
    if (!S) c.temp[q] += (clamp(Math.abs(D * ro) * des * 4e-5, 0, 60) - (c.temp[q] - amb.temp) * (.02 + V * .0006)) * dt; if (su === SUP.PIANO) vib = Math.max(vib, .55); else if (su === SUP.GRAVA) vib = Math.max(vib, .9); else if (su === SUP.HIERBA) vib = Math.max(vib, .6);
  }
  c.vib = vib * Math.min(1, V / 25);
  // control de tracción
  if (S && c.tc) { const be = derivaT(c); if (be > .1) c.tcF = Math.min(c.tcF, 1 - .8 * smooth(.1, .24, be)); } // el control de tracción real también mira el giro
  if (c.tc && maxK > (c.tc > 1 || SM ? .1 : .14)) c.tcF = Math.max(.08, c.tcF - 14 * dt * Math.min(2, maxK / .12)); else c.tcF = Math.min(1, c.tcF + 4.5 * dt);
  // resistencia, pendiente y peralte
  let rr = 0; for (let q = 0; q < 4; q++) rr += RESIST[c.sup[q]] * F[q]; const res = V > .05 ? (qd * v2 + rr) / V : 0; Fx -= res * c.u; Fy -= res * c.v;
  const pe = T.pend[i], ba = T.bk[i]; Fx -= ma * G * (pe * ct + ba * st); Fy -= ma * G * (ba * ct - pe * st); if (S && S.sus) Fy += S.sus * ma * Math.min(1, V / 30); // suspensión tocada: tira hacia un lado
  // ayuda de estabilidad
  if (c.esp) { const rt = clamp(c.u * Math.tan(dirE) / e.bat, -1, 1) * 1; const mx = 1.05 * e.muT * llu * (g + ql / e.m) / Math.max(6, Math.abs(c.u)), ro = clamp(c.u * Math.tan(dirE) / e.bat, -mx, mx); const beta = Math.atan2(c.v, Math.max(3, c.u)); if (c.u > 7) Mz += c.esp * e.Izz * (clamp((ro - c.r) * 3.2, -2.5, 2.5) * smooth(.03, .16, Math.abs(beta) + Math.abs(c.r - ro) * .12) + clamp(beta, -.35, .35) * 5.5 * smooth(.05, .2, Math.abs(beta))); }
  const am = c.suave || S && S.dir ? 1 : 0; if (am && c.u > 7) amansa(c, e, llu * (S ? S.pista * Math.min(...S.gt) : 1), g, ql, am); else c.mzA = 0;
  // modo derrape: sostiene el ángulo en lugar de corregirlo, y compensa parte de la velocidad perdida
  if (c.modoDer && c.u > 4) { const be = Math.atan2(c.v, Math.max(3, c.u)), ab = Math.abs(be); Mz += e.Izz * (be * 15 * smooth(.42, .72, ab) - c.r * 3.4 * smooth(.34, .62, ab)); Fx += e.m * 3.1 * c.gas * smooth(.14, .4, ab) * smooth(34, 20, V); }
  // integración
  if (am) Mz += c.mzA || 0; if (mo) Fx = clamp(Fx, -ma * g * 1.42 - res * V, ma * g * 1.16); const ax = Fx / ma, ay = Fy / ma; const kf = 1 - Math.exp(-dt * (S ? 9 : 14)); c.ax += (ax - c.ax) * kf; if (!mo) c.ay += (ay - c.ay) * kf;
  if (mo) { // de la inclinación sale la curva: nada de derrapes de lado
    const u = Math.max(0, c.u), pide = u * u * Math.tan(dirE) / e.bat, pb = -G * (ba * ct - pe * st) * .6, lim = Math.max(1, ayMx + Math.sign(pide) * pb), ayS = clamp(pide, -lim, lim); c.exc = Math.max(0, Math.abs(pide) / lim - 1); const rO = u > 3 ? ayS / u : c.u * Math.tan(dirE) / e.bat, kr = 1 - Math.exp(-dt * 26), pat = c.gas > .6 && maxK > .12 ? Math.min(.09, (maxK - .12) * .35) : 0, vO = -Math.sign(ayS) * u * (.010 * Math.abs(ayS) / G + pat * Math.min(1, Math.abs(ayS) / G));
    if (V < .6 && c.freno > .2 && c.gas < .1) { c.u *= .9; c.v *= .9; c.r *= .9; } else { c.u += (ax - .06 * c.exc * Math.abs(ayS)) * dt; c.r += (rO - c.r) * kr; c.v += (vO - c.v) * (1 - Math.exp(-dt * 7)); } c.ay += (ayS - c.ay) * (1 - Math.exp(-dt * 20)); c.lean = Math.atan(c.ay / G); c.desl[0] = c.desl[1] = Math.min(4, c.exc * 5 * smooth(.25, .8, Math.abs(c.lean))); c.desl[3] = c.desl[2];
  } else if (V < .6 && c.freno > .2 && c.gas < .1) { c.u *= .9; c.v *= .9; c.r *= .9; } else { c.u += (ax + c.r * c.v) * dt; c.v += (ay - c.r * c.u) * dt; c.r += Mz / e.Izz * dt; }
  if (V < 4) { const q = Math.exp(-dt * 6 * (1 - V / 4)); c.r *= q; c.v *= q; }
  if (!isFinite(c.u + c.v + c.r)) { c.u = c.v = c.r = 0; c.w = [0, 0, 0, 0]; }
  c.psi += c.r * dt; const s2 = Math.sin(c.psi), c2 = Math.cos(c.psi); c.x += (s2 * c.u + c2 * c.v) * dt; c.z += (c2 * c.u - s2 * c.v) * dt;
  const p = proyecta(T, c.x, c.z, c.idx, c.prox); c.idx = p.i; c.f = p.f; c.d = p.d;
  muros(c); if (mo) vigilaCaida(c, dt, amb);
}
// ── Caídas en moto ──
const conCaidas = c => c.yo && !J.iaYo ? CFG.caidas !== 0 : true;
function vigilaCaida(c, dt, amb) {
  if (J.fase !== 'carrera' && J.fase !== 'libre' && J.fase !== 'quali' || c.enPit || c.fin || c.invul > 0) { if (c.invul > 0) c.invul -= dt; return; } const l = Math.abs(c.lean || 0), blando = c.sup[0] === SUP.GRAVA || c.sup[0] === SUP.HIERBA || c.sup[2] === SUP.GRAVA || c.sup[2] === SUP.HIERBA, ayu1 = c.suave ? 1 : 0; let cae = 0;
  c.tBl = blando && c.u > 9 && l > (ayu1 ? .62 : .4) ? (c.tBl || 0) + dt : Math.min(0, (c.tBl || 0) + dt); if (c.ia && (!c.yo || J.iaYo)) { if (c.tBl > .9) { c.tBl = -6; if (Math.random() < .10) cae = 1; } } else if (c.tBl > (ayu1 ? .5 : .22)) cae = 1; if (c.golpe > (ayu1 ? 7.5 : 5.5) && c.u > 5) cae = 2; c.tEx = !ayu1 && c.exc > .3 && l > .75 && c.freno > .45 ? (c.tEx || 0) + dt : 0; if (c.tEx > .28 && c.yo && !J.iaYo) cae = 3; // frena de más con la moto tumbada: se cierra la dirección
  if (!cae && c.ia && (!c.yo || J.iaYo) && l > .86 && Math.random() < dt * 4.5e-4 * (1 + 3 * (amb.mojado || 0)) * (1.6 - (c.g?.st?.con ?? 85) / 100) * 1.4) cae = 4; if (cae && conCaidas(c)) c.caida = { t: 0, lado: Math.sign(c.lean || c.v || 1), v0: c.u, por: cae };
}
function pasoCaida(c, dt, amb) {
  const q = c.caida, T = c.T, V = Math.hypot(c.u, c.v), su = c.sup[0]; q.t += dt; const fr = (su === SUP.GRAVA ? 11 : su === SUP.HIERBA ? 5.5 : 6.2) * (1 - .3 * (amb.mojado || 0)), k = V > .2 ? Math.max(0, V - fr * dt) / V : 0; c.u *= k; c.v *= k; c.r = q.lado * .9 * Math.min(1, V / 14); const s = Math.sin(c.psi), n = Math.cos(c.psi), vx = s * c.u + n * c.v, vz = n * c.u - s * c.v; c.x += vx * dt; c.z += vz * dt; c.psi += c.r * dt; c.u = Math.sin(c.psi) * vx + Math.cos(c.psi) * vz; c.v = Math.cos(c.psi) * vx - Math.sin(c.psi) * vz; c.w = [0, 0, 0, 0]; c.ax = c.ay = 0; c.gas = c.freno = 0; c.rpm += (c.e.ral - c.rpm) * dt * 4; c.vib = 0;
  const p = proyecta(T, c.x, c.z, c.idx, c.prox); c.idx = p.i; c.f = p.f; c.d = p.d; for (let j = 0; j < 4; j++) { c.sup[j] = superficie(T, c.idx, c.d); c.desl[j] = V > 3 && su !== SUP.GRAVA ? 2.2 : 0; } muros(c);
  if (q.t > 2.4 && V < .6 || q.t > 6) { const l = c.d >= 0 ? 0 : 1, d = clamp(c.d, -T.hw + 1.2, T.hw - 1.2), i = c.idx, v = c.vuelta; c.caida = null; coloca(c, i, d); c.vuelta = v; c.lean = c.lv = c.cue = c.dirM = c.dir = 0; c.caballito = c.stoppie = 0; c.invul = 3; c.desl = [0, 0, 0, 0]; c.golpe = 0; if (c.ia) { c.ia.off = c.d - T.linea[i]; c.ia.offObj = 0; c.ia.atasco = 0; } c.ncaidas = (c.ncaidas || 0) + 1; }
}
// Choque con las protecciones: impulso en la esquina que toca
function impulso(c, rx, rz, nxw, nzw, e, mu, masaInv2 = 0, vn2 = 0) {
  const s = Math.sin(c.psi), k = Math.cos(c.psi); let vx = s * c.u + k * c.v, vz = k * c.u - s * c.v; const px = vx + c.r * rz, pz = vz - c.r * rx; const vn = px * nxw + pz * nzw - vn2; if (vn >= 0) return 0;
  const rn = rz * nxw - rx * nzw, J = -(1 + e) * vn / (1 / c.e.m + rn * rn / c.e.Izz + masaInv2); const tx = -nzw, tz = nxw, vt = px * tx + pz * tz, rt = rz * tx - rx * tz, Jt = clamp(-vt / (1 / c.e.m + rt * rt / c.e.Izz), -mu * J, mu * J);
  vx += (J * nxw + Jt * tx) / c.e.m; vz += (J * nzw + Jt * tz) / c.e.m; c.r += (J * rn + Jt * rt) / c.e.Izz; c.r = clamp(c.r, -6, 6); c.u = s * vx + k * vz; c.v = k * vx - s * vz; return J;
}
function muros(c) {
  const T = c.T, i = c.idx, e = c.e, L = e.largo / 2, W = e.ancho / 2, P = T.pit, dp = P && P.of[i] >= 0 ? c.d * P.sg : -1e9, hay = P && P.int[i] > 0; const en = hay && dp > P.wi + .45; c.enPit = en; const lim = en ? P.ext[i] : Math.min(T.muro[0][i], T.muro[1][i]);
  if (!en && Math.abs(c.d) + L < lim) return; if (en && dp + L < P.ext[i] && dp - L > P.wi + .9) return;
  const s = Math.sin(c.psi), k = Math.cos(c.psi);
  for (let q = 0; q < 4; q++) { const zf = (q < 2 ? L : -L), xl = q & 1 ? -W : W, rx = s * zf + k * xl, rz = k * zf - s * xl, la = c.d + rx * T.nx[i] + rz * T.nz[i]; let pen, sg;
    if (en) { const lp = la * P.sg; if (lp > P.ext[i]) { pen = lp - P.ext[i]; sg = -P.sg; } else { pen = P.wi + .9 - lp; sg = P.sg; } } else { const l = la >= 0 ? 0 : 1; pen = Math.abs(la) - T.muro[l][i]; sg = l ? 1 : -1; }
    if (pen > 0) { const nx = T.nx[i] * sg, nz = T.nz[i] * sg, mo = Math.min(pen, .05); c.x += nx * mo; c.z += nz * mo; c.d += sg * mo; const J = impulso(c, rx, rz, nx, nz, c.suave ? .04 : .1, c.sim ? .34 : c.suave ? .1 : .22); if (c.suave && J > 0) c.r *= .82; if (pen > .6) { c.u *= .985; } if (J > 0) { const g = J / e.m; if (g > c.golpe) { c.golpe = g; c.golpeX = c.x + rx; c.golpeZ = c.z + rz; c.golpeF = zf > 0; } } if (Math.abs(c.u) > 6) c.roza = .12; } }
}
const CQ = { ax: 0, az: 0, bx: 0, bz: 0 }; // dónde se han tocado, en cada uno
function choqueCoches(a, b) { // cajas orientadas, ejes separadores (en el pit lane no hay contacto)
  if (a.enPit && b.enPit || a.fantasma || b.fantasma || a.q && ajenosQ(a, b)) return 0;
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 36 || Math.abs((a.y || 0) - (b.y || 0)) > 3) return 0; const sa = Math.sin(a.psi), ca = Math.cos(a.psi), sb = Math.sin(b.psi), cb = Math.cos(b.psi); const La = a.e.largo / 2, Wa = a.e.ancho / 2, Lb = b.e.largo / 2, Wb = b.e.ancho / 2; let mp = 1e9, mx = 0, mz = 0;
  for (const [ax, az] of [[sa, ca], [ca, -sa], [sb, cb], [cb, -sb]]) { const d = dx * ax + dz * az, ra = La * Math.abs(ax * sa + az * ca) + Wa * Math.abs(ax * ca - az * sa), rb = Lb * Math.abs(ax * sb + az * cb) + Wb * Math.abs(ax * cb - az * sb), p = ra + rb - Math.abs(d); if (p <= 0) return 0; if (p < mp) { mp = p; const s = d >= 0 ? 1 : -1; mx = ax * s; mz = az * s; } }
  const M = a.e.m + b.e.m; a.x -= mx * mp * b.e.m / M; a.z -= mz * mp * b.e.m / M; b.x += mx * mp * a.e.m / M; b.z += mz * mp * a.e.m / M;
  // punto de contacto aproximado
  const pt = (o, s, c, L, W, X, Z) => { const f = clamp((X - o.x) * s + (Z - o.z) * c, -L, L), l = clamp((X - o.x) * c - (Z - o.z) * s, -W, W); return [s * f + c * l, c * f - s * l]; };
  const [rax, raz] = pt(a, sa, ca, La, Wa, b.x, b.z), [rbx, rbz] = pt(b, sb, cb, Lb, Wb, a.x + rax, a.z + raz); const vax = sa * a.u + ca * a.v + a.r * raz, vaz = ca * a.u - sa * a.v - a.r * rax, vbx = sb * b.u + cb * b.v + b.r * rbz, vbz = cb * b.u - sb * b.v - b.r * rbx; const vn = (vbx - vax) * mx + (vbz - vaz) * mz; if (vn >= 0) return 0;
  const ra = raz * mx - rax * mz, rb = rbz * mx - rbx * mz, J = -1.12 * vn / (1 / a.e.m + 1 / b.e.m + ra * ra / a.e.Izz + rb * rb / b.e.Izz), /* la chapa se deforma: casi no rebotan */ ap = (o, s, c, rx, rz, X, Z, k) => { let vx = s * o.u + c * o.v + X / o.e.m, vz = c * o.u - s * o.v + Z / o.e.m; o.u = s * vx + c * vz; o.v = c * vx - s * vz; o.r = clamp(o.r + (rz * X - rx * Z) / o.e.Izz * k, -5, 5); };
  CQ.ax = a.x + rax; CQ.az = a.z + raz; CQ.bx = b.x + rbx; CQ.bz = b.z + rbz; ap(a, sa, ca, rax, raz, -J * mx, -J * mz, a.suave ? .45 : a.sim ? 1 : .6); ap(b, sb, cb, rbx, rbz, J * mx, J * mz, b.suave ? .45 : b.sim ? 1 : .6); return J;
}
// Cambio automático
function cajaAuto(c) {
  const e = c.e, n = e.marchas.length; if (c.cambio > 0 || n === 1 || c.marcha < 1) return; const rel = e.marchas, v = Math.abs(c.u), rp = k => v / e.R * rel[k - 1] * 60 / TAU;
  if (c.marcha < n && c.rpm > e.rpm * (e.subir || .975) && c.ultimoCambio > .12 && rp(c.marcha) > e.rpm * .86) subir(c); else if (c.marcha > 1 && c.ultimoCambio > .16 && rp(c.marcha - 1) < e.rpm * (c.freno > .1 ? .93 : .74)) bajar(c);
}
const subir = c => { if (c.marcha < c.e.marchas.length) { c.marcha++; c.cambio = c.marcha > 1 ? c.e.tCambio : 0; c.ultimoCambio = 0; c.evento = 'sube'; } };
const bajar = c => { if (c.marcha > -1) { c.marcha--; if (c.marcha === 0 && c.u > 2) { c.marcha = 1; return; } c.cambio = c.e.tCambio * .6; c.ultimoCambio = 0; c.evento = 'baja'; } };
// Dirección con límite de deriva: mando [-1,1] → ángulo de rueda
function direccion(c, mando, dt, ayuda) {
  const e = c.e, bf = Math.atan2(c.v + c.r * e.a, Math.max(4, Math.abs(c.u))), t = smooth(5, 16, c.u); const lento = mando * e.tope, rapido = bf * (.55 + .25 * ayuda) + mando * Math.min(e.tope, KPY * 1.12 + e.bat * e.muD * (G + e.kl * c.u * c.u / e.m) / Math.max(60, c.u * c.u) * .22);
  const ob = clamp(lerp(lento, rapido, t), -e.tope, e.tope), vel = lerp(3.2, 2.1, t) * dt; c.dir += clamp(ob - c.dir, -vel, vel);
}
// ───────────────────────── Estándar: el mismo coche, más sereno para quien lo conduce ─────────────────────────
const AGSUA = { [SUP.HIERBA]: .6, [SUP.GRAVA]: .62 }; // pisar la hierba resta, pero no arranca el coche de las manos
function amansa(c, e, llu, g, ql, f) { // el giro sigue al volante sin latigazos y, tras un toque, se calma en menos de un segundo
  const u = c.u, lim = 1.02 * e.muT * llu * (g + ql / e.m) / Math.max(6, u), ro = clamp(u * Math.tan(c.dir) / e.bat, -lim, lim), be = Math.atan2(c.v, Math.max(3, u)), k = f < 1 ? f : c.esp > 0 ? 1 : .35, tq = f === 1 && c.tToque < .8 ? 1 - c.tToque / .8 : 0;
  c.mzA = c.modoDer ? 0 : e.Izz * (clamp((ro - c.r) * 2.6, -3, 3) * k * smooth(7, 22, u) + be * 7 * k * smooth(.045, .14, Math.abs(be)) - c.r * 3.2 * tq * (Math.abs(c.r) > Math.abs(ro) ? 1 : 0));
}
// Dirección de quien conduce en Estándar: el volante a tope queda justo por debajo del límite y, sin tocarlo, el coche acompaña a la pista
function direccionStd(c, mando, dt) {
  const e = c.e, T = c.T, u = Math.max(4, Math.abs(c.u)), t = smooth(5, 16, c.u), bf = Math.atan2(c.v + c.r * e.a, u), av = mando * e.tope; let rap = bf * .72 + mando * Math.min(e.tope, KPY * .94 + e.bat * e.muD * (G + e.kl * c.u * c.u / e.m) / Math.max(60, c.u * c.u) * .2);
  const li = (1 - Math.min(1, Math.abs(mando) * 1.6)) * smooth(9, 24, c.u) * (Math.abs(c.d) < T.hw + 2 ? 1 : .3); if (li > .01 && c.u > 0) { const j = (c.idx + Math.round((u * .45 + 5) / T.ds)) % T.N, j2 = (j + 3) % T.N; let eh = T.rumbo[j] - c.psi; eh -= Math.round(eh / TAU) * TAU; let kr = T.rumbo[j2] - T.rumbo[j]; kr -= Math.round(kr / TAU) * TAU; if (Math.abs(eh) < .7) rap += li * e.bat * (clamp(eh, -.3, .3) * 1.5 / u + .45 * kr / (3 * T.ds)); }
  const ob = clamp(lerp(av, rap, t), -e.tope, e.tope), vel = lerp(3.2, 1.7, t) * dt; c.dir += clamp(ob - c.dir, -vel, vel);
}
// Moto: el mando pide inclinación. Con ayuda, el tope queda justo por debajo del límite y la moto acompaña a la pista
function direccionMoto(c, mando, dt, ayuda) {
  const e = c.e, T = c.T, u = Math.max(3, Math.abs(c.u)), ayM = (ayuda ? .965 : 1.05) * Math.min(e.muD, e.muT) * (c.agarreAmb || 1) * (G + e.kl * u * u / e.m) * Math.min(1, .55 + .45 * smooth(0, 9, u)); let k = mando * ayM / (u * u); k = clamp(k, -.42, .42);
  // La ayuda acompaña la curva algo por debajo de lo que pide (el resto lo pones tú), endereza y te aparta del borde
  if (ayuda) { const li = (1 - Math.min(1, Math.abs(mando) * 1.5)) * smooth(9, 24, c.u) * (Math.abs(c.d) < T.hw + 2 ? 1 : .3); if (li > .01) { const m = Math.round(4 / T.ds) || 1, j = (c.idx + Math.round((u * .22 + 2) / T.ds)) % T.N; let kr = T.rumbo[(j + m) % T.N] - T.rumbo[mod(j - m, T.N)]; kr -= Math.round(kr / TAU) * TAU; kr /= 2 * m * T.ds; let eh = T.rumbo[c.idx] - c.psi; eh -= Math.round(eh / TAU) * TAU; const lb = T.hw * .62, ex = Math.max(0, Math.abs(c.d) - lb) * Math.sign(c.d); if (Math.abs(eh) < .7) k += li * (.9 * kr + (clamp(eh, -.3, .3) - clamp(ex * .035, -.09, .09)) * 1.5 / u); } }
  const ob = clamp(Math.atan(e.bat * k), -e.tope, e.tope), vel = lerp(2.6, .9, smooth(8, 40, u)) * dt; c.dir += clamp(ob - c.dir, -vel, vel);
}
// ───────────────────────── Simulación ─────────────────────────
// Cada coche lleva solo las ayudas que lleva el de verdad. kg: depósito lleno · op: temperatura ideal del neumático · an: margen
// fr: discos de carbono (c) o de acero (a) · tb: retardo del turbo en segundos · cal: mantas térmicas en parrilla
const AGSIM = { [SUP.ASF]: 1, [SUP.PIANO]: .93, [SUP.HIERBA]: .43, [SUP.GRAVA]: .5, [SUP.ESCAPE]: .96 };
// Fichas ajustadas a cifras reales: aceleración, punta y vuelta. El monoplaza híbrido queda a un 1-2 % de las poles de verdad en 14 circuitos
const FICHAR = {
  f1h: { kw: 600, vmax: 309, vtop: 356, cla: 6.6, muD: 1.72, muT: 1.82, freno: 50000, repA: .44 }, f1v10: { m: 605, cla: 4.9, muD: 1.66, muT: 1.78, freno: 38000, vmax: 345, vtop: 368 }, f2: { vmax: 304, vtop: 332, cla: 4.2, muD: 1.62, muT: 1.7, freno: 38000 }, fe: { kw: 300, vmax: 282, vtop: 300 },
  lmh: { kw: 440, trac: 'T', vmax: 320, vtop: 345, cla: 4.5, muD: 1.58, muT: 1.66, freno: 42000 }, gt3: { cla: 3.2, muD: 1.5, muT: 1.57, vmax: 278, vtop: 290 }, tcr: { muD: 1.36, muT: 1.31, vmax: 248 }, hyper: { kw: 860, trac: 'T', vmax: 392, vtop: 415 }, super: { kw: 430, vmax: 322 }, rally: { muD: 1.14, muT: 1.15 },
  clasico: { muD: .93, muT: .99 }, jdm: { muD: 1.06, muT: 1.09, dif: 90 }, f67: { muD: 1.02, muT: 1.12 }, muscle: { muD: .98, muT: 1.03 }, camion: { muD: .96, muT: 1.02 },
};
const REAL = {
  f1h: { abs: 0, tc: 0, kg: 105, op: 98, an: 34, fr: 'c', tb: .12, cal: 1 }, f1v10: { abs: 0, tc: 1, kg: 85, op: 95, an: 34, fr: 'c', cal: 1 }, f2: { abs: 0, tc: 0, kg: 95, op: 95, an: 36, fr: 'c', tb: .3 }, fe: { abs: 0, tc: 0, kg: 0, op: 78, an: 40, fr: 'c' },
  lmh: { abs: 0, tc: 1, kg: 65, op: 92, an: 38, fr: 'c', tb: .15 }, gt3: { abs: 1, tc: 1, kg: 85, op: 90, an: 40, fr: 'a' }, tcr: { abs: 0, tc: 0, kg: 70, op: 85, an: 42, fr: 'a', tb: .25 }, rally: { abs: 0, tc: 0, kg: 55, op: 78, an: 46, fr: 'a', tb: .2 },
  hyper: { abs: 1, tc: 1, esp: 1, kg: 70, op: 78, an: 48, fr: 'c', tb: .3 }, super: { abs: 1, tc: 1, esp: 1, kg: 60, op: 76, an: 48, fr: 'c' }, ev: { abs: 1, tc: 1, esp: 1, kg: 0, op: 76, an: 48, fr: 'c' }, muscle: { abs: 1, tc: 1, esp: 1, kg: 50, op: 74, an: 50, fr: 'a' }, suv: { abs: 1, tc: 1, esp: 1, kg: 65, op: 74, an: 50, fr: 'a', tb: .3 },
  jdm: { abs: 1, tc: 0, kg: 48, op: 76, an: 48, fr: 'a', tb: .4 }, clasico: { abs: 0, tc: 0, kg: 70, op: 72, an: 52, fr: 'a' }, f67: { abs: 0, tc: 0, kg: 110, op: 76, an: 46, fr: 'a' }, kart: { abs: 0, tc: 0, kg: 6, op: 72, an: 42, fr: 'a' }, camion: { abs: 1, tc: 0, kg: 250, op: 80, an: 50, fr: 'a', tb: .4 },
};
// Reparto del calor (eje delantero, eje trasero, discos): calibrado para que a ritmo de carrera cada coche trabaje en su temperatura
const TERM = { f1h: [0.3, 0.2, 0.74], f1v10: [0.23, 0.14, 0.61], f2: [0.54, 0.34, 0.89], fe: [0.58, 0.59, 1.41], lmh: [0.6, 0.44, 0.95], gt3: [0.82, 0.57, 0.64], hyper: [0.79, 0.36, 0.92], super: [0.72, 0.66, 1.23], ev: [0.46, 0.55, 1.07], muscle: [0.94, 0.59, 0.81], clasico: [0.98, 0.7, 0.81], jdm: [0.93, 0.6, 0.74], rally: [0.66, 0.99, 0.86], tcr: [0.54, 1.83, 0.7], f67: [1.1, 0.44, 0.71], kart: [1.11, 0.66, 1.38], camion: [1.11, 0.76, 1.48], suv: [0.59, 0.81, 0.7] };
const realDe = e => REAL[e.id] || REAL.gt3;
function ponSim(c) { const R = realDe(c.e), t0 = R.cal ? 82 : 62; c.sim = { kg: R.kg, op: R.op, an: R.an, gt: [1, 1, 1, 1], gb: [1, 1, 1, 1], sy: [0, 0, 0, 0], ts: [t0, t0, t0, t0], tb: [220, 220, 220, 220], pista: 1, rep: R.abs ? 0 : .035, sus: 0, tur: 0, sob: 0, bloq: 0 }; c.temp = [t0, t0, t0, t0]; c.suave = 0; return c.sim; }
// Temperatura: el roce calienta la superficie, la superficie calienta el núcleo, y el agarre depende sobre todo del núcleo
function calorRueda(c, S, q, Ft, des, Fz, Tb, V, dt, amb) {
  const e = c.e, ref = (e.m * G / 4) * 1.5, m = amb.mojado || 0, ta = amb.temp;
  if (S.fijo) { S.ts[q] = c.temp[q] = S.op; c.mojA = m; return; } const K = TERM[e.id] || TERM.gt3, roce = Math.min(150, Math.abs(Ft) * des / ref) * 6 * K[q < 2 ? 0 : 1], giro = V * Fz / ref * .05, cal = Math.max(0, S.ts[q] - S.op); S.ts[q] += (roce + giro - (S.ts[q] - ta) * (.05 + V * .0012) * (1 + 1.5 * m) * (1 + cal / 90) - (S.ts[q] - c.temp[q]) * .5) * dt; S.ts[q] = clamp(S.ts[q], ta - 5, 240); c.temp[q] += (S.ts[q] - c.temp[q]) * .045 * dt;
  const op = S.op + (c.comp === 'B' ? -7 : c.comp === 'D' ? 8 : c.comp === 'I' ? -30 : c.comp === 'L' ? -42 : 0), x = (c.temp[q] * .72 + S.ts[q] * .28 - op) / S.an; c.mojA = m; S.gt[q] = 1.005 - (x < 0 ? .085 * Math.min(1.7, x * x) : .1 * Math.min(1.9, x * x));
  const car = realDe(e).fr === 'c', pot = Tb * Math.abs(c.w[q]) / 1000; S.tb[q] += (pot * 1370 / e.m * K[2] - (S.tb[q] - ta) * (car ? .022 + V * .0016 : .016 + V * .0011)) * dt; S.tb[q] = clamp(S.tb[q], ta, 1250); const t = S.tb[q]; S.gb[q] = car ? lerp(.72, 1, smooth(90, 330, t)) * (1 - .22 * smooth(950, 1200, t)) : lerp(.93, 1, smooth(40, 140, t)) * (1 - .34 * smooth(560, 860, t));
  if (!c.abs && c.freno > .15 && V > 6 && Math.abs(c.w[q] * e.R) < V * .35) S.bloq = .25;
}
function cargaPianos(c, S, F, V) { // los dientes del piano y la hierba hacen botar la rueda; fuera de la trazada hay menos goma
  S.bloq = Math.max(0, S.bloq - 1 / 240); for (let q = 0; q < 4; q++) { const su = c.sup[q]; if (su === SUP.ASF || su === SUP.ESCAPE) continue; const s = (c.idx + c.f) * c.T.ds + (q > 1 ? 0 : c.e.bat); F[q] *= 1 + (su === SUP.PIANO ? .16 : .24) * Math.sin(s * (su === SUP.PIANO ? 3.4 : 1.9) + q * 2.1) * Math.min(1, V / 26); }
  const T = c.T, l = T.linea[c.idx], x = Math.abs(c.d - l), m = c.mojA || 0; S.pista = m > .35 ? 1 - .03 * (1 - smooth(.8, 2.6, x)) : 1 - .045 * smooth(1.5, 4.6, x);
}
function motorSim(c, S, gas, rpmR, dt) { // turbo con retardo y motor que sufre si reduces de más
  const e = c.e, tb = realDe(e).tb; if (rpmR > e.rpm * 1.07 && c.marcha > 0) { S.sob += dt; if (S.grave) c.danos = Math.min(1, c.danos + dt * .22 * (rpmR / e.rpm - 1.05) * 6); } else S.sob = Math.max(0, S.sob - dt); if (!tb) return 1; const ob = gas * smooth(.16, .5, c.rpm / e.rpm); S.tur += (ob - S.tur) * Math.min(1, dt / (ob > S.tur ? tb : .12)); return .58 + .42 * Math.min(1, S.tur / Math.max(.05, gas));
}
// En Simulación el volante manda directamente. Con teclas o pantalla no se puede dosificar, así que el giro se queda cerca del límite
function direccionSim(c, mando, dt, digital) {
  const e = c.e, u = Math.max(4, Math.abs(c.u)), t = smooth(6, 18, c.u), bf = Math.atan2(c.v + c.r * e.a, u), lim = Math.min(e.tope, KPY * (digital ? .9 : 1.12) + e.bat * e.muD * (G + e.kl * c.u * c.u / e.m) / Math.max(60, c.u * c.u) * (digital ? .2 : .3)), ob = clamp(lerp(mando * e.tope, mando * lim + bf * .5, t), -e.tope, e.tope), vel = (digital ? 1.9 + 3.4 * smooth(.035, .12, Math.abs(bf)) : 2.6 + 3 * smooth(.03, .12, Math.abs(bf))) * dt; c.dir += clamp(ob - c.dir, -vel, vel);
}
// Freno y acelerador asistidos al girar: recortan lo que no cabe en la curva. Cada uno se activa por separado
const derivaT = c => Math.abs(Math.atan2(c.v - c.e.b * c.r, Math.max(3, c.u))) * smooth(4, 10, c.u); // cuánto se va el eje trasero: girar despacio no cuenta
function dosifica(c, fre, gas) {
  const e = c.e, S = c.sim, V2 = c.u * c.u, su = Math.min(...c.sup.map(q => AGSIM[q])), mu = Math.min(e.muD, e.muT) * c.gw * Math.min(...S.gt) * S.pista * (su < .9 ? su * .8 : 1), N = (e.m + S.kg * c.comb) * G + e.kl * V2, libre = Math.sqrt(Math.max(.06, 1 - (Math.abs(c.ay) * e.m / Math.max(1, mu * N)) ** 2)); if (fre) c.freno = Math.min(c.freno, clamp(mu * N * (c.abs ? 1.04 : .84) * libre / e.freno, .12, 1)); if (gas && c.marcha > 0 && c.u > 0) { const rel = e.marchas[c.marcha - 1] || 1, F = e.parMax * interpPar(PAR[e.par], clamp(c.rpm / e.rpm, 0, 1)) * rel * .93 / e.R, tr = e.trac === '4' ? 1 : e.trac === 'T' ? Math.min(.7, 1 - e.repD + .1) : e.repD - .08, be = derivaT(c); c.gas = Math.min(c.gas, clamp(mu * N * tr * (c.tc ? lerp(.95, 1.3, smooth(.93, .995, libre)) : .8) * libre / Math.max(1, F) /* en recta, el control de tracción basta */, .08, 1) * (1 - .9 * smooth(.07, .18, be))); }
}
// ───────────────────────── Perfil de velocidad e IA ─────────────────────────
function perfilVelocidad(T, e, amb, marg = 1) { // marg reduce solo la adherencia: en recta todos aceleran a tope; amb.fino, de 0 a 1, cuánto apura la frenada y la salida de curva
  const fino = amb.fino || 0, kF = lerp(.86, .97, fino), kA = e.trac === '4' ? .95 : lerp(.62, .8, fino), { N, ds, klinea: k, kv, bk, pend } = T, V = new Float32Array(N); const mu = Math.min(e.muD, e.muT) * .93 * amb.agarre * marg, vm = e.vmax / 3.6 * (e.drs ? 1.13 : e.ersKw ? 1.05 : 1.02), kl = e.kl / e.m, kd = e.kd / e.m, P = (e.kw + (e.ersKw || 0) * .75) * 1000 * .9 / e.m;
  for (let i = 0; i < N; i++) { const a = Math.abs(k[i]) + 1e-6, g = Math.max(3, G); const per = -bk[i] * Math.sign(k[i]) * G; const den = a - mu * (kl + clamp(kv[i], -.01, .004)); V[i] = den <= 1e-6 ? vm : Math.min(vm, Math.sqrt((mu * g + per) / den)); }
  for (let r = 0; r < 2; r++) {
    for (let q = N - 1; q >= 0; q--) { const i = q, b = (i + 1) % N, v = V[b], am = mu * (G + (kl + clamp(kv[i], -.01, .004)) * v * v), al = v * v * Math.abs(k[i]), f = Math.sqrt(Math.max(.02, 1 - (al / am) ** 2)); const dec = Math.min(e.freno / e.m * .95, am * kF) * f + kd * v * v + G * pend[i]; V[i] = Math.min(V[i], Math.sqrt(v * v + 2 * Math.max(1.5, dec) * ds)); }
    for (let i = 0; i < N; i++) { const b = (i + 1) % N, v = V[i], am = mu * (G + kl * v * v), al = v * v * Math.abs(k[i]), f = Math.sqrt(Math.max(.02, 1 - (al / am) ** 2)); const ac = Math.min(P / Math.max(v, 6), am * kA * f) - kd * v * v - .15 - G * pend[i]; V[b] = Math.min(V[b], Math.sqrt(Math.max(25, v * v + 2 * ac * ds))); }
  }
  const W = new Float32Array(N), vt = vm * 1.12; for (let i = 0; i < N; i++) { const a = Math.abs(k[i]) + 1e-6, per = -bk[i] * Math.sign(k[i]) * G, den = a - mu * (kl + clamp(kv[i], -.01, .004)); W[i] = den <= 1e-6 ? vt : Math.min(vt, Math.sqrt((mu * G + per) / den)); }
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) { const v = W[(i + 1) % N], am = mu * (G + (kl + clamp(kv[i], -.01, .004)) * v * v), al = v * v * Math.abs(k[i]), f = Math.sqrt(Math.max(.02, 1 - (al / am) ** 2)), dec = Math.min(e.freno / e.m * .95, am * kF) * f + kd * v * v + G * pend[i]; W[i] = Math.min(W[i], Math.sqrt(v * v + 2 * Math.max(1.5, dec) * ds)); }
  let t = 0; for (let i = 0; i < N; i++) t += ds / Math.max(3, V[i]); return { V, W, tiempo: t }; // V: vuelta en solitario · W: tope de curvas y frenadas, para cuando hay rebufo
}
// La IA guarda el perfil en seco y en mojado e interpola según la adherencia que tenga en cada momento
function nuevaIA(c, perfil, nivel, r, perfilM) { return { c, V: perfil.V, W: perfil.W, Wm: perfilM?.W, Vm: perfilM ? perfilM.V : null, gs: perfil.g || 1, gm: perfilM ? perfilM.g : .6, nivel, off: 0, offObj: 0, r, ruido: r() * 100, atasco: 0, consist: .99 + r() * .012, tS: -1, reac: .12 + r() * .2, pit: 0 }; }
// Velocidad tope por curvas y frenadas (sin contar si el motor da para tanto)
const vTope = (ia, q) => { if (!ia.W) return 0; if (!ia.Wm) return ia.W[q]; const t = clamp((ia.c.gw - ia.gm) / Math.max(.01, ia.gs - ia.gm), -.3, 1.15); return Math.max(6, lerp(ia.Wm[q], ia.W[q], t)); };
const vObj = (ia, q) => { const c = ia.c; if (!ia.Vm) return ia.V[q]; const t = clamp((c.gw - ia.gm) / Math.max(.01, ia.gs - ia.gm), -.3, 1.15); return Math.max(6, lerp(ia.Vm[q], ia.V[q], t)); };
// ── Espacio entre coches: todos los que van en paralelo tienen derecho a su ancho hasta la línea blanca ──
const KCAR = 1.6, KVL = .15, KLOO = .34; const HOLG = .5, _pa = { lo: 0, hi: 0, n: 0, lim: 0, del: null, gap: 0, ocI: 0, ocD: 0, curva: 0, azul: 0, pri: 0 }; // aire entre costados (m)
const J_VSC = () => globalThis.J_VSC_K || 0;
const curvaMedia = T => { if (T.km) return T.km; const { N, k, ds } = T, r = Math.max(1, Math.round(9 / ds)), m = T.km = new Float32Array(N); for (let i = 0; i < N; i++) { let a = 0; for (let q = -r; q <= r; q++) a += k[(i + q + N) % N]; m[i] = a / (2 * r + 1); } return m; };
const vLat = o => { const T = o.T, i = o.idx, s = Math.sin(o.psi), k = Math.cos(o.psi); return (s * o.u + k * o.v) * T.nx[i] + (k * o.u - s * o.v) * T.nz[i]; };
function pasillo(ia, coches, v, aBox, sal) {
  const c = ia.c, T = c.T, e = c.e, N = T.N, R = _pa, W = e.ancho / 2, km = curvaMedia(T), borde = T.hw - W - .12; let hi = T.hw - W - .35, lo = -hi, sI = 0, sD = 0, nI = 1e9, nD = 1e9, mg = 1e9; R.n = 0; R.lim = 1e9; R.del = null; R.ocI = R.ocD = 0; R.azul = 0; R.pri = 0;
  { let m = 0; const f = Math.round((12 + v * 1.25) / T.ds), p = Math.max(2, Math.round(8 / T.ds)); for (let q = 0; q < f; q += p) { const k = km[(c.idx + q) % N]; if (Math.abs(k) > Math.abs(m)) m = k; } R.curva = m; }
  for (const o of coches) {
    if (o === c || o.fuera || o.parada || o.enPit || o.fantasma || c.q && ajenosQ(c, o)) continue; let ds = (o.idx + o.f - c.idx - c.f) * T.ds; if (ds > T.L / 2) ds -= T.L; if (ds < -T.L / 2) ds += T.L; if (ds < -45 || ds > 60) continue;
    const LL = (e.largo + o.e.largo) / 2, gap = Math.abs(ds) - LL, wo = o.e.ancho / 2, vo = vLat(o), od = o.d + clamp(vo * .3, -1, 1), dl = od - c.d, an = W + wo, dv = v - o.u, ext = Math.abs(o.d) > T.hw + .3; if (Math.abs(o.d) - wo > T.hw + .2) continue;
    // bandera azul: me dobla alguien que viene rápido por detrás
    if (ds < -LL && o.prog !== undefined && c.prog !== undefined && o.prog - c.prog > T.L * .5 && !c.yo) R.azul = o.d > 0 ? -1 : 1;
    const cierra = ds > 0 ? dv : -dv, llega = cierra > .4 ? gap / cierra : 99, lado = Math.abs(dl) > an * .55 || Math.abs(o.d - c.d) > an * .7;
    // alguien se ha metido por dentro frenando más tarde: ya no se le puede cerrar, así que se le deja llegar
    if (ds < 0 && gap > 0 && gap < 8 && !c.yo && !o.yo && !o.hum && !sal && o.ia?.lanz > 0 && o.ia.gana && o.ia.vict === c.rid && v > 11 && Math.abs(dl) > an * .6) R.lim = Math.min(R.lim, Math.max(9, o.u - 2.2));
    // en paralelo ahora, o a punto de estarlo con el coche ya puesto a un lado
    if (gap < 1.1 || lado && (ds < 0 ? llega < .75 && gap < 14 : llega < .9 && gap < 18)) {
      if (gap > .2 && !lado) { if (ds > 0 && gap < mg) { mg = gap; R.del = o; } continue; }
      if (aBox && T.pit && dl * T.pit.sg > 0 && o.ia?.pit !== 1) R.lim = Math.min(R.lim, Math.max(16, o.u - 5)); // voy a boxes y me tapa: le dejo pasar
      R.n++; if (dl > 0) { sI += ext ? .01 : o.e.ancho + HOLG; nI = Math.min(nI, od - wo - HOLG - W); } else { sD += ext ? .01 : o.e.ancho + HOLG; nD = Math.min(nD, -od - wo - HOLG - W); }
      if (gap < 0) { R.pri += ds > 0 ? -1 : 1; if (ds < 0 && -ds < LL * .72 && !c.yo && !o.yo && !o.hum && !sal && v > 11 && o.ia?.gana !== 0 && !(ia.resp > 0) && !(T.c?.street && !(o.ia?.lanz > 0)) && (Math.abs(R.curva) > 1 / 260 && dl * R.curva > 0 || o.ia?.lanz > 0) && o.u > c.u - 4) R.lim = Math.min(R.lim, Math.max(9, o.u - 1.2 + (o.ia?.audaz ?? .5) * -1.2)); } continue;
    }
    if (ds > 0) { const tt = cierra > .3 ? gap / cierra : 99; if (gap < 9 + v * .35 || tt < 2.2) { if (Math.abs(o.d - (T.linea[(c.idx + 4) % N] + ia.off + (ia.vd || 0))) < an + .5 || Math.abs(o.d - c.d) < an + .15) { if (gap < mg) { mg = gap; R.del = o; } } else if (gap < 14) { if (o.d > c.d) R.ocI = Math.max(R.ocI, T.hw - o.d + wo + HOLG); else R.ocD = Math.max(R.ocD, T.hw + o.d + wo + HOLG); } } }
  }
  // los que ya van a mi lado también ocupan sitio para adelantar por ahí
  if (sI) { hi = Math.min(hi, T.hw - .2 - sI - W, Math.max(nI, -borde)); R.ocI = Math.max(R.ocI, sI); } if (sD) { lo = Math.max(lo, -(T.hw - .2 - sD - W), Math.min(-nD, borde)); R.ocD = Math.max(R.ocD, sD); }
  if (lo > hi + .05 && R.n) { if (sI && !sD) { hi = Math.max(hi, -borde); lo = -borde; } else if (sD && !sI) { lo = Math.min(lo, borde); hi = borde; } if (lo > hi) for (const o of coches) if (o !== c && !o.fuera) { const x = Math.abs((o.idx - c.idx) * T.ds); if (x < 8) R.lim = Math.min(R.lim, Math.max(8, o.u - 3)); } } // no cabemos: aflojo yo
  R.lo = lo; R.hi = hi; R.gap = mg; return R;
}
// Velocidad que admite un carril fijo a la distancia lateral d, contando con la frenada
function velCarril(ia, d, v, tarde) { // tarde: ataque comprometido, apura la frenada
  const c = ia.c, T = c.T, e = c.e, km = curvaMedia(T), mu = Math.min(e.muD, e.muT) * .93 * c.gw * (ia.nivel > .5 ? Math.min(tarde ? .99 : .96, ia.nivel + (tarde ? .08 : .03)) : .85), kl = e.kl / e.m, dec = Math.min(e.freno / e.m * .9, mu * (G + kl * v * v)) * (tarde ? .92 : lerp(.74, .84, ia.fino || 0)), f = Math.min(170, v * v / (2 * Math.max(3, dec)) + 14); let m = 1e9;
  for (let x = 0; x < f; x += 6) { const k = km[(c.idx + Math.round(x / T.ds)) % T.N], q = Math.abs(k / Math.max(.25, 1 - k * d)), den = q - mu * kl; if (den <= 1e-5 || q < 1 / 900) continue; m = Math.min(m, mu * G / den + 2 * dec * x); } return Math.sqrt(m);
}
// Batería y DRS automáticos: la misma regla para los rivales y para quien conduce. «pelea»: hay alguien cerca por delante o al lado
function ersAuto(c, pelea) {
  if (!c.e.ersKw || c.gas < .95) return c.ersA = 0; if (c.sim || c.simM) return c.ersA = c.u > 28 && c.u < 84 && c.bateria > (pelea ? .06 : c.ersA ? .22 : .4) && Math.abs(c.T.klinea[c.idx]) < 1 / 500 ? 1 : 0;
  return c.ersA = c.u > 35 && c.bateria > (pelea ? .06 : .38) && Math.abs(c.T.k[c.idx]) < 1 / 700 ? 1 : 0;
}
const drsAuto = c => c.u > 45 && c.gas > .95 && Math.abs(c.T.klinea[c.idx]) < 1 / 900 && (!globalThis.J_SIM && !J.drsR || drsPuede(c)) ? 1 : 0;
function enPelea(c, coches) { const T = c.T; for (const o of coches) { if (o === c || o.fuera || o.enPit) continue; let d = (o.idx - c.idx) * T.ds; if (d > T.L / 2) d -= T.L; if (d < -T.L / 2) d += T.L; if (d > -c.e.largo && d < 30) return true; } return false; }
// Adelantar en recta: si llega más rápido se abre a un lado, pasa y no vuelve a la trazada hasta tener el coche entero delante
function pasaEnRecta(ia, dt, coches, pas, v, i4) {
  const c = ia.c, T = c.T, e = c.e, P = ia.pasa, o = coches.find(q => q.rid === P.rid); let x = o ? (o.idx + o.f - c.idx - c.f) * T.ds : 0; if (x > T.L / 2) x -= T.L; if (x < -T.L / 2) x += T.L; P.t -= dt; const LL = o ? (e.largo + o.e.largo) / 2 : 0;
  if (!o || o.fuera || o.enPit || P.t < 0 || x < -LL - 2 - v * .03 || x > 60 || Math.abs(pas.curva) > 1 / 260 || J_VSC() || v < 15) { ia.pasa = null; ia.noPasa = x < 0 ? 0 : 1.2; return 1e9; }
  const an = (e.ancho + o.e.ancho) / 2, dl = o.d - c.d, gap = x - LL, ocupa = P.l > 0 ? pas.ocI : pas.ocD, sitio = T.hw - P.l * o.d - o.e.ancho / 2 - (gap > .5 ? ocupa : 0), nec = e.ancho + HOLG + .12;
  if (gap > 1 && sitio < nec) { const otro = T.hw + P.l * o.d - o.e.ancho / 2 - (P.l > 0 ? pas.ocD : pas.ocI); if (otro > nec + .2 && gap > 4 + Math.max(0, v - o.u) * .9 && !P.cambio) { P.l = -P.l; P.cambio = 1; } else { ia.pasa = null; ia.noPasa = 1.6; return 1e9; } } // le han cerrado: prueba una vez por el otro lado o lo deja
  ia.offObj = clamp(o.d + P.l * (an + HOLG + .15), -T.hw + e.ancho / 2 + .3, T.hw - e.ancho / 2 - .3) - T.linea[i4]; ia.lad = P.l; ia.tLad = 1; if (gap < 0 || Math.abs(dl) > an + .12) return 1e9;
  const tl = (an + .25 - Math.abs(dl)) / (e.moto ? 2 : 2.7) + .18; return Math.max(o.u, o.u + (gap - 1.1) / tl); // solo levanta si no le da tiempo a apartarse
}
function pasoIA(ia, dt, coches, activo) {
  const c = ia.c, T = c.T, e = c.e, N = T.N, i = c.idx, v = Math.max(0, c.u); if (c.averia) return pasoAveria(ia, dt); if (!activo) { c.gas = .55; c.freno = 1; c.dir = 0; if (c.marcha > 0 && c.u < 1) c.marcha = 0; ia.tS = 0; ia.off = c.d - T.linea[i]; return; } if (ia.tS >= 0) { ia.tS += dt; if (ia.tS < ia.reac) { c.gas = .6; c.freno = 1; return; } if (c.marcha === 0) { c.marcha = 1; c.impulso = ia.buena ?? .5; } if (ia.tS > 9) ia.tS = -1; } const sal = ia.tS >= 0; if (ia.pit > 1) return pasoPitIA(ia, dt, coches);
  ia.ruido += dt * .25; let lim = 1e9, bloqueo = false, ataca = 0; if ((ia.tPos = (ia.tPos || 0) - dt) < 0) { ia.tPos = .25; const p = (globalThis.J_POS?.() || []).indexOf(c); if (p > (ia.pos ?? p)) ia.resp = (4 + ia.r() * 6) * (1 - .6 * (ia.pro || 0)); ia.pos = p; } if (ia.resp > 0) { ia.resp -= dt; ia.tLan = Math.max(ia.tLan || 0, ia.resp); } /* a quien acaban de adelantar se recompone antes de volver a la carga */ const animo = ia.animo ??= { v: 0, t: ia.r() * 9, f: 0 }; if ((animo.t -= dt) < 0) { animo.t = 22 + ia.r() * 40; const q = ia.r() * 2 - 1; animo.f = (q > 0 ? q * clamp((1.012 - ia.nivel) * .5, .002, .012) : q * .012) * (1 - .85 * (ia.pro || 0)); } animo.v += (animo.f - animo.v) * Math.min(1, dt * .25); // cada piloto tiene sus rachas
  // tráfico: pasillo libre [lo, hi] que queda tras descontar a los coches en paralelo, y maniobra si alguien estorba delante
  const hw = T.hw - e.ancho / 2 - (e.moto ? .85 : .35), P = T.pit, aBox = ia.pit === 1 && P && (P.of[i] >= 0 || mod(P.a - i, N) * T.ds < 260), i4 = (i + 4) % N, pas = pasillo(ia, coches, v, aBox, sal); lim = pas.lim; if (c.q?.ced) pas.azul = c.q.ced;
  if (pas.del) { // coche delante en mi camino: buscar hueco o quedarse detrás
    const o = pas.del, an = (e.ancho + o.e.ancho) / 2, gap = pas.gap, dv = v - o.u, dl = o.d - c.d, nec = e.ancho + HOLG + .3, izq = T.hw - o.d - o.e.ancho / 2 - pas.ocI, der = T.hw + o.d - o.e.ancho / 2 - pas.ocD; bloqueo = true;
    const cu = pas.curva, dentro = Math.sign(cu), frenada = Math.abs(cu) > 1 / 170 && gap > -1; ataca = gap < 26 && !J_VSC() && !o.averia ? 1 : 0; let mf = 260; if (ataca && v > 30) for (let x = 20; x < 260; x += 12) if (vTope(ia, (i + Math.round(x / T.ds)) % N) < v * .96) { mf = x; break; } const estela = ataca && (v > 38 || ia.resp > 0) && (ia.resp > 0 && Math.abs(dl) < an || v > 38 && Math.abs(cu) < 1 / 420 && gap > 4.2 + Math.max(0, dv) * .85 && mf > 70 + gap * 1.4) && Math.abs(o.d - T.linea[i4]) < T.hw - e.ancho / 2 - .2; const vI = izq > nec ? izq + (dentro > 0 ? 2.2 : -.6) : -9, vD = der > nec ? der + (dentro < 0 ? 2.2 : -.6) : -9; let l = vI >= vD ? 1 : -1; if (ia.lad && ia.tLad > 0 && (ia.lad > 0 ? izq : der) > nec && Math.abs(vI - vD) < 4) l = ia.lad; else { ia.lad = l; ia.tLad = 1.6; }
    const cabe = Math.max(vI, vD) > -9 && !o.averia, rapida = v > 42 && Math.abs(cu) > 1 / 420 && [40, 80, 130].every(x => vTope(ia, (i + Math.round(x / T.ds)) % N) > v * .78), hum = o.yo || o.hum || c.yo;
    // ataque comprometido en la frenada: se decide una vez, y si no sale se espera antes de volver a probar
    if (!hum && frenada && !rapida && !sal && l === dentro && cabe && v > 14 && !(ia.lanz > 0) && !(ia.tLan > 0) && !(o.ia?.resp > 0) && !J_VSC() && gap < 2.2 + v * .045 + (ia.audaz ?? .5) * 1.8 + Math.max(0, dv) * .7) { const mia = vObj(ia, i4) * ia.consist * (1 + animo.v), suya = o.ia ? vObj(o.ia, i4) * o.ia.consist * (1 + (o.ia.animo?.v || 0)) : mia; ia.lanz = 4.2; ia.vict = o.rid; ia.gana = ia.r() < clamp(.42 + .14 * (ia.pro || 0) + (mia / suya - 1) * 18 + ((ia.audaz ?? .5) - .5) * .3, .08, .92) * (T.c?.street ? .4 : 1) ? 1 : 0; ia.tLan = (5 + ia.r() * 7) * (1 - .5 * (ia.pro || 0)); }
    const lanza = rapida ? Math.abs(dl) > an * .8 : !frenada || ia.lanz > 0 && ia.vict === o.rid || hum && l === dentro && gap < 2 + (ia.audaz ?? .5) * 3.5 + dv * .7 || Math.abs(dl) > an * .8; // sin tirarse por fuera, ni desde lejos en plena frenada, ni en curva rápida si no se va ya emparejado
    // en recta: con velocidad de sobra, o frenado detrás de alguien más lento, sale a adelantar por donde haya sitio y, si puede elegir, por el lado de dentro de la próxima curva
    const enRecta = Math.abs(cu) < 1 / 420 && v > 20 && !sal && !aBox && !o.averia && !J_VSC() && !(ia.lanz > 0); ia.tRet = enRecta && ia.frenado && gap < 14 ? (ia.tRet || 0) + dt : Math.max(0, (ia.tRet || 0) - dt * 2);
    if (enRecta && !ia.pasa && !(ia.noPasa > 0) && cabe && !pas.n && !(J.fase === 'carrera' && J.tCar < 16) && Math.max(izq, der) > nec + .25 && (dv > .9 || ia.tRet > .35) && (!(ia.resp > 0) || dv > 3) && gap < 3 + Math.max(0, dv) * 1.7 + v * .06) { let me = 300; for (let x = 30; x < 300; x += 15) if (vTope(ia, (i + Math.round(x / T.ds)) % N) < v * .95) { me = x; break; } if (me > 45 + gap) { const sg = me < 300 ? Math.sign(curvaMedia(T)[(i + Math.round((me + 60) / T.ds)) % N]) : 0, pI = izq > nec ? izq + (sg > 0 ? 1.1 : 0) + (c.d > o.d + .4 ? 1.4 : 0) : -9, pD = der > nec ? der + (sg < 0 ? 1.1 : 0) + (c.d < o.d - .4 ? 1.4 : 0) : -9; ia.pasa = { rid: o.rid, l: pI >= pD ? 1 : -1, t: 14, cambio: 0 }; ia.tRet = 0; } }
    const meCede = !!o.dev?.L?.includes(c); /* me está devolviendo el puesto: paso por donde haya más sitio */ if (J_VSC() && !o.averia && !meCede) ia.offObj = 0; else if (estela) { ia.offObj = o.d - T.linea[i4]; if (cabe) ia.lad = l; } else if (cabe && (lanza || meCede) || o.averia) ia.offObj = o.d + (o.averia ? (izq > der ? 1 : -1) : l) * (an + HOLG + .12) - T.linea[i4]; else ia.offObj *= 1 - Math.min(1, dt * 1.5);
    if (!(ia.pasa && ia.pasa.rid === o.rid) && Math.abs(dl) < an + .35 && gap < 3.5 + v * .1 + Math.max(0, dv) * 1.25 + (o.freno > .12 ? v * .06 : 0)) { const sale = ataca && cabe && lanza && !frenada && !estela && gap > 1.6 && Math.abs(dl) > an * .5, pisa = Math.abs(dl) < an + .15 && (o.freno > .12 || o.ax < -4); lim = Math.min(lim, Math.max(0, o.u + (gap - 1.5 - v * (sale || ia.lanz > 0 && ia.gana && Math.abs(dl) > an * .95 ? .012 : rapida ? .075 : .045) - (pisa ? .8 + v * .025 : 0)) * 1.15)); } // si el de delante frena y aún no me he apartado, más distancia
  } ia.tLad = (ia.tLad || 0) - dt; let tarde = 0; if (ia.lanz > 0) { ia.lanz -= dt; if (ia.gana) { const o = coches.find(q => q.rid === ia.vict); let x = o && !o.fuera && !o.enPit ? (o.idx + o.f - c.idx - c.f) * T.ds : -99; if (x < -T.L / 2) x += T.L; if (x > T.L / 2) x -= T.L; if (x > -4 && x < 24) tarde = 1; else ia.lanz = 0; } } else ia.gana = 1; if (ia.tLan > 0) ia.tLan -= dt;
  if (ia.noPasa > 0) ia.noPasa -= dt; if (ia.pasa) { lim = Math.min(lim, pasaEnRecta(ia, dt, coches, pas, v, i4)); bloqueo = !!ia.pasa; ataca = ia.pasa ? 1 : ataca; }
  if (J.caos && !bloqueo && !sal && !aBox) { const q = esquivaAceite(c) || buscaCaja(c); if (q !== null) { ia.offObj = clamp(q, -hw, hw) - T.linea[i4]; bloqueo = true; } }
  if (!bloqueo) ia.offObj *= 1 - Math.min(1, dt * .5); if (pas.azul && !aBox) { ia.offObj = pas.azul * (hw - .3) - T.linea[i4]; if (Math.abs(T.klinea[i4]) < 1 / 400) lim = Math.min(lim, v * .985); } c.azul = pas.azul ? 1 : 0;
  if (ia.cede > 0) { ia.cede -= dt; lim = Math.min(lim, vObj(ia, i4) * .74); } if (J_VSC() || c.tVer > 0) lim = Math.min(lim, enFila() ? topeSC(ia, i4, dt, coches) : topeVsc(ia, i4, dt, coches));
  const wI = pasoInstinto(ia, dt, coches, Math.abs(ia.offObj) < .25 && !ia.pasa && !(ia.lanz > 0 && ia.gana) && !pas.azul && !pas.n && !(ia.tPar > 0) && !aBox && !sal && !J_VSC() && !(ia.cede > 0) && Math.abs(c.d) < T.hw), dI = q => wI > .01 ? ia.inst.D[q] * wI : 0; ia.vd = dI(i4);
  const vl = Math.min(3.4, .25 + v * (sal ? .05 : .16)); ia.offObj = clamp(ia.offObj, -2 * T.hw, 2 * T.hw); ia.off += clamp((ia.offObj - ia.off) * 2, -vl, vl) * dt;
  // el pasillo se cierra enseguida y se abre poco a poco, para no volver de golpe a la trazada
  { const cie = 11 * dt, abr = 2.4 * dt; ia.hi = ia.hi === undefined ? pas.hi : clamp(pas.hi, ia.hi - cie, ia.hi + abr); ia.lo = ia.lo === undefined ? pas.lo : clamp(pas.lo, ia.lo - abr, ia.lo + cie); if (pas.n) ia.tPar = .5; else ia.tPar = Math.max(0, (ia.tPar || 0) - dt); }
  const look = 5 + v * (ia.tPar > 0 ? KLOO : .42) + (sal ? 9 * (1 - smooth(8, 22, v)) : 0), j = (i + Math.round(look / T.ds)) % N; const vj = dI(j), desv0 = clamp(T.linea[i] + ia.off + dI(i) - c.d, -2.2, 2.2); let base = clamp(T.linea[j] + ia.off + vj + zigzag(c, v) + (noise2(ia.ruido, ia.nivel * 77) - .5) * .5, -hw, hw), lo = Math.min(ia.lo, hw), hi = Math.max(ia.hi, -hw), ceñido = 0; if (lo > hi) { const m = pas.pri >= 0 ? lo : hi; lo = hi = m; } const quiere = base; base = clamp(base, lo, hi); ceñido = Math.abs(quiere - base) > .05 || ia.tPar > 0 && (hi < hw - .1 || lo > -hw + .1);
  let objD = ceñido ? base + clamp((clamp(c.d, lo, hi) - c.d) * KCAR - vLat(c) * KVL, -2.6, 2.6) : clamp(base + desv0 * .8, -T.hw, T.hw); if (quiere !== base) ia.off += (base - T.linea[j] - vj - ia.off) * Math.min(1, dt * 3); ia.off = clamp(ia.off, -hw - T.linea[j], hw - T.linea[j]);
  if (ceñido || ia.pro > 0 && Math.abs(ia.off) > .8) lim = Math.min(lim, velCarril(ia, base, v, tarde)); // por su carril la curva es más cerrada: hay que ir a la velocidad que pide
  const ox = T.px[j] + T.nx[j] * objD - c.x, oz = T.pz[j] + T.nz[j] * objD - c.z, ld = Math.hypot(ox, oz); let al = Math.atan2(ox, oz) - c.psi; al -= Math.round(al / TAU) * TAU; const vd = Math.atan2(c.v, Math.max(5, c.u));
  const kap = 2 * Math.sin(clamp(al, -1.4, 1.4)) / ld, bf = Math.atan2(c.v + c.r * e.a, Math.max(4, c.u)), cap = Math.min(e.muD, e.muT) * .97 * (G + e.kl * v * v / e.m) * c.agarreAmb;
  // deriva delantera necesaria para la aceleración lateral pedida, con realimentación de guiñada
  const der = clamp((v * v * kap + .45 * v * (v * kap - c.r)) / Math.max(1, cap), -1.06, 1.06), ad = Math.abs(der), der0 = Math.min(1.25, Math.abs(v * v * kap / Math.max(1, cap)));
  const ro = ad >= 1 ? 1 + (ad - 1) * 2 : Math.tan(Math.asin(ad) / MC) / MB; const ob = clamp(bf + Math.sign(der) * KPY * ro, -e.tope, e.tope), geo = clamp(Math.atan(e.bat * kap) * 1.1, -e.tope, e.tope), mo = e.moto ? clamp(Math.atan(e.bat * (kap + .3 * (kap - c.r / Math.max(5, v)))), -e.tope, e.tope) : lerp(geo, ob, smooth(6, 12, v)); c.dir += clamp(mo - c.dir, -4.5 * dt, 4.5 * dt);
  // pedales
  const q = (i + Math.round(v * .1 / T.ds) + 1) % N; const recto = 1 - smooth(1 / 800, 1 / 330, Math.abs(curvaMedia(T)[i])), tira = recto * clamp(Math.max(c.rebufo * 3.2, ataca ? .8 : 0, ia.tPar > 0 ? .9 : 0), 0, 1); ia.tira = (ia.tira || 0) + (tira - (ia.tira || 0)) * Math.min(1, dt * 5); const desv = Math.abs(ia.off) > .8 && ia.tira < .4 && !tarde ? lerp(.975, .99, ia.pro || 0) : 1, v1 = vObj(ia, q), v2 = vTope(ia, q); let vo = (e.moto && Math.abs(T.klinea[q]) > 1 / 500 ? .972 : 1) * (v1 + Math.max(0, v2 - v1) * ia.tira) * ia.consist * desv * (wI > .01 ? (1 + ((ia.pro > 0 ? Math.min(ia.inst.F[q], 1.035 - .03 * ia.pro) : ia.inst.F[q]) - 1) * wI) * (1 + .011 * (1 - .9 * (ia.pro || 0)) * wI * (1 - .6 * smooth(40, 66, v))) : 1) * (1 + animo.v + (ataca ? .004 : 0) * (1 - (ia.pro || 0)) + (tarde ? clamp((1.01 - ia.nivel) * .5, .012, .055) * (1 - .7 * (ia.pro || 0)) : 0)); if (Math.abs(c.d) > T.hw + .5) vo = Math.min(vo, 28); ia.frenado = lim < vo - .8; vo = Math.min(vo, lim); if (Math.abs(al) > .5 + .3 * (ia.fino || 0) && v > 8) vo = Math.min(vo, v * .85);
  const er = vo - v; c.gas = clamp(er > 0 ? .35 + er * .55 : er > -.4 ? .25 : 0, 0, 1); c.freno = er < -.5 ? clamp(-er * .22, .08, 1) : 0; if (c.freno > 0) c.gas = 0; const fd = smooth(.6, 1.05, der0); if (v > 12) { c.gas *= 1 - .6 * fd * (e.trac === '4' ? .5 : 1); const li = cap * Math.sqrt(Math.max(.03, 1 - Math.min(1, der0) ** 2)) * (e.trac === '4' ? .78 : lerp(.52, .72, (ia.fino || 0) * smooth(.76, .92, v / Math.max(8, v1)))) + (e.kd * v * v) / e.m + .4; c.gas = Math.min(c.gas, lerp(1, li * e.m * v / (e.kw * 1000), smooth(.18, .42, der0))); } if (sal && er > 3 && der0 < .3) c.gas = 1; if (v > 10) c.gas *= 1 - .75 * smooth(.06, .13, Math.abs(vd + (e.b * c.r) / Math.max(8, v) * -1));
  c.ers = MURO.on && c.g?.mia ? ersMuro(c) : ersAuto(c, ataca || ia.tPar > 0 || c.q?.lanz); if (e.drs) c.drs = drsAuto(c);
  // decide entrar en boxes: se coloca en su lado y frena hasta la velocidad del pit lane
  if (ia.pit === 1 && P) { const o = P.of[i], x = o >= 0 ? -o * T.ds : mod(P.a - i, N) * T.ds; if (x < 260) { const xl = x + P.tA * T.ds, mal = Math.max(0, T.hw - 1.6 - c.d * P.sg - 1.2) * smooth(130, 20, x); let vm = Math.sqrt(P.lim ** 2 + 2 * Math.min(7.5, 5.6 * Math.min(e.muD, e.muT)) * c.gw * Math.max(0, xl - 6 - mal * 9)); const gk = 7.6 * Math.min(e.muD, e.muT) * c.agarreAmb; for (let m = 0; m < 90; m += 6) { const kk = Math.abs(T.k[(i + Math.round(m / T.ds)) % N]); if (kk > 1 / 160) vm = Math.min(vm, Math.sqrt(gk / kk + 2 * 5.5 * m)); } if (v > vm) { c.gas = 0; c.freno = clamp((v - vm) * .3, .15, 1); } const w = smooth(240, 70, x); ia.offObj = lerp(ia.offObj, P.sg * (T.hw - 1.6) - T.linea[(i + 4) % N], w); if (o >= 0 && o < P.tA) { if (mal > 5.5 || v > P.lim + 24) { ia.falla = true; ia.pit = 0; ia.offObj = 0; } else { ia.pit = 2; ia.tP = 0; } } } }
  // recuperación
  if (v < 1.5 && c.marcha > 0 && !sal) ia.atasco += dt; else ia.atasco = Math.max(0, ia.atasco - dt * 2); if (ia.atasco > 3.5) { ia.atasco = 0; ia.reponer = true; }
}
// Conducción automática dentro del pit lane (rivales y, si se quiere, el jugador)
const AMORT = .22; // amortiguación de guiñada al entrar en boxes
function pasoPitIA(ia, dt, coches) {
  const c = ia.c, T = c.T, P = T.pit, e = c.e, i = c.idx, o = P.of[i], v = Math.max(0, c.u), ds = T.ds; if (o < 0) { ia.pit = 0; ia.off = c.d - T.linea[i]; ia.offObj = 0; c.limitador = 0; return; }
  const bx = ia.box ?? -1, xB = bx >= 0 ? (P.box[bx] - o - c.f) * ds : 1e9, va = ia.pit < 4 && bx >= 0; // 2 entrando, 3 parado, 4 saliendo
  if (ia.pit === 3) { c.gas = 0; c.freno = 1; c.dir *= 1 - Math.min(1, dt * 6); return; }
  const fue = ia.pit === 4 && bx >= 0 ? (o + c.f - P.box[bx]) * ds : 1e9, cer = fue < 9 && coches.some(q => { if (q === c || q.fuera || !q.parada) return false; const x = (P.of[q.idx] + q.f - P.box[bx]) * ds; return x > 2 && x < 14; }); // el box de delante está ocupado: volante a tope, como en la realidad
  let hol = 0; if (ia.pit === 2 && xB < 60) for (const q of coches) if (q !== c && q.parada && !q.fuera) { const x = (P.of[q.idx] + q.f - P.box[bx]) * ds; if (x < -2 && x > -14) hol = (e.ancho + q.e.ancho) / 2 + .5; } // el box de antes está ocupado: se pasa a su lado y se entra de golpe en el propio
  const entraL = O => { const x = (O - P.box[bx]) * ds; return P.sg * (x < -8.6 ? lerp(P.df, P.db - hol, smooth(-34, -15, x)) : lerp(P.db - hol, P.db, smooth(-8.6, -.6, x))); };
  const look = cer ? 4.2 : hol && xB < 12 ? 3.4 : Math.max(5.5, v * (o < P.bA ? 1 : .6)), oj = Math.min(P.n, o + c.f + look / ds), j = mod(P.a + Math.round(oj), T.N), f = P.a + oj - Math.round(P.a + oj), box = ia.pit === 4 ? (o - P.box[bx] < 26 / ds ? bx : -1) : bx; let D = lineaPit(P, T.hw, oj, box, ds); if (ia.pit === 4 && bx >= 0) { const x = (oj - P.box[bx]) * ds; D = P.sg * lerp(P.db, P.df, cer ? smooth(-3, 9, x) : smooth(3, 15, x)); if (oj > P.tB) D = lineaPit(P, T.hw, oj, -1, ds); } if (hol && xB < 40) D = entraL(oj);
  if (o > P.i0 + 6 && o < P.i1 && c.d * P.sg < P.wi && ia.pit === 2) { ia.pit = 0; ia.falla = true; ia.off = c.d - T.linea[i]; ia.offObj = 0; c.limitador = 0; return; } // se ha pasado la entrada
  const Dh = cer || ia.pit === 4 && bx >= 0 && o - P.box[bx] < 16 / ds ? c.d : hol && xB < 40 ? entraL(o + c.f) : lineaPit(P, T.hw, o + c.f, box, ds); D += clamp(Dh - c.d, -1.6, 1.6) * .3; if (o < P.i0) { const m = .19 * look + .5; D = c.d + clamp(D - c.d, -m, m); }
  const ox = T.px[j] + T.nx[j] * D + T.tx[j] * f * ds - c.x, oz = T.pz[j] + T.nz[j] * D + T.tz[j] * f * ds - c.z, ld = Math.hypot(ox, oz); let al = Math.atan2(ox, oz) - c.psi; al -= Math.round(al / TAU) * TAU; if (v > 7) al -= (c.r - v * T.k[i]) * AMORT * smooth(7, 15, v); const ob = clamp(Math.atan(e.bat * 2 * Math.sin(clamp(al, -1.3, 1.3)) / Math.max(3, ld)), -e.tope, e.tope); c.dir += clamp(ob - c.dir, -2.6 * dt, 2.6 * dt);
  let vo = o < P.tA ? Math.sqrt(P.lim ** 2 + 2 * Math.min(7, 5.2 * Math.min(e.muD, e.muT)) * Math.max(0, (P.tA - o - 2) * ds)) : o > P.tB ? 90 : P.lim; c.limitador = o >= P.tA && o <= P.tB ? P.lim : 0;
  if (o < P.i0 + 4) { const er0 = Math.abs(lineaPit(P, T.hw, o + c.f, -1, ds) - c.d); vo = Math.min(vo, P.lim + Math.max(0, vo - P.lim) * (1 - .8 * smooth(.8, 3, er0)) - 9 * smooth(1.2, 3.6, er0) * smooth(P.tA * .3, P.tA, o)); }
  if (ia.pit === 4 && bx >= 0 && o <= P.tB) { const x = (o - P.box[bx]) * ds; if (x < 34) vo = Math.min(vo, cer ? 3.2 : 5.5 + Math.max(0, x) * .42); }
  if (hol && xB < 22) vo = Math.min(vo, 4.5 + Math.max(0, xB - 11) * .5);
  if (va) vo = Math.min(vo, Math.sqrt(Math.max(0, 2 * 5.2 * (xB - .12))), xB < 1.2 ? 1.1 : 1e9); if (va && xB <= .16) { ia.pit = 3; ia.llega = true; c.gas = 0; c.freno = 1; return; } if (va && xB < -1.5) ia.pit = 4;
  for (const q of coches) if (q !== c && !q.fuera && !q.fantasma && !((cer || hol) && q.parada)) { let x = (q.idx - i) * ds; if (x > T.L / 2) x -= T.L; if (x < -T.L / 2) x += T.L; if (x > 0 && x < 34 && Math.abs(q.d - c.d) < (e.ancho + q.e.ancho) / 2 + .25 && !(va && xB < x - 3)) vo = Math.min(vo, Math.max(0, q.u + (x - (e.largo + q.e.largo) / 2 - 2.2) * .9)); }
  if (o > P.tB) { const q = (i + Math.round(v * .1 / ds) + 1) % T.N; vo = Math.min(vo, vObj(ia, q)); if (o > P.n - 3) { ia.pit = 0; ia.off = c.d - T.linea[i]; ia.offObj = 0; } } const er = vo - v; if (c.marcha < 1) c.marcha = 1; c.gas = er > 0 ? clamp(.12 + er * .28, 0, o > P.tB ? 1 : o < P.i0 ? .3 : .75) : 0; c.freno = er < -.25 ? clamp(-er * .3, .05, 1) : 0; if (ia.pit !== 3 && v < .3 && vo > 1) ia.at2 = (ia.at2 || 0) + dt; else ia.at2 = 0; if (ia.at2 > 9) { ia.at2 = 0; ia.reponer = true; }
}
