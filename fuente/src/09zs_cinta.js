// ───────────────────────── La cinta de una vuelta: lo que hacen tus manos, no lo que marca el reloj ─────────────────────────
// En contrarreloj se apunta, sesenta veces por segundo, el volante, los pedales y las marchas, y cómo iba el coche al cruzar la meta. Con eso cualquiera puede volver a correr la vuelta con la
// física del juego y ver si sale el mismo tiempo: un número inventado, un coche retocado o un atajo no cuadran. Cambiar la física, los coches o los circuitos invalida las cintas viejas:
// entonces hay que subir FISV, y la tabla empieza de cero
const FISV = 1, C_PC = 480, CI_N = ['x', 'z', 'psi', 'u', 'v', 'r', 'ax', 'ay', 'rpm', 'cambio', 'ultimoCambio', 'dir', 'gas', 'freno', 'mano', 'ers', 'drs', 'marcha', 'tcF', 'bateria', 'idx', 'f', 'd', 'caballito', 'stoppie', 'dirM', 'lean', 'lv', 'aco', 'cue', 'fre', 'exc', 'mzA', 'km', 'mojA', 'vib', 'tBl', 'tEx'], CI_A = ['w', 'absF', 'temp', 'sup', 'desl', 'Fz'], CI_S = ['gt', 'gb', 'sy', 'ts', 'tb', 'pista', 'tur', 'sob', 'bloq'];
const cintaVale = () => CFG.modo === 'crono' && nJug() < 2 && !J.red && !J.leccion && !J.momento && !J.caos && !J.ev && !J.q && !usaMia() && !esAjuste() && !J.T.c.propio && DATOS.circuitos.some(c => c.id === J.T.c.id) && !J.amb.cambia && !J.amb.azar && !J.mult && ['s', 'l'].includes(J.clave.split('|')[2]);
const sellaCinta = c => [c.comp, +!!c.abs, +c.tc, c.esp, +!!c.suave, +!!c.sim?.dir, +!!c.sim?.fijo, +!!c.sim?.grave, c.comb];
// Cada cinta lleva la huella de quien conduce: cada medio segundo, el volante queda en paso par o impar (siete milésimas de grado) según su cuenta. Con otra cuenta, el coche acaba en otro sitio:
// copiar la vuelta de otra persona y firmarla no sirve
const pasoVol = (p, n) => { const i = Math.floor(n / 30) & 255; return p ? parseInt(p[i >> 2], 16) >> (i & 3) & 1 : 0; };
function abreCinta(c, primera) {
  J.cinta = null; if (!cintaVale()) return; const s = {}; for (const k of CI_N) if (typeof c[k] === 'number') s[k] = c[k]; for (const k of CI_A) s[k] = c[k].slice(); if (c.sim) { s.S = {}; for (const k of CI_S) { const v = c.sim[k]; s.S[k] = Array.isArray(v) ? v.slice() : v; } }
  J.cinta = { s, k: J.k4 || 0, h: 0, fl: sellaCinta(c), da: c.danos, D: [], G: [], F: [], M: [], B: [], P: [], mal: primera ? 1 : 0, pide: [], q: AMI.yo?.p || '' };
}
const cambiaMano = n => { if (J.cinta && !J.iaYo && !J.iaPit) J.cinta.pide.push(n); else (n > 0 ? subir : bajar)(J.yo); }; // con la cinta en marcha, el cambio entra con el siguiente apunte: como mucho, un sesentavo de segundo
function anotaCinta(c) { // al final de leer los mandos: el coche usa exactamente lo que queda escrito
  const R = J.cinta; if (R.pide.length) { for (const n of R.pide) (n > 0 ? subir : bajar)(c); R.pide.length = 0; } const w = pasoVol(R.q, R.D.length), D = Math.round((c.dir * 8192 - w) / 2), G = Math.round(clamp(c.gas, 0, 1) * 255), F = Math.round(clamp(c.freno, 0, 1) * 255), M = Math.round(clamp(+c.mano || 0, 0, 1) * 255);
  c.dir = (D * 2 + w) / 8192; c.gas = G / 255; c.freno = F / 255; c.mano = M / 255; c.ers = c.ers ? 1 : 0; c.drs = c.drs ? 1 : 0; if (R.mal) return; R.D.push(D); R.G.push(G); R.F.push(F); R.M.push(M); R.B.push(c.ers | c.drs << 1 | Math.max(0, c.marcha) << 2); if (R.D.length > 60 * 900) R.mal = 1;
}
function pasoCinta(c) { const R = J.cinta; if (R.mal) return; R.h++; if (c.enPit || c.limitador || c.caida || J.iaYo || J.iaPit || c.parada || c.danos !== R.da || c.marcha < 1 || c.impulso || c.rebufo > 1e-9 || fueraCinta(c)) { R.mal = 1; return; } if (R.h % C_PC === 0) R.P.push(c.x, c.z, c.psi, c.u, c.v, c.r); }
const fueraCinta = c => Math.abs(c.d) > c.T.hw + 1.9 + e2(c) && c.u > 4;
function cierraCinta(c, val) { const R = J.cinta; if (!R || R.mal || !val || c.vuelta < 1 || JSON.stringify(R.fl) !== JSON.stringify(sellaCinta(c)) || !R.D.length) return null; return { ...R, ci: J.T.c.id, co: CFG.coche, sim: J.sim ? 1 : 0, am: J.ka, t: R.h }; }

