// ───────────────────────── Utilidades ─────────────────────────
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise2(x, y) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), a), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), a), b); }
const fbm2 = (x, y, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += noise2(x, y) * a; t += a; x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s / t; };
function blurLoop(a, sigma) { // desenfoque gaussiano en bucle cerrado
  const n = a.length, r = Math.max(1, Math.ceil(sigma * 3)), k = [], o = new Float32Array(n); let t = 0;
  for (let i = -r; i <= r; i++) { const w = Math.exp(-.5 * (i / sigma) ** 2); k.push(w); t += w; }
  for (let i = 0; i < n; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[mod(i + j, n)] * k[j + r]; o[i] = s / t; }
  return o;
}
function minLoop(a, r) { const n = a.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 1e9; for (let j = -r; j <= r; j++) m = Math.min(m, a[mod(i + j, n)]); o[i] = m; } return o; }

// ───────────────────────── Datos de circuitos ─────────────────────────
async function inflar(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
  const st = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}
async function decodificarCircuito(c, todo = false) {
  if (c.X) return c;
  if (c.v) { // edición en archivos: trazado en el catálogo y relieve aparte, solo cuando se va a correr
    const suma = (v, esc) => { const o = new Float32Array(v.length); let a = 0; for (let i = 0; i < v.length; i++) { a += v[i]; o[i] = a / esc; } return o; }, r = { ...c, X: suma(c.v.x, 10), Y: suma(c.v.y, 10), H: suma(c.v.h, 20) };
    if (todo) { const q = (await (await descarga(c.rel)).json())[c.id]; r.grid = suma(q.cerca, 5); r.far = suma(q.lejos, 2); } return r;
  }
  const u = await inflar(c.d), t = u.length / 2, nf = 18 * 144; let p = 0;
  const leer = (n, esc, base = 0) => { const o = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++, p++) { const z = u[p] | u[t + p] << 8; a += (z >>> 1) ^ -(z & 1); o[i] = a / esc + base; } return o; };
  const X = leer(c.n, 10), Y = leer(c.n, 10), H = leer(c.n, 20), grid = leer(c.nx * c.ny, 5), far = leer(nf, 2);
  return { ...c, d: null, X, Y, H, grid, far };
}
// Silueta ligera para los menús, sin descomprimir el relieve completo
async function siluetaCircuito(c) { const d = await decodificarCircuito(c); return { X: d.X, Y: d.Y, H: d.H }; }

