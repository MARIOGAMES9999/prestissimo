// ───────────────────────── Instinto: cada rival toma cada curva a su manera ─────────────────────────
// La trazada ideal es una referencia, no un raíl. Un poco antes de cada curva, el piloto decide cómo la va a hacer (apurar, abrirla, buscar el vértice
// pronto o tarde, cerrar la puerta…) y por dónde irá en la recta siguiente. Con ese dibujo se calcula a qué velocidad se puede pasar, frenada incluida.
const PLANES = { // metros hacia dentro (+) o hacia fuera (−) respecto a la ideal: [entrada, giro, vértice, tras el vértice, salida], y cuánto se puede perder (s)
  limpia: { d: [0, 0, 0, 0, 0], az: .35, max: .012 },
  tardia: { d: [-.1, -1.3, -.9, .9, .5], az: .4, max: .035 },
  pronta: { d: [.5, 1.5, .1, -.7, -.3], az: .4, max: .04 },
  abierta: { d: [-.2, -.7, -1.8, -.8, 0], az: .5, max: .045 },
  cerrada: { d: [1.9, 1.5, .1, .1, .4], az: .4, max: .05 },
  dentro: { d: [3.4, 2.6, .2, -.2, 0], az: .3, max: .14 }, // defensa: por el lado de dentro desde la recta
  cruce: { d: [-.4, -1.6, -1.3, 1.3, 1.1], az: .3, max: .05 }, // abrirse para salir mejor que quien va delante
  larga: { d: [0, -.4, -2.3, -2.6, -1], az: .5, max: .5 } // se pasa de frenada
};
const V_INST = () => globalThis.J_INST ?? 1;
function iniciaInstinto(ia) {
  const r = ia.r, G1 = ['limpia', 'tardia', 'pronta', 'abierta', 'cerrada'], W = G1.map((k, i) => (i ? .25 : .55) + r() * r() * 1.5), T = ia.c.T; // cada uno tiene sus manías
  ia.inst = { G1, W, vivo: .75 + r() * .5, D: new Float32Array(T.N).fill(0), F: new Float32Array(T.N).fill(1), fin: null, k: 0, ult: 0, w: 0, def: 0, tDef: 0, err: 0, plan: 'limpia', perd: 0 };
}
const azarG = r => { let s = 0; for (let i = 0; i < 4; i++) s += r(); return (s - 2) * 1.1; }; // campana, casi siempre entre −1,5 y 1,5
function eligePlan(ia, q, coches, lejos) {
  const I = ia.inst, c = ia.c, r = ia.r, T = c.T, moj = c.mojA || 0; let del = 99, det = 99, od = null, ot = null; if (!lejos) for (const o of coches) { if (o === c || o.fuera || o.enPit || o.fantasma) continue; let x = (o.idx - c.idx) * T.ds; if (x > T.L / 2) x -= T.L; if (x < -T.L / 2) x += T.L; if (x > 0 && x < del) { del = x; od = o; } if (x < 0 && -x < det) { det = -x; ot = o; } }
  const seg = ot ? det / Math.max(15, c.u) : 9, segD = od ? del / Math.max(15, c.u) : 9, recta = I.rec > 150, viene = ot && ot.u > c.u - 3;
  // errores: pocos, más con presión, con gomas gastadas, en mojado y en los niveles bajos
  const u = Math.max(...(c.uso || [0])), pe = .0016 * (1 + (seg < 1 ? 1.6 : 0) + u * 2.5 + moj * 2) * (1 + 3 * clamp(1 - ia.nivel, 0, .2) / .1) * (c.q ? 0 : 1) * (1 - .92 * (ia.pro || 0)); if (r() < pe && q.R < 170) { I.err = 1; return 'larga'; }
  // defender: quien lo tiene pegado puede cerrar la puerta en las frenadas fuertes. Un solo cambio de línea y solo si aún no están en paralelo
  if (recta && seg < .75 && seg > .16 && viene && q.R < 130 && !c.q && !(I.tDef > 0)) { if (r() < .28 + (ia.audaz ?? .5) * .45 + .2 * (ia.pro || 0)) { I.def = 1; return 'dentro'; } I.tDef = 8; }
  if (segD < .7 && r() < .3 + (ia.audaz ?? .5) * .2 && q.R < 150) return 'cruce';
  let s = 0; for (const w of I.W) s += w; let x = r() * s; for (let i = 0; i < I.G1.length; i++) if ((x -= I.W[i]) < 0) return I.G1[i]; return 'limpia';
}
// Rellena el dibujo desde donde acababa hasta la mitad de la recta que sigue a la próxima curva
function tramoInstinto(ia, coches) {
  const I = ia.inst, c = ia.c, T = c.T, N = T.N, ds = T.ds, L = T.curvas, r = ia.r, hw = T.hw - c.e.ancho / 2 - (c.e.moto ? .9 : .42), nL = L.length; if (!nL) { I.fin = c.idx + 1e9; return; }
  if (I.fin === null) { I.fin = c.idx; I.ult = 0; let b = 1e9; L.forEach((q, i) => { const d = mod(q.a - c.idx, N); if (d < b) { b = d; I.k = i; } }); for (let k = 0; k < N; k++) { I.D[k] = 0; I.F[k] = 1; } }
  const q = L[I.k % nL], s = L[(I.k + 1) % nL]; let x0 = I.fin; const a = x0 + mod(q.a - x0, N), n = Math.max(4, mod(q.b - q.a, N)), ap = a + clamp(mod(q.ap - q.a, N), 1, n - 1), b = a + n, sig = b + mod(s.a - b, N), g = q.sg; I.rec = (a - x0) * ds * 2; let an = Math.max(0, a - x0); const hueco = (sig - b) * ds; I.k++;
  const nom = eligePlan(ia, q, coches, (a - c.idx) * ds > 420), P = PLANES[nom], rap = smooth(38, 68, ia.V[Math.round(ap) % N]), esc = I.vivo * V_INST() * (1 - .55 * (ia.pro || 0)) * (1 - .45 * rap) * (c.q ? (c.q.lanz ? .45 : .8) : 1) * (T.c?.street ? .62 : 1), chic = an * ds < 26 || hueco < 26, lib = clamp(T.hw / 6.2, .75, 1.35), pro = nom === 'larga' || nom === 'dentro'; I.plan = nom;
  let A = P.d.map((d, i) => g * (d * (pro ? 1 : esc) * lib * (chic && !pro ? .4 : 1) * (.8 + r() * .45) + azarG(r) * P.az * esc * .8)); const loss0 = P.max * (pro ? 1 : clamp(esc, .4 * (1 - .6 * (ia.pro || 0)), 1.3) * 1.15);
  // recta de después: cada uno va por donde le parece mientras no le cueste tiempo
  const carril = () => r() < .22 ? azarG(r) * .4 : (r() < .5 ? -1 : 1) * (.9 + r() * 2.7) * lib * Math.min(1.2, esc); let reta = hueco > 110 ? clamp(carril() * smooth(80, 300, hueco), -hw * .85, hw * .85) : 0, finT = Math.round(b + (sig - b) * (hueco > 380 ? .34 : .52)); let ini = I.ult;
  if (an * ds > 190 && r() < .75) { const m = Math.round(x0 + an * .55), v1 = clamp(carril(), -hw * .85, hw * .85), n2 = m - x0; for (let k = 1; k <= n2; k++) { const t = k / n2, i = (x0 + k) % N, l = T.linea[i], y = lerp(ini, v1, t * t * t * (t * (6 * t - 15) + 10)); I.D[i] = clamp(l + y, -Math.max(hw, -l), Math.max(hw, l)) - l; I.F[i] = 1; } ini = v1; x0 = m; an -= n2; }
  const pre = Math.min(an * .5, 34 / ds + 1), X = [x0, a - pre, a + (ap - a) * .45, ap, ap + (b - ap) * .45, b + Math.min((sig - b) * .3, 12 / ds), finT], des = Math.max(c.idx < I.fin ? I.fin - Math.round(150 / ds) : I.fin, I.fin - N + 2), M = finT - x0; if (M < 2) { I.fin = Math.max(finT, x0 + 1); return; }
  for (let it = 0; it < 9; it++) { // si el dibujo cuesta demasiado tiempo, se rebaja
    const Y = [ini, ...A, reta]; const v = new Float32Array(M + 1); let m = 0; for (let k = 0; k <= M; k++) { const x = x0 + k; while (m < X.length - 2 && x > X[m + 1]) m++; const t = X[m + 1] > X[m] ? clamp((x - X[m]) / (X[m + 1] - X[m]), 0, 1) : 1; v[k] = lerp(Y[m], Y[m + 1], t * t * (3 - 2 * t)); }
    const w = Math.max(1, Math.round(clamp(ia.V[Math.round(ap) % N] * .42, 9, 34) / ds)); for (let z = 0; z < 2; z++) { const S = new Float64Array(M + 2 * w + 2); for (let k = -w; k <= M + w; k++) S[k + w + 1] = S[k + w] + (k < 0 ? I.D[mod(x0 + k, N)] : v[Math.min(M, k)]); for (let k = 1; k <= M; k++) v[k] = (S[k + 2 * w + 1] - S[k]) / (2 * w + 1); }
    for (let k = 1; k <= M; k++) { const i = (x0 + k) % N, l = T.linea[i]; I.D[i] = clamp(l + v[k], -Math.max(hw, -l), Math.max(hw, l)) - l; }
    I.perd = ritmoInstinto(ia, des, finT, x0); if (I.perd <= loss0 || it === 8) break; const f = clamp(loss0 / I.perd, .55, .85); A = A.map(y => y * f); if (it > 2) reta *= .7;
  }
  { const br = 1 + Math.min(clamp(azarG(r), -1.3, 1.3) * .009 * esc, .006 * (1 - rap)); for (let k = Math.round(a - pre); k < ap; k++) I.F[mod(k, N)] *= br; } // un poco antes o un poco después, nunca en el mismo metro
  if (nom === 'larga') for (let k = Math.round(a - pre); k < b; k++) I.F[mod(k, N)] = Math.min(1.06, I.F[mod(k, N)] * (k < ap - 2 ? 1.07 : .93)); // llega colado y luego tiene que esperar
  I.ult = I.D[finT % N]; I.fin = finT;
}
// Velocidad que admite el dibujo frente a la de la trazada ideal: curva, frenada y, para la cuenta, lo que cuesta después recuperar la velocidad en la recta.
// Devuelve los segundos que se pierden
const _vi = new Float64Array(4096);
function ritmoInstinto(ia, i0, i1, x0) {
  const c = ia.c, T = c.T, N = T.N, ds = T.ds, e = c.e, D = ia.inst.D, F = ia.inst.F, V = ia.V, mu = Math.min(e.muD, e.muT) * .93 * c.gw, kl = e.kl / e.m, q = Math.max(1, Math.round(7 / ds)), h2 = (q * ds) ** 2; i0 = Math.max(i0, i1 - 4095); let vs = 1e9, per = 0;
  for (let i = i1; i >= i0; i--) { const j = mod(i, N), d2 = (D[mod(i + q, N)] - 2 * D[j] + D[mod(i - q, N)]) / h2, k0 = Math.abs(T.klinea[j]), k1 = Math.abs(T.klinea[j] + d2), v0 = V[j], cap = mu * (G + kl * v0 * v0), u0 = k0 * v0 * v0 / cap, u1 = k1 * v0 * v0 / cap; let v = v0; if (u1 > Math.max(u0, .9)) v = v0 * Math.sqrt(Math.max(u0, .9) / u1); else if (u0 > .85 && u1 < u0) v = v0 * Math.min(1.035, Math.sqrt(u0 / Math.max(.5, u1)));
    const dec = Math.min(e.freno / e.m * .85, mu * (G + kl * v * v) * .74); v = Math.min(v, Math.sqrt(vs * vs + 2 * dec * ds)); vs = v; _vi[i - i0] = v; const f = clamp(v / Math.max(3, v0), .72, 1.035); if (i < x0) F[j] = Math.min(F[j], f); else F[j] = f; }
  let u = _vi[0]; for (let i = i0; i <= i1; i++) { const j = mod(i, N), v0 = V[j], v1 = V[(j + 1) % N]; u = Math.min(u, _vi[i - i0]); per += ds / Math.max(3, u) - ds / Math.max(3, v0); const ac = Math.max(.3, (v1 * v1 - v0 * v0) / (2 * ds) * Math.min(1.5, v0 / Math.max(3, u))); u = Math.sqrt(u * u + 2 * ac * ds); }
  return per + Math.max(0, V[mod(i1, N)] - u) * .012;
}
// Lo llama la IA en cada paso: mantiene el dibujo por delante y dice cuánto se aplica (nada si hay que apartarse, en boxes, con coche de seguridad…)
function pasoInstinto(ia, dt, coches, libre) {
  if (ia.instNo || !V_INST()) return 0; const I = ia.inst || (iniciaInstinto(ia), ia.inst), c = ia.c, T = c.T, N = T.N; if (I.fin !== null && I.fin !== undefined && I.fin < 1e8) { let d = I.fin - c.idx - N * Math.floor((I.fin - c.idx) / N); if (Math.abs(I.nx - c.idx) > 40 && N - Math.abs(I.nx - c.idx) > 40) I.fin = null; else I.que = d; } I.nx = c.idx; // si lo han recolocado, empieza de nuevo
  const pide = Math.max(230, c.u * 5.2) / T.ds; let n = 0; if (I.fin === null) { tramoInstinto(ia, coches); I.que = mod(I.fin - c.idx, N); n = 1; } while (I.que < pide && I.que < N * .7 && n++ < 3) { const f0 = I.fin; tramoInstinto(ia, coches); I.que += I.fin - f0; } if (I.fin >= 2 * N) I.fin -= N;
  if (I.tDef > 0) I.tDef -= dt; const w0 = I.w; I.w += ((libre ? 1 : 0) - I.w) * Math.min(1, dt * (libre ? 1.1 : 3)); if (I.w < w0) ia.off += I.D[(c.idx + 4) % N] * (w0 - I.w); /* al dejar su dibujo sigue por donde iba, sin volantazo */ return I.w;
}