// ── Guardada en el mínimo sitio: columnas de diferencias, comprimidas ──
const _zz = (o, v) => { v = v < 0 ? -v * 2 - 1 : v * 2; while (v > 127) { o.push(v & 127 | 128); v = Math.floor(v / 128); } o.push(v); };
async function empacaCinta(R) {
  const cab = txtC.encode(JSON.stringify({ v: FISV, ci: R.ci, co: R.co, sim: R.sim, am: R.am, q: R.q.slice(0, 12), t: R.t, k: R.k, fl: R.fl, s: R.s, n: R.D.length, p: R.P.length })), o = []; for (const L of [R.D, R.G, R.F, R.M, R.B]) { let a = 0, a2 = 0; for (const v of L) { const d = v - a; L === R.D ? _zz(o, d - a2) : _zz(o, d); a = v; a2 = d; } }
  const P = new Uint8Array(new Float32Array(R.P).buffer), b = new Uint8Array(8 + cab.length + o.length + P.length), D = new DataView(b.buffer); D.setUint32(0, cab.length, true); D.setUint32(4, o.length, true); b.set(cab, 8); b.set(o, 8 + cab.length); b.set(P, 8 + cab.length + o.length); return flujoC(b, new CompressionStream('deflate-raw'));
}
async function inflaCinta(z, max) { const L = []; let n = 0; const r = new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel(); return null; } L.push(value); } const o = new Uint8Array(n); let i = 0; for (const c of L) { o.set(c, i); i += c.length; } return o; }
async function abreEmpaque(z) { // lo que llega de fuera: todo se mira antes de usarlo
  try {
    if (!(z?.length > 100 && z.length < 9e4)) return null; const b = await inflaCinta(z, 6e5); if (!b) return null; const D = new DataView(b.buffer, b.byteOffset, b.length), nc = D.getUint32(0, true), no = D.getUint32(4, true); if (nc > 2e4 || 8 + nc + no > b.length) return null; const R = JSON.parse(deTxtC.decode(b.subarray(8, 8 + nc))), n = R.n | 0, np = R.p | 0; if (R.v !== FISV || !(n > 300 && n <= 54000) || !(np >= 0 && np <= 6 * 460) || np % 6 || 8 + nc + no + np * 4 !== b.length) return null;
    let q = 8 + nc; const fin = q + no, lee = () => { let v = 0, m = 1, x; do { if (q >= fin) throw 0; x = b[q++]; v += (x & 127) * m; m *= 128; if (m > 1e12) throw 0; } while (x > 127); return v & 1 ? -(v + 1) / 2 : v / 2; }; const C = [0, 1, 2, 3, 4].map(k => { const L = new Int32Array(n); let a = 0, d = 0; for (let i = 0; i < n; i++) { const v = lee(); d = k ? v : d + v; a += d; L[i] = a; } return L; });
    [R.D, R.G, R.F, R.M, R.B] = C; R.P = new Float32Array(b.slice(fin).buffer); return R;
  } catch { return null; }
}