// Circuito dibujado por el jugador o aleatorio → mismo formato que los reales
function circuitoDesdePuntos(def) {
  const { pts, km, relieve, bio, nombre, ancho, id, semilla = 7 } = def;
  let P = pts.map(p => [p[0], p[1]]);
  const remuestrear = (P, n) => { const S = [0]; const m = P.length; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; S.push(S[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = S[m], o = []; let j = 0; for (let i = 0; i < n; i++) { const s = i * L / n; while (S[j + 1] < s) j++; const f = (s - S[j]) / (S[j + 1] - S[j] || 1), a = P[j], b = P[(j + 1) % m]; o.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); } return [o, L]; };
  const n = Math.round(km * 1000 / 8);
  for (let it = 0; it < 5; it++) { [P] = remuestrear(P, n); const x = blurLoop(P.map(p => p[0]), 2.2), y = blurLoop(P.map(p => p[1]), 2.2); P = P.map((_, i) => [x[i], y[i]]); }
  let L; [P, L] = remuestrear(P, n); const esc = km * 1000 / L; let mx = 0, my = 0; P.forEach(p => { mx += p[0] / n; my += p[1] / n; });
  let X = Float32Array.from(P, p => (p[0] - mx) * esc), Y = Float32Array.from(P, p => (p[1] - my) * esc);
  // radio mínimo de curva: suaviza donde sea imposible girar
  for (let it = 0; it < 2500; it++) {
    let mal = 0; const w = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = mod(i - 1, n), b = (i + 1) % n, x1 = X[i] - X[a], y1 = Y[i] - Y[a], x2 = X[b] - X[i], y2 = Y[b] - Y[i]; const an = Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)) / (Math.hypot(x1, y1) || 1); if (an > 1 / 15) { mal = 1; for (let k = -3; k <= 3; k++) w[mod(i + k, n)] = .5; } }
    if (!mal) break; const X2 = X.slice(), Y2 = Y.slice(); for (let i = 0; i < n; i++) if (w[i]) { X2[i] += w[i] * ((X[mod(i - 1, n)] + X[(i + 1) % n]) / 2 - X[i]); Y2[i] += w[i] * ((Y[mod(i - 1, n)] + Y[(i + 1) % n]) / 2 - Y[i]); } X = X2; Y = Y2;
  }
  // la salida, en la recta más larga
  let mejor = 0, run = 0, fin = 0; for (let i = 0; i < 2 * n; i++) { const a = mod(i - 1, n), j = i % n, b = (i + 1) % n; const c = Math.abs(Math.atan2((X[j] - X[a]) * (Y[b] - Y[j]) - (Y[j] - Y[a]) * (X[b] - X[j]), (X[j] - X[a]) * (X[b] - X[j]) + (Y[j] - Y[a]) * (Y[b] - Y[j]))) / 8; run = c < 1 / 450 ? run + 1 : 0; if (run > mejor && run < n) { mejor = run; fin = i; } }
  const off = mod(fin - Math.round(mejor * .45), n), rot = a => Float32Array.from(a, (_, i) => a[(i + off) % n]); X = rot(X); Y = rot(Y);
  const M = 700, bx = [Math.min(...X) - M, Math.max(...X) + M], by = [Math.min(...Y) - M, Math.max(...Y) + M], nx = 100, ny = 100;
  const amp = relieve * 95, alt = (x, y) => amp * (fbm2(x / 760 + semilla * 3.7, y / 760 + semilla * 1.3, 3) - .5) * 2;
  let H = blurLoop(Float32Array.from(X, (x, i) => alt(x, Y[i])), 7);
  for (let it = 0; it < 2000; it++) { let mal = false; const h2 = H.slice(); for (let i = 0; i < n; i++) { const g = Math.abs(H[(i + 1) % n] - H[i]) / 8; if (g > .11) { mal = true; for (let k = -2; k <= 3; k++) { const j = mod(i + k, n); h2[j] = H[j] + .5 * ((H[mod(j - 1, n)] + H[(j + 1) % n]) / 2 - H[j]); } } } H = h2; if (!mal) break; }
  // cruces a distinto nivel
  for (let i = 0; i < n; i++) for (let j = i + 30; j < n && i + n - j > 30; j++) if ((X[i] - X[j]) ** 2 + (Y[i] - Y[j]) ** 2 < 30) {
    const g = H[j] - H[i], sg = g >= 0 ? 1 : -1, falta = 7.4 - Math.abs(g); if (falta <= 0) continue;
    for (let k = -50; k <= 50; k++) { const w = Math.exp(-((k * 8 / 120) ** 2)) * falta * .5 * sg; H[mod(j + k, n)] += w; H[mod(i + k, n)] -= w; } j += 12; i += 6;
  }
  const h0 = Math.min(...H); H = H.map(h => h - h0);
  const grid = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) grid[j * nx + i] = alt(lerp(bx[0], bx[1], i / (nx - 1)), lerp(by[1], by[0], j / (ny - 1))) - h0;
  const far = new Float32Array(18 * 144); for (let r = 0; r < 18; r++) for (let a = 0; a < 144; a++) { const R = 1200 * (32000 / 1200) ** (r / 17), t = a / 144 * TAU, x = Math.sin(t) * R, y = Math.cos(t) * R; far[r * 144 + a] = alt(x, y) - h0 + relieve * 900 * smooth(3000, 16000, R) * fbm2(x / 5200 + semilla, y / 5200, 4) ** 1.6; }
  return { id, name: nombre, loc: 'Circuito propio', cc: '', w: ancho || 12.5, bio, water: null, kerb: 'rw', street: bio === 'urbano' || bio === 'tropicalurbano', lat: 40, h0: 0, n, L: km * 1000, nx, ny, bx, by, lab: [], X, Y, H, grid, far, propio: true, ed: { esc, mx, my, off } };
}
function trazadoAleatorio(semilla) { // polígono radial perturbado con rizos, cerrado y sin cruces
  const r = rng(semilla), k = 10 + Math.floor(r() * 8), P = []; const al = .55 + r() * .4;
  for (let i = 0; i < k; i++) { const a = (i + r() * .7) / k * TAU, q = i % 2 && r() < .6 ? .28 + r() * .25 : .55 + r() * .45; P.push([Math.cos(a) * q, Math.sin(a) * q * al]); }
  const o = []; for (let i = 0; i < k; i++) { const p0 = P[mod(i - 1, k)], p1 = P[i], p2 = P[(i + 1) % k], p3 = P[(i + 2) % k]; for (let j = 0; j < 24; j++) { const t = j / 24, f = c => .5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t) * 1; o.push([f(0), f(1)]); } }
  return o;
}

