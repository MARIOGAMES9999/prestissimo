// ───────────────────────── Guardián de la pista: nada del decorado puede pisar el asfalto ─────────────────────────
// Un mapa de celdas dice, para cualquier punto, qué tramo o tramos de pista pasan por ahí. Lo usan los constructores para no invadir
// (gradas, arcenes, terreno) y, al final, una revisión de todo lo levantado, que retira lo que aun así toque la pista. Vale para
// cualquier circuito, también los dibujados por quien juega.
const ALTO_PISTA = 4.4; // por encima de esto pueden pasar pórticos y puentes
function mapaPista(T) { // cada celda de 2 m guarda los intervalos de índices de pista que la cruzan
  const S = T.celdaP = 2, M = T.mapaP = new Map(), K = T.claveP = (x, z) => Math.floor(x / S) * 262147 + Math.floor(z / S), h = T.hw + 1.5, n = Math.max(1, Math.ceil(T.ds)), c = [1e9, -1e9, 1e9, -1e9];
  for (let i = 0; i < T.N; i++) for (let k = 0; k < n; k++) for (let d = -h; d <= h; d += 1) { const f = T.ds * k / n, x = T.px[i] + T.nx[i] * d + T.tx[i] * f, z = T.pz[i] + T.nz[i] * d + T.tz[i] * f, q = K(x, z); let L = M.get(q); if (!L) M.set(q, L = []); let e = -1; for (let g = L.length - 2; g >= 0; g -= 2) if (i - L[g + 1] <= 6) { e = g; break; } if (e < 0) L.push(i, i); else L[e + 1] = i; c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], z); c[3] = Math.max(c[3], z); }
  T.cajaP = c;
}
// Recorre los tramos que pasan por (x, z): f(índice, distancia al centro, altura del asfalto). Si devuelve true, para y contesta true
function porPista(T, x, z, mar, f) {
  const L = T.mapaP.get(T.claveP(x, z)); if (!L) return false; const { N, ds, px, pz, py, tx, tz, nx, nz, bk, hw } = T;
  for (let g = 0; g < L.length; g += 2) { let i = -1, u = ds * 1.01, m = 1e9; for (let k = L[g] - 2; k <= L[g + 1] + 2; k++) { const j = mod(k, N), X = x - px[j], Z = z - pz[j], a = X * tx[j] + Z * tz[j]; if (Math.abs(a) > ds) continue; const d = Math.abs(X * nx[j] + Z * nz[j]) + Math.abs(a) * .01; if (d < m) { m = d; i = j; u = a; } } if (i < 0) continue;
    const d = (x - px[i]) * nx[i] + (z - pz[i]) * nz[i]; if (Math.abs(d) > hw + mar) continue; const j = mod(i + (u < 0 ? -1 : 1), N), w = Math.min(1, Math.abs(u) / ds); if (f(i, d, lerp(py[i] + bk[i] * d, py[j] + bk[j] * d, w))) return true; } return false;
}
// ¿Queda libre este rectángulo del suelo? Exige quedar por detrás del muro de cualquier tramo que pase cerca
function rectanguloLibre(T, x, z, ang, largo, z0, z1, mar = .6) {
  const s = Math.sin(ang), c = Math.cos(ang), a = Math.max(2, Math.ceil(largo / 3)), b = Math.max(1, Math.ceil((z1 - z0) / 3)); for (let u = 0; u <= a; u++) for (let v = 0; v <= b; v++) { const X = lerp(-largo / 2, largo / 2, u / a), Z = lerp(z0, z1, v / b), gx = x + X * c + Z * s, gz = z - X * s + Z * c; let mal = false; T.cerca(gx, gz, 45, i => { if (mal) return; const dx = gx - T.px[i], dz = gz - T.pz[i]; if (Math.abs(dx * T.tx[i] + dz * T.tz[i]) > T.ds * .8) return; const d = dx * T.nx[i] + dz * T.nz[i]; if (Math.abs(d) < T.muro[d >= 0 ? 0 : 1][i] + mar) mal = true; }); if (mal) return false; } return true;
}
// Revisión final: grupos enteros fuera; en mallas largas (muros, arcenes, terreno), solo los triángulos que invaden
function guardian(T, raiz, salta = new Set()) {
  const M = T.mapaP, K = T.claveP, S = T.celdaP, [cx0, cx1, cz0, cz1] = T.cajaP, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), im = new THREE.Matrix4(), mw = new THREE.Matrix4(), res = { grupos: 0, triangulos: 0, piezas: 0 };
  const punto = (x, y, z, min) => porPista(T, x, z, -.12, (i, d, h) => y - h > min && y - h < ALTO_PISTA);
  const invade = (a, b, c, min) => {
    const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z); if (x1 < cx0 || x0 > cx1 || z1 < cz0 || z0 > cz1) return false; let hay = false; const u0 = Math.floor(x0 / S), u1 = Math.floor(x1 / S), v0 = Math.floor(z0 / S), v1 = Math.floor(z1 / S); if ((u1 - u0) * (v1 - v0) > 4e4) return false; for (let u = u0; u <= u1 && !hay; u++) for (let v = v0; v <= v1; v++) if (M.has(u * 262147 + v)) { hay = true; break; } if (!hay) return false;
    const n = clamp(Math.ceil(Math.max(x1 - x0, z1 - z0) / (min < 0 ? .55 : .9)), 1, 70); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const p = i / n, q = j / n, r = 1 - p - q; if (punto(a.x * r + b.x * p + c.x * q, a.y * r + b.y * p + c.y * q, a.z * r + b.z * p + c.z * q, min)) return true; } return false;
  };
  const cada = (g, W, min, f) => { const P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3; for (let t = 0; t < n; t++) { const v = k => I ? I.getX(t * 3 + k) : t * 3 + k; A.fromBufferAttribute(P, v(0)).applyMatrix4(W); B.fromBufferAttribute(P, v(1)).applyMatrix4(W); C.fromBufferAttribute(P, v(2)).applyMatrix4(W); if (invade(A, B, C, min) && f(t)) return true; } return false; };
  const cerca = (g, W) => { if (!g.boundingSphere) g.computeBoundingSphere(); A.copy(g.boundingSphere.center).applyMatrix4(W); const r = g.boundingSphere.radius * W.getMaxScaleOnAxis(); return A.x + r > cx0 && A.x - r < cx1 && A.z + r > cz0 && A.z - r < cz1; };
  raiz.updateMatrixWorld(true); for (const h of [...raiz.children]) {
    if (salta.has(h) || h.isLight || h.isSprite) continue;
    if (h.isGroup) { let mal = false; h.traverse(o => { if (mal || !o.isMesh || o.isInstancedMesh || !cerca(o.geometry, o.matrixWorld)) return; mal = cada(o.geometry, o.matrixWorld, .05, () => true); }); if (mal) { raiz.remove(h); res.grupos++; } continue; }
    if (!h.isMesh) continue; const g = h.geometry, at = g.attributes; if (!at.position || at.aVia || !h.frustumCulled && !h.isInstancedMesh) continue;
    if (at.aTr) { const t = at.aTr; for (let i = 0; i < (g.instanceCount ?? t.count); i++) if (t.getW(i) && porPista(T, t.getX(i), t.getZ(i), 0, (k, d, y) => t.getY(i) - y > -2 && t.getY(i) - y < ALTO_PISTA)) { t.setW(i, 0); if (h.userData.briznas !== 1) t.setY(i, -9999); res.piezas++; } continue; }
    if (h.isInstancedMesh) { const n = (g.index ? g.index.count : at.position.count) / 3; for (let i = 0; i < h.count; i++) { h.getMatrixAt(i, im); mw.multiplyMatrices(h.matrixWorld, im); let mal; if (n > 400) { A.setFromMatrixPosition(mw); mal = [.3, 1, 1.7].some(y => punto(A.x, A.y + y, A.z, .05)); } else mal = cada(g, mw, .05, () => true); if (mal) { im.makeScale(0, 0, 0); h.setMatrixAt(i, im); res.piezas++; } } continue; }
    if (!cerca(g, h.matrixWorld)) continue; const suelo = !!at.aMez, fuera = new Set(); if (at.uv && !suelo && h.userData.piano) continue; cada(g, h.matrixWorld, suelo ? -.02 : .05, t => { fuera.add(t); return false; }); if (!fuera.size) continue; res.triangulos += fuera.size; const I = g.index ? g.index.array : null, N = (I ? I.length : at.position.count) / 3, nuevo = []; for (let t = 0; t < N; t++) if (!fuera.has(t)) for (let k = 0; k < 3; k++) nuevo.push(I ? I[t * 3 + k] : t * 3 + k); g.setIndex(nuevo);
  } return res;
}