// ── La comprobación: se vuelve a correr ──
const fichaMun = (co, sim, ci) => { const a = J.justo, e = CFG.fis, c = CFG.circuito, s = J.sim; try { J.justo = 1; CFG.fis = sim ? 'sim' : 'std'; J.sim = sim; CFG.circuito = ci; return fichaAjustada(co); } finally { J.justo = a; CFG.fis = e; CFG.circuito = c; J.sim = s; } };
function montaCinta(R, T) { // el coche de fábrica, colocado donde dice la cinta; null si algo de lo que dice no puede ser
  const N = v => typeof v === 'number' && isFinite(v), s = R.s, S0 = s?.S, am = AMBIENTES[R.am]; if (!s || !am || am.cambia || am.azar || !COCHES.some(c => c.id === R.co) || !Array.isArray(R.fl) || R.fl.length !== 9) return null; const e = prepararEspec(fichaMun(R.co, R.sim, R.ci)), c = nuevoCoche(e, T), [comp, ab, tc, esp, sua, sd, fijo, , comb] = R.fl, m = am.lluvia ? 1 : 0;
  if (!COMP[comp] || ![0, 1].includes(tc) || !(esp >= 0 && esp <= .8) || (R.sim ? sua || !S0 : !sua || S0) || comb !== (R.sim ? .35 : 1)) return null; c.comp = comp; c.yo = 1; c.ia = null; c.guardaM = null; if (R.sim) { const sR = globalThis.J_SIM; ponSim(c); c.sim.fijo = fijo ? 1 : 0; c.sim.grave = 0; c.sim.dir = sd ? 1 : 0; c.sim.rep = ab ? 0 : .035; } else c.suave = 1; c.abs = ab; c.tc = tc; c.esp = esp; c.comb = comb;
  for (const k of CI_N) if (s[k] !== undefined) { if (!N(s[k])) return null; c[k] = s[k]; } for (const k of CI_A) { if (!Array.isArray(s[k]) || s[k].length !== 4 || !s[k].every(N)) return null; c[k] = s[k].slice(); } if (S0) for (const k of CI_S) { const v = S0[k], w = c.sim[k]; if (Array.isArray(w) ? !Array.isArray(v) || v.length !== 4 || !v.every(N) : !N(v)) return null; c.sim[k] = Array.isArray(v) ? v.slice() : v; }
  const V = Math.abs(c.u), en = (v, a, b) => v >= a && v <= b, ta = am.temp; if (!Number.isInteger(c.marcha) || !en(c.marcha, 1, e.marchas.length) || !Number.isInteger(c.idx) || !en(c.idx, 0, T.N * .2) || !en(c.f, -1.01, 1.01) || Math.abs(c.d) > T.hw + 1.9 + e2(c) || !en(c.u, 1, 140) || Math.abs(c.v) > 12 || Math.abs(c.r) > 2.5 || Math.abs(c.ax) > 70 || Math.abs(c.ay) > 80 || Math.abs(c.dir) > e.tope + .01 || !en(c.bateria, 0, 1) || !en(c.tcF, 0, 1) || !en(c.gas, 0, 1) || !en(c.freno, 0, 1) || !en(c.mano, 0, 1) || ![0, 1].includes(c.ers) || ![0, 1].includes(c.drs) || c.drs && !drsCinta(R, T, c) || !en(c.rpm, 0, e.rpm * 1.4) || !en(c.cambio, -.1, 1) || c.w.some(w => Math.abs(w * e.R - c.u) > V * .3 + 6) || c.temp.some(t => !en(t, ta - 10, 260)) || c.absF.some(t => !en(t, 0, 1)) || c.sup.some(t => !Number.isInteger(t) || AG[t] === undefined) || Math.abs(c.lean || 0) > 1.35 || Math.abs(c.dirM || 0) > 1 || Math.abs(c.caballito || 0) > .4 || Math.abs(c.stoppie || 0) > .3 || Math.abs(c.mzA || 0) > 1e6) return null;
  if (S0 && (c.sim.gt.some(g => !en(g, .5, 1.0051)) || c.sim.gb.some(g => !en(g, .3, 1)) || !en(c.sim.pista, .9, 1) || !en(c.sim.tur, 0, 1) || c.sim.ts.some(t => !en(t, ta - 10, 241)) || c.sim.tb.some(t => !en(t, ta - 5, 1251)))) return null;
  const p = proyecta(T, c.x, c.z, c.idx, { i: 0, f: 0, d: 0 }); if (Math.abs(p.i - c.idx) > 1 || Math.abs(p.d - c.d) > .05) return null; const amb = { mojado: m, agarre: am.agarre, gBase: am.gBase || 1, temp: am.temp }; desgasta(c, 0, amb, 0); const g = amb.gBase * (m ? .5 : 1), pv = perfilVelocidad(T, e, { agarre: g, fino: 0 }, 1); return { c, amb, V0: pv.V[c.idx] };
}
// Devuelve el tiempo (en pasos de 1/240) y el fantasma, o null si la vuelta no sale. Va a ratitos para no parar la pantalla
async function correCinta(R, T, de = '', ms = 7) {
  const M = montaCinta(R, T); if (!M) return null; const { c, amb, V0 } = M, N = T.N, u0 = c.u, L = [], h4 = H * 4, F = J.fase, tol = [.008, .008, .0005, .008, .01, .008]; let k = R.k & 3, n = 0, h = 0, p = c.idx, kT = -1, t0 = performance.now();
  for (;;) {
    k = (k + 1) % 4; if (k === 0) { if (n >= R.n) return null; desgasta(c, h4, amb, 0); c.dir = (R.D[n] * 2 + pasoVol(de, n)) / 8192; c.gas = R.G[n] / 255; c.freno = R.F[n] / 255; c.mano = R.M[n] / 255; const b = R.B[n++], q = b >> 2; if (Math.abs(c.dir) > c.e.tope + .01 || c.gas < 0 || c.gas > 1 || c.freno < 0 || c.freno > 1 || c.mano < 0 || c.mano > 1 || q < 1 || q > c.e.marchas.length) return null; c.ers = b & 1; c.drs = b >> 1 & 1; if (c.drs && !drsCinta(R, T, c)) return null; for (let z = 0; z < 8 && c.marcha !== q; z++) (q > c.marcha ? subir : bajar)(c); }
    c.golpe = 0; pasoCoche(c, H, amb); h++; if (c.caida || c.enPit || fueraCinta(c) || c.marcha < 1) return null;
    if (h % C_PC === 0) { const j = (h / C_PC - 1) * 6, Q = [c.x, c.z, c.psi, c.u, c.v, c.r]; if (j + 5 >= R.P.length) return null; let e = 0; for (let i = 0; i < 6; i++) { const d = Math.abs(Q[i] - R.P[j + i]); if (!(d <= tol[i])) return null; e = Math.max(e, d / tol[i]); } correCinta.e = Math.max(correCinta.e || 0, e); if (e > .1) { [c.x, c.z, c.psi, c.u, c.v, c.r] = R.P.subarray(j, j + 6); } } /* cada navegador redondea a su manera: una diferencia de milímetros se corrige; más, no vale */
    const i = c.idx, s = Math.floor(i * T.ds / 20); if (s !== kT) { kT = s; L.push([+c.x.toFixed(2), +c.z.toFixed(2), +c.psi.toFixed(3), +(h * H).toFixed(2)]); } if (p > N * .8 && i < N * .2) break; if (p < N * .2 && i > N * .8) return null; p = i; if (h > 240 * 900) return null; if (h % 240 === 0 && performance.now() - t0 > ms) { await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); }
  }
  return h === R.t && u0 <= Math.max(V0 * 1.05, c.u * 1.04) ? { t: h, f: L } : null;
}
const drsCinta = (R, T, c) => c.e.drs && c.u >= 30 && c.freno <= .11 && (!R.sim || (T._zC ??= zonasDrs(T)).some(z => enZona(T, z, c.idx)));