// ───────────────────────── Construcción de la pista ─────────────────────────
// Convenio: Y arriba, avance del coche = +Z, izquierda = +X; giro (rumbo) positivo = a la izquierda.
const SUP = { ASF: 0, PIANO: 1, HIERBA: 2, GRAVA: 3, ESCAPE: 4 };
const PERALTES = { 'nl-1948': [[620, 760, .3], [3900, 4229, .3]], 'us-1909': [[3380, 3900, .14]] };
function construirPista(c) {
  const n0 = c.n, N = Math.round(c.L / 2), ds = c.L / N, T = { c, N, ds, L: c.L, hw: c.w / 2 };
  const f = k => new Float32Array(N); const px = f(), py = f(), pz = f(), tx = f(), tz = f(), nx = f(), nz = f(), rumbo = f();
  const cr = (a, i, t) => { const p0 = a[mod(i - 1, n0)], p1 = a[i % n0], p2 = a[(i + 1) % n0], p3 = a[(i + 2) % n0]; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
  for (let i = 0; i < N; i++) { const s = i / N * n0, j = Math.floor(s), t = s - j; px[i] = cr(c.X, j, t); pz[i] = -cr(c.Y, j, t); py[i] = cr(c.H, j, t); }
  for (let i = 0; i < N; i++) { const a = mod(i - 1, N), b = (i + 1) % N; let x = px[b] - px[a], z = pz[b] - pz[a]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; tx[i] = x; tz[i] = z; nx[i] = z; nz[i] = -x; rumbo[i] = Math.atan2(x, z); }
  let k = f(); for (let i = 0; i < N; i++) { const a = mod(i - 1, N), b = (i + 1) % N; let d = rumbo[b] - rumbo[a]; d -= Math.round(d / TAU) * TAU; k[i] = d / (2 * ds); }
  k = blurLoop(k, 2.2);
  const pend = f(), kv = f(); for (let i = 0; i < N; i++) pend[i] = (py[(i + 2) % N] - py[mod(i - 2, N)]) / (4 * ds);
  const p2 = blurLoop(pend, 5); for (let i = 0; i < N; i++) kv[i] = (p2[(i + 3) % N] - p2[mod(i - 3, N)]) / (6 * ds);
  // peralte: ligera inclinación natural hacia el interior y peraltes reales conocidos
  let bk = f(); for (let i = 0; i < N; i++) bk[i] = -clamp(k[i] * 2.4, -.055, .055);
  for (const [a, b, e] of PERALTES[c.id] || []) for (let i = Math.round(a / ds); i < b / ds; i++) if (Math.abs(k[i % N]) > 1 / 400) bk[i % N] = -Math.sign(k[i % N]) * e;
  bk = blurLoop(bk, 9);
  Object.assign(T, { px, py, pz, tx, tz, nx, nz, rumbo, k, pend, kv, bk });
  // malla de búsqueda espacial
  const cel = 40, mapa = new Map(); for (let i = 0; i < N; i++) { const key = Math.floor(px[i] / cel) * 65536 + Math.floor(pz[i] / cel); let l = mapa.get(key); if (!l) mapa.set(key, l = []); l.push(i); }
  T.cerca = (x, z, r, fn) => { const a = Math.floor((x - r) / cel), b = Math.floor((x + r) / cel), e = Math.floor((z - r) / cel), g = Math.floor((z + r) / cel); for (let i = a; i <= b; i++) for (let j = e; j <= g; j++) { const l = mapa.get(i * 65536 + j); if (l) for (const q of l) fn(q); } };
  // cruces en puente
  T.puentes = []; const lejos = (i, j) => { const d = Math.abs(i - j); return Math.min(d, N - d) * ds > 70; };
  for (let i = 0; i < N; i += 2) T.cerca(px[i], pz[i], 7, j => { if (j > i && lejos(i, j) && (px[i] - px[j]) ** 2 + (pz[i] - pz[j]) ** 2 < 30 && Math.abs(py[i] - py[j]) > 4 && !T.puentes.some(p => Math.abs(p.alto - i) < 40 || Math.abs(p.alto - j) < 40)) T.puentes.push(py[i] > py[j] ? { alto: i, bajo: j } : { alto: j, bajo: i }); });
  const puente = new Uint8Array(N); for (const p of T.puentes) for (let q = -14; q <= 14; q++) puente[mod(p.alto + q, N)] = 1; T.puente = puente;
  // velocidad orientativa para dimensionar escapatorias
  const vr = f(); for (let i = 0; i < N; i++) vr[i] = Math.min(78, Math.sqrt(22 / Math.max(Math.abs(k[i]), 1e-4)));
  for (let r = 0; r < 2; r++) { for (let i = N * 2 - 1; i >= 0; i--) { const a = i % N, b = (a + 1) % N; vr[a] = Math.min(vr[a], Math.sqrt(vr[b] ** 2 + 2 * 26 * ds)); } for (let i = 0; i < N * 2; i++) { const a = i % N, b = (a + 1) % N; vr[b] = Math.min(vr[b], Math.sqrt(vr[a] ** 2 + 2 * 7 * ds)); } }
  T.vr = vr;
  const calleB = c.street; T.pit = planBoxes(T, calleB, lejos);
  // distancia a los muros por cada lado
  const hw = T.hw, calle = c.street; const base = calle ? 1.7 : c.id === 'de-nord' ? 3.6 : c.id === 'fr-lemans' ? 5 : c.id === 'au-bathurst' ? 3 : 9;
  const muro = [f(), f()];
  for (let l = 0; l < 2; l++) { const sg = l ? -1 : 1; let e = f();
    for (let i = 0; i < N; i++) { let ex = 0; for (let q = 0; q < 46; q += 3) { const j = mod(i - q, N), kk = -k[j] * sg; if (kk > 0) ex = Math.max(ex, smooth(1 / 420, 1 / 70, kk) * smooth(12, 55, vr[mod(j - 25, N)]) * (1 - q / 60)); } e[i] = ex; }
    e = blurLoop(e, 8); const g = calle ? 3.5 : base < 6 ? 6 : c.bio === 'ricard' ? 34 : 24;
    for (let i = 0; i < N; i++) { let w = hw + base + e[i] * g; const kk = k[i] * sg; if (kk > 0) w = Math.min(w, Math.max(hw + 1, .78 / kk)); // interior
      for (const p of T.puentes) { let d = Math.abs(i - p.alto); d = Math.min(d, N - d) * ds; w = Math.min(w, hw + 1 + Math.max(0, d - 22) * .12); }
      muro[l][i] = w; }
    for (let i = 0; i < N; i++) { let lim = 1e9; T.cerca(px[i], pz[i], 85, j => { if (!lejos(i, j)) { let dr = rumbo[i] - rumbo[j]; dr -= Math.round(dr / TAU) * TAU; if (Math.abs(dr) < 1.3) return; const dd = Math.min(Math.abs(i - j), N - Math.abs(i - j)); if (dd * ds < 20) return; } if (Math.abs(py[i] - py[j]) > 5.5 && T.puentes.length) return; const dx = px[j] - px[i], dz = pz[j] - pz[i], la = (dx * nx[i] + dz * nz[i]) * sg, lo = Math.abs(dx * tx[i] + dz * tz[i]); if (la > 2 && lo < 9) { const P = T.pit; if (P && P.reserva[j] > 0) { const lat = -dx * nx[j] - dz * nz[j]; if (lat * P.sg > 0) { lim = Math.min(lim, 2 * (la - P.reserva[j] - .4)); return; } } lim = Math.min(lim, la); } });
      muro[l][i] = Math.max(hw + .7, Math.min(muro[l][i], lim / 2 - .9)); }
    muro[l] = blurLoop(minLoop(muro[l], 5), 2.6); for (let i = 0; i < N; i++) muro[l][i] = Math.max(hw + .6, muro[l][i]);
  }
  T.borde = [muro[0].slice(), muro[1].slice()]; // límite exterior de la plataforma (incluye el pit lane y su edificio)
  if (T.pit) aplicaBoxes(T, muro);
  T.muro = muro; // [izquierda, derecha]
  // curvas, pianos y escapatorias
  const curva = []; { let i0 = 0; while (i0 < N && Math.abs(k[i0]) > 1 / 420) i0++; for (let q = 0; q < N; q++) { const i = (i0 + q) % N; if (Math.abs(k[i]) > 1 / 330) { const sg = Math.sign(k[i]); let a = q, m = 0, im = i, ang = 0; while (q < N && Math.abs(k[(i0 + q) % N]) > 1 / 420 && Math.sign(k[(i0 + q) % N]) === sg) { const j = (i0 + q) % N; ang += Math.abs(k[j]) * ds; if (Math.abs(k[j]) > m) { m = Math.abs(k[j]); im = j; } q++; } if (ang > .22 && (q - a) * ds > 10) curva.push({ a: (i0 + a) % N, b: (i0 + q) % N, n: q - a, ap: im, sg, R: 1 / m, ang }); } } }
  curva.sort((a, b) => a.ap - b.ap); curva.forEach((q, i) => q.num = i + 1); T.curvas = curva;
  for (const [s, nom] of c.lab || []) { let m = null, md = 1e9; for (const q of curva) { const d = mod(q.ap * ds - s, c.L); if (d < md && !q.nom) { md = d; m = q; } } if (m && md < 420) m.nom = nom; }
  const piano = [f(), f()]; const marca = (l, a, b, v) => { for (let q = Math.floor(a); q <= b; q++) piano[l][mod(q, N)] = Math.max(piano[l][mod(q, N)], v * Math.min(1, (q - a) / 4, (b - q) / 4)); };
  for (const q of curva) { const dentro = q.sg > 0 ? 0 : 1, fuera = 1 - dentro, m = 1 / ds; marca(dentro, q.a - 4 * m, q.a + q.n + 5 * m, 1); if (q.R < 220) { marca(fuera, q.a + q.n * .62, q.a + q.n + 34 * m, 1); marca(fuera, q.a - 30 * m, q.a + q.n * .12, .8); } }
  if (T.pit) for (let o = -4; o <= T.pit.n + 4; o++) piano[T.pit.l][mod(T.pit.a + o, N)] = 0;
  T.piano = piano; T.anchoPiano = calle ? .8 : 1.35;
  const esc = [new Uint8Array(N), new Uint8Array(N)]; const mod_ = ['desierto', 'ricard'].includes(c.bio) || ['us-2012', 'cn-2004', 'tr-2005'].includes(c.id);
  for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) { const ex = muro[l][i] - hw - base; esc[l][i] = calle ? SUP.ESCAPE : ex > 5 ? (mod_ ? SUP.ESCAPE : SUP.GRAVA) : c.bio === 'ricard' ? SUP.ESCAPE : SUP.HIERBA; }
  if (T.pit) for (let o = -Math.round(T.pit.tA * .3); o <= T.pit.n; o++) esc[T.pit.l][mod(T.pit.a + o, N)] = SUP.ESCAPE;
  T.escapatoria = esc;
  trazadaIdeal(T);
  return T;
}
// ───────────────────────── Pit lane ─────────────────────────
// El pit lane se expresa en las mismas coordenadas (índice, desplazamiento lateral) que la pista: así la física,
// la IA, el cronometraje y las colisiones funcionan dentro de él sin casos especiales. Se busca en cada circuito
// el hueco real más cercano a la salida donde quepan la entrada, los boxes, el edificio y la reincorporación.
const TALLAS_BOX = [ // paso entre boxes, número, fondo de edificio, hueco pista-muro, anchura del carril
  { paso: 9.6, n: 16, edif: 13, hueco: 3.2, ancho: 12 }, { paso: 9.2, n: 14, edif: 10, hueco: 2.4, ancho: 11 }, { paso: 9, n: 12, edif: 8, hueco: 1.8, ancho: 10.4 }, { paso: 8.8, n: 10, edif: 7, hueco: 1.5, ancho: 10 }, { paso: 8.6, n: 8, edif: 6, hueco: 1.3, ancho: 9.6 }, { paso: 8.4, n: 6, edif: 5, hueco: 1.1, ancho: 9.2 }, { paso: 8.2, n: 4, edif: 4, hueco: 1, ancho: 9 }];
function planBoxes(T, calle, lejos) {
  const { N, ds, hw, k, px, pz, tx, tz, nx, nz, rumbo } = T, lib = [new Float32Array(N).fill(200), new Float32Array(N).fill(200)];
  for (let i = 0; i < N; i++) { T.cerca(px[i], pz[i], 85, j => { if (!lejos(i, j)) { let dr = rumbo[i] - rumbo[j]; dr -= Math.round(dr / TAU) * TAU; if (Math.abs(dr) < 1.3) return; const dd = Math.min(Math.abs(i - j), N - Math.abs(i - j)); if (dd * ds < 20) return; } const dx = px[j] - px[i], dz = pz[j] - pz[i], la = dx * nx[i] + dz * nz[i], lo = Math.abs(dx * tx[i] + dz * tz[i]); if (Math.abs(la) > 2 && lo < 9) { const l = la > 0 ? 0 : 1; lib[l][i] = Math.min(lib[l][i], Math.abs(la) - hw - 3); } });
    for (let l = 0; l < 2; l++) { const kk = k[i] * (l ? -1 : 1); if (kk > 0) lib[l][i] = Math.min(lib[l][i], .72 / kk); } }
  for (const p of T.puentes) for (const c of [p.alto, p.bajo]) for (let o = -40; o <= 40; o++) lib[0][mod(c + o, N)] = lib[1][mod(c + o, N)] = 0;
  const L = lib.map(a => minLoop(a, 3)); let mejor = null, mc = 1e9, area = 0; for (let i = 0; i < N; i += 4) { const j = (i + 4) % N; area += pz[i] * px[j] - pz[j] * px[i]; } const dentro = area > 0 ? 0 : 1; const mx = Math.min(N * ds / 2, 2600);
  TALLAS_BOX.forEach((q, qi) => { const wo = hw + q.hueco + .9 + q.ancho, wb = wo + q.edif, nb = Math.round(q.n * q.paso / 2 / ds), tE = Math.round(64 / ds), rE = Math.round(26 / ds), rS = Math.round(30 / ds), tS = Math.round(74 / ds);
    for (let l = 0; l < 2; l++) { const F = L[l], sg = l ? -1 : 1; for (let d = -mx; d <= mx; d += 8) { const c = mod(Math.round(d / ds), N), base = Math.abs(d + 10) + qi * 150 + (l === dentro ? 0 : 60); if (base >= mc) continue; let ok = true, cu = 0; for (let o = -nb; o <= nb; o += 2) { const i = mod(c + o, N); if (F[i] < wb) { ok = false; break; } cu = Math.max(cu, Math.abs(k[i])); } if (!ok || cu > 1 / 95) continue; const co = base + cu * 16000; if (co >= mc) continue;
        for (let o = nb; o <= nb + tE + rE && ok; o += 2) { const i = mod(c - o, N); if (F[i] < wo + 1 || Math.abs(k[i]) > 1 / 55) ok = false; } for (let o = nb; o <= nb + tS + rS && ok; o += 2) { const i = mod(c + o, N); if (F[i] < wo + 1 || Math.abs(k[i]) > 1 / 55) ok = false; } if (!ok) continue; mc = co; mejor = { q, qi, l, c, nb, tE, rE, rS, tS }; } } });
  if (!mejor) return null; const { q, l, c, nb, rE, rS } = mejor, F = L[l], wo = hw + q.hueco + .9 + q.ancho; let { tE, tS } = mejor, xE = rE, xS = rS; // alarga los accesos mientras haya sitio
  const cabe = i => F[mod(i, N)] >= wo + 1 && Math.abs(k[mod(i, N)]) < 1 / 90; while (xE * ds < 95 && cabe(c - nb - xE - tE - 4)) xE += 2; while (xS * ds < 95 && cabe(c + nb + xS + tS + 4)) xS += 2;
  const P = { l, sg: l ? -1 : 1, a: mod(c - nb - xE - tE, N), n: 2 * nb + xE + xS + tE + tS, tA: tE, bA: tE + xE, bB: tE + xE + 2 * nb, tB: tE + xE + 2 * nb + xS, paso: q.paso, nB: q.n, edif: q.edif, hueco: q.hueco, ancho: q.ancho, talla: mejor.qi, dist: Math.round(mod(c + N / 2, N) - N / 2) * ds };
  P.i0 = P.tA + Math.round(24 / ds); P.i1 = P.tB - Math.round(6 / ds); P.wi = hw + q.hueco; P.wo = wo; P.df = P.wi + .9 + 2.4; P.db = wo - 2.7; P.lim = (calle ? 60 : 80) / 3.6; P.reserva = new Float32Array(N); for (let o = -4; o <= P.n + 4; o++) { const w = clamp(Math.min((o - P.bA + 10) / 8, (P.bB + 10 - o) / 8), 0, 1); P.reserva[mod(P.a + o, N)] = wo + 1.5 + w * q.edif; }
  P.box = Array.from({ length: q.n }, (_, i) => P.bA + (q.paso * (i + .5)) / ds); return P;
}
function aplicaBoxes(T, muro) {
  const P = T.pit, { N } = T, m = muro[P.l]; P.int = new Float32Array(N); P.ext = new Float32Array(N); P.of = new Int32Array(N).fill(-1);
  for (let o = -Math.round(P.tA * .3); o <= P.n; o++) { const i = mod(P.a + o, N), t = o < P.tA ? smooth(-P.tA * .32, P.tA * .5, o) : o > P.tB ? smooth(P.n, P.tB + (P.n - P.tB) * .18, o) : 1; if (o >= 0) P.of[i] = o; P.ext[i] = lerp(Math.max(m[i], T.hw + 1.2), P.wo, t); P.int[i] = o >= P.i0 && o <= P.i1 ? P.wi : 0; const w = clamp(Math.min((o - P.bA + 10) / 8, (P.bB + 10 - o) / 8), 0, 1); m[i] = P.int[i] || P.ext[i]; T.borde[P.l][i] = P.ext[i] + (P.edif + 1) * w; }
}
// Trayectoria dentro del pit lane: desplazamiento lateral (con signo) para el desfase o; box<0 = no se detiene
function lineaPit(P, hw, o, box, ds) {
  let d; const oe = P.i0 - 15 / ds; if (o < oe) d = lerp(hw - 1.6, P.df + .15, smooth(-P.tA * .35, oe, o)); else if (o > P.tB) d = lerp(P.df, hw - 1.9, smooth(P.tB, P.n - 4, o)); else { d = P.df; if (box >= 0) { const x = (o - P.box[box]) * ds; d = lerp(P.df, P.db, smooth(-27, -8, x) * (1 - smooth(4.5, 17, x))); } } return d * P.sg;
}
// Trazada ideal: algoritmo K1999 (curvatura mínima por refinamiento multirresolución)
function trazadaIdeal(T) {
  const paso = 2, D = Math.floor(T.N / paso), { px, pz, nx, nz, hw } = T, ds = T.L / D;
  const xl = new Float64Array(D), zl = new Float64Array(D), xr = new Float64Array(D), zr = new Float64Array(D), x = new Float64Array(D), z = new Float64Array(D), c = new Float64Array(D).fill(.5), W = 2 * hw;
  for (let i = 0; i < D; i++) { const j = i * paso; xl[i] = px[j] + nx[j] * hw; zl[i] = pz[j] + nz[j] * hw; xr[i] = px[j] - nx[j] * hw; zr[i] = pz[j] - nz[j] * hw; }
  const pon = i => { x[i] = c[i] * xr[i] + (1 - c[i]) * xl[i]; z[i] = c[i] * zr[i] + (1 - c[i]) * zl[i]; }; for (let i = 0; i < D; i++) pon(i);
  const inv = (p, X, Z, n) => { const a = x[n] - X, b = z[n] - Z, e = x[p] - X, g = z[p] - Z, h = x[n] - x[p], q = z[n] - z[p], de = a * g - e * b, nn = Math.sqrt((a * a + b * b) * (e * e + g * g) * (h * h + q * q)); return nn < 1e-9 ? 0 : 2 * de / nn; };
  const mExt = 1.35, mInt = .95;
  const ajusta = (p, i, n, obj, seg) => {
    const ant = c[i]; const dzz = z[n] - z[p], dxx = x[n] - x[p]; const den = dzz * (xr[i] - xl[i]) - dxx * (zr[i] - zl[i]); if (Math.abs(den) < 1e-9) return;
    c[i] = clamp((-dzz * (xl[i] - x[p]) + dxx * (zl[i] - z[p])) / den, -.2, 1.2); pon(i);
    const dc = 1e-4, dr = inv(p, x[i] + dc * (xr[i] - xl[i]), z[i] + dc * (zr[i] - zl[i]), n);
    if (Math.abs(dr) > 1e-9) { c[i] += dc / dr * obj; const E = Math.min(.5, (mExt + seg) / W), I = Math.min(.5, (mInt + seg) / W);
      // abombar el punto lo lleva hacia el exterior: ese lado usa el margen exterior
      const haciaDer = obj * dr > 0; const lo = haciaDer ? I : E, hi = haciaDer ? 1 - E : 1 - I;
      if (c[i] < lo) c[i] = ant < lo ? Math.max(ant, c[i]) : lo; if (c[i] > hi) c[i] = ant > hi ? Math.min(ant, c[i]) : hi; }
    pon(i);
  };
  const suaviza = st => { const u = Math.floor((D - st) / st) * st; let p = u, pp = p - st, n = st, nn = n + st;
    for (let i = 0; i <= D - st; i += st) { const r0 = inv(pp, x[p], z[p], i), r1 = inv(i, x[n], z[n], nn), a = Math.hypot(x[i] - x[p], z[i] - z[p]), b = Math.hypot(x[i] - x[n], z[i] - z[n]); ajusta(p, i, n, (b * r0 + a * r1) / (a + b), a * b / 800); pp = p; p = i; n = nn; nn = n + st; if (nn > D - st) nn = 0; } };
  const interpola = st => { for (let i = st; i <= D - st; i += st) tramo(i - st, i, st); const u = Math.floor((D - st) / st) * st; tramo(u, D, st); };
  const tramo = (a, b, st) => { let n = (b + st) % D; if (n > D - st) n = 0; let p = Math.floor(((D + a - st) % D) / st) * st; if (p > D - st) p -= st; const B = b % D, r0 = inv(p, x[a], z[a], B), r1 = inv(a, x[B], z[B], n); for (let k = b - 1; k > a; k--) { const t = (k - a) / (b - a); ajusta(a, k, B, t * r1 + (1 - t) * r0, 0); } };
  const n = T.L > 9000 ? .6 : 1; for (let st = 128; (st >>= 1) > 0;) { for (let i = Math.round(100 * n * Math.sqrt(st)); --i >= 0;) suaviza(st); if (st > 1) interpola(st); }
  let off = new Float32Array(T.N); for (let i = 0; i < T.N; i++) { const s = i / paso, a = Math.floor(s) % D, b = (a + 1) % D, t = s - Math.floor(s); off[i] = hw * (1 - 2 * lerp(c[a], c[b], t)); }
  off = blurLoop(off, 3); T.linea = off;
  // curvatura de la trazada
  const N = T.N, lx = new Float32Array(N), lz = new Float32Array(N); for (let i = 0; i < N; i++) { lx[i] = px[i] + nx[i] * off[i]; lz[i] = pz[i] + nz[i] * off[i]; }
  let kl = new Float32Array(N); const q = 3; for (let i = 0; i < N; i++) { const a = mod(i - q, N), b = (i + q) % N, x1 = lx[i] - lx[a], z1 = lz[i] - lz[a], x2 = lx[b] - lx[i], z2 = lz[b] - lz[i]; const d = Math.atan2(x2 * z1 - z2 * x1, x1 * x2 + z1 * z2); kl[i] = d / ((Math.hypot(x1, z1) + Math.hypot(x2, z2)) / 2); }
  T.klinea = blurLoop(kl, 2.5); T.lx = lx; T.lz = lz;
}
// Proyección sobre la pista: índice continuo y desplazamiento lateral (local, siguiendo el índice anterior)
function proyecta(T, x, z, idx, out) {
  const { N, px, pz, tx, tz, nx, nz, ds } = T; let i = mod(Math.round(idx), N), mejor = (x - px[i]) ** 2 + (z - pz[i]) ** 2;
  for (let r = 0; r < 60; r++) { const a = (i + 1) % N, b = mod(i - 1, N), da = (x - px[a]) ** 2 + (z - pz[a]) ** 2, db = (x - px[b]) ** 2 + (z - pz[b]) ** 2; if (da < mejor && da <= db) { i = a; mejor = da; } else if (db < mejor) { i = b; mejor = db; } else break; }
  const dx = x - px[i], dz = z - pz[i]; out.i = i; out.f = clamp((dx * tx[i] + dz * tz[i]) / ds, -1, 1); out.d = dx * nx[i] + dz * nz[i]; return out;
}
function proyectaGlobal(T, x, z) { let m = 1e18, q = 0; for (let i = 0; i < T.N; i += 3) { const d = (x - T.px[i]) ** 2 + (z - T.pz[i]) ** 2; if (d < m) { m = d; q = i; } } return q; }
const alturaPista = (T, i, f, d) => { const j = f >= 0 ? (i + 1) % T.N : mod(i - 1, T.N), g = Math.abs(f), lim = T.hw + 3, dd = clamp(d, -lim, lim); return lerp(T.py[i] + T.bk[i] * dd, T.py[j] + T.bk[j] * dd, g); };
function superficie(T, i, d) {
  const a = Math.abs(d), l = d >= 0 ? 0 : 1; if (a <= T.hw) return SUP.ASF; if (T.pit && T.pit.l === l && T.pit.of[i] >= 0) return SUP.ESCAPE; if (T.piano[l][i] > .15 && a <= T.hw + T.anchoPiano * T.piano[l][i]) return SUP.PIANO;
  const e = T.escapatoria[l][i]; if (e === SUP.GRAVA) return a > T.hw + 4.5 && a < T.muro[l][i] - 1.2 ? SUP.GRAVA : SUP.HIERBA; return e;
}
