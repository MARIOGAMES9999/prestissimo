// ───────────────────────── Agrupación de piezas de los coches ─────────────────────────
// Las piezas iguales de toda la parrilla (ruedas, carbono, cristales…) se dibujan con una sola orden.
// El aspecto no cambia: el color, la rugosidad y el metal de cada pieza lisa viajan dentro de la malla.
const matUnion = lado => M3['mUnion' + lado] ??= mat({ color: 0xffffff, roughness: 1, metalness: 1, vertexColors: true, side: lado }, s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=aRM;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y;'); SIN_BLUR(s);
});
const esLisa = a => a.type === 'MeshStandardMaterial' && a.userData.gancho === SIN_BLUR && !a.map && !a.normalMap && !a.aoMap && !a.emissiveMap && !a.transparent && !a.vertexColors && a.opacity === 1 && a.emissive.getHex() === 0;
const huellas = new WeakMap(); // identifica una malla por su contenido
function huella(g) {
  let h = huellas.get(g); if (h) return h; const p = g.attributes.position.array, i = g.index?.array; let a = 0, b = 0; for (let k = 0; k < p.length; k++) { a += p[k] * (1 + k % 7); b += Math.abs(p[k]) * (k % 13); }
  h = `${p.length},${i ? i.length : 0},${a.toFixed(3)},${b.toFixed(3)},${Object.keys(g.attributes).sort()}`; huellas.set(g, h); return h;
}
// Une varias piezas en una malla; si el giro invierte la pieza, se invierte también el orden de sus caras
function unePiezas(L, lisa) {
  const gs = L.map(({ m, r }) => {
    const g0 = m.geometry, g = new THREE.BufferGeometry(), n = g0.attributes.position.count; for (const k in g0.attributes) if (!lisa || k === 'position' || k === 'normal') g.setAttribute(k, g0.attributes[k].clone());
    g.setIndex(g0.index ? Array.from(g0.index.array) : [...Array(n).keys()]); g.applyMatrix4(r); if (r.determinant() < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } }
    if (lisa) { const a = m.material, c = new Float32Array(n * 3), q = new Float32Array(n * 2); for (let k = 0; k < n; k++) { c[k * 3] = a.color.r; c[k * 3 + 1] = a.color.g; c[k * 3 + 2] = a.color.b; q[k * 2] = a.roughness; q[k * 2 + 1] = a.metalness; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aRM', new THREE.BufferAttribute(q, 2)); }
    return g;
  }); return gs.length > 1 ? THREE.mergeGeometries(gs) : gs[0];
}
const identidad = r => r.elements.every((v, k) => Math.abs(v - (k % 5 ? 0 : 1)) < 1e-6);
// Nodos que otras partes del juego mueven u ocultan: cada pieza se queda pegada al suyo
function nodosVivos(o) { const S = new Set([o.raiz, o.cuerpo]); for (const k in o) { const v = o[k]; if (v?.isObject3D) S.add(v); else if (Array.isArray(v)) for (const x of v) { if (x?.isObject3D) S.add(x); else for (const y in x) if (x[y]?.isObject3D) S.add(x[y]); } } return S; }
function crearLotes(E, coches) {
  const G = new Map(), aros = new Map(), modelos = []; for (const c of coches) for (const o of [c.mod, c.mod.hi]) if (o) modelos.push([c, o]);
  for (const [c, o] of modelos) {
    o.raiz.traverse(m => { if (m.isMesh && !m.renderOrder && !m.material.transparent) m.renderOrder = c.yo ? -5 : -3; }); // lo más cercano, primero
    const base = c.yo ? o.raiz : E, pre = c.yo ? 'y' + c.rid : ''; for (const r of o.ruedas) r.modelo = r.gira.children[0].clone(); if (!M3.cal.det && o.pint && (o.bl || MOD[c.ficha.id]?.info)) o.cuerpo.traverse(m => { if (m.isMesh && m.castShadow && m.material !== o.pint && m.material !== M3.mBl?.K) m.castShadow = false; }); if (!M3.cal.det) for (const r of o.ruedas) r.gira.traverse(m => { if (m.isMesh && !m.userData.aro && (m.geometry.index?.count || 0) > 1800 && ![M3.mc.goma, M3.mc.flanco, M3.mc.banda].includes(m.material)) m.castShadow = false; }); /* los radios de la llanta no se distinguen en la sombra */ o.raiz.updateMatrixWorld(true); const V = nodosVivos(o), P = new Map();
    o.raiz.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || m.userData.aro || m.userData.flanco || Array.isArray(m.material)) return; let w = m; while (!V.has(w)) { if (!w.visible) return; w = w.parent; } if (w === m && m.children.length) return;
      const a = m.material, r = new THREE.Matrix4().copy(w.matrixWorld).invert().multiply(m.matrixWorld), lisa = esLisa(a); if (a.userData.luz && !identidad(r)) return;
      const k = [w.uuid, lisa ? 'u' + a.side : a.uuid, +m.castShadow, +m.receiveShadow, m.renderOrder, lisa ? '' : Object.keys(m.geometry.attributes).sort()].join('|'); let q = P.get(k); if (!q) P.set(k, q = { w, lisa, L: [], f: k.slice(37) }); q.L.push({ m, r });
    });
    for (const q of P.values()) { const s = pre + q.f + '#' + q.L.map(({ m, r }) => huella(m.geometry) + '@' + r.elements.map(v => v.toFixed(4)) + (q.lisa ? `${m.material.color.getHex()},${m.material.roughness},${m.material.metalness}` : '')).join(';'); let g = G.get(s); if (!g) G.set(s, g = { base, D: [] }); g.D.push({ ...q, o }); }
    // aros y flancos van en su propio lote, con el color del compuesto rueda a rueda: así cambia al parar en boxes
    for (const a of [...o.aros || [], ...o.flancos || []]) { const s = pre + a.geometry.uuid + +a.castShadow; let g = aros.get(s); if (!g) aros.set(s, g = { base, D: [], aro: 1 }); g.D.push({ w: a, o, L: [{ m: a, r: new THREE.Matrix4() }] }); }
  }
  const lotes = J.lotes = []; const quita = ({ L, w }) => L.forEach(({ m }) => m === w ? m.layers.disableAll() : m.parent.remove(m));
  for (const g of [...G.values(), ...aros.values()]) {
    const { D, base, aro } = g, d0 = D[0], m0 = d0.L[0].m, a = aro ? m0.userData.flanco ? M3.mFlancos ??= mat({ map: mapaFlanco(), color: 0xffffff, roughness: .8 }, SIN_BLUR) : M3.mAros ??= mat({ color: 0xffffff, roughness: .6 }, SIN_BLUR) : d0.lisa ? matUnion(m0.material.side) : m0.material; if (D.length === 1 && d0.L.length === 1) continue; if (D.length === 1 && d0.w.isMesh) continue;
    const geo = aro ? m0.geometry : unePiezas(d0.L, d0.lisa); if (!geo) continue; const uno = D.length === 1, n = uno ? new THREE.Mesh(geo, a) : new THREE.InstancedMesh(geo, a, D.length); n.castShadow = aro && !m0.userData.flanco ? false : m0.castShadow; n.receiveShadow = m0.receiveShadow; n.renderOrder = m0.renderOrder; D.forEach(quita);
    if (uno) { d0.w.add(n); continue; } n.frustumCulled = false; n.onBeforeShadow = () => { n.count = n.conSombra; }; n.onAfterShadow = () => { n.count = n.todas; }; n.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (aro) n.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(D.length * 3), 3); base.add(n); lotes.push({ n, D, aro, propio: base !== E });
  }
  for (const [, o] of modelos) { const vacios = []; o.raiz.traverse(m => { if (m.isGroup && !m.children.length) vacios.push(m); }); const V = nodosVivos(o); vacios.forEach(m => { if (!V.has(m)) m.parent?.remove(m); }); }
}
const _lt = { m: null }; 
function actLotes() { // coloca cada pieza agrupada en su coche, justo antes de dibujar
  actLigeros(M3.cam); const L = J.lotes; if (!L) return; const M = _lt.m ??= new THREE.Matrix4(), I = _lt.i ??= new THREE.Matrix4(), f = _lt.f ??= new THREE.Vector3(), cam = M3.cam, recorta = !M3.cal.env && !CFG.retro, som = M3.cal.farS + 25, topeS = M3.cal.det || J.coches.length < 12 ? 99 : 7, F = _lt.fr ??= new THREE.Frustum(), B = _lt.b ??= new THREE.Sphere(); cam.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); actCintas(cam, F);
  // primero los coches que pueden dar sombra a la vista; detrás, los que solo se ven a lo lejos (en el mapa de sombras no se dibujan)
  for (const c of J.coches) for (const o of [c.mod, c.mod.hi]) { const z = o?.raiz; if (!z) continue; const p = z.position; z._di = f.copy(p).sub(cam.position).length(); z._ve = z.visible && (!recorta || z._di < som || F.intersectsSphere(B.set(p, 5))); if (z._ve) z.updateMatrixWorld(true); }
  for (const { n, D, aro, propio } of L) {
    const A = n.instanceMatrix.array; let k = 0, s = 0; if (!propio) D.sort((a, b) => a.o.raiz._di - b.o.raiz._di); for (const d of D) {
      const z = d.o.raiz; if (!z._ve && !propio) continue; let w = d.w, ve = true; while (w && w !== z) { if (!w.visible) { ve = false; break; } w = w.parent; } if (!ve) continue;
      if (propio) { M.multiplyMatrices(I.copy(z.matrixWorld).invert(), d.w.matrixWorld).toArray(A, k * 16); } else d.w.matrixWorld.toArray(A, k * 16); if (aro) { const c = d.w.material.color, B = n.instanceColor.array; B[k * 3] = c.r; B[k * 3 + 1] = c.g; B[k * 3 + 2] = c.b; } k++; if (propio || z._di < som && s < topeS) s = k;
    } n.count = n.todas = k; n.conSombra = s; n.visible = k > 0; if (k) { n.instanceMatrix.needsUpdate = true; if (aro) n.instanceColor.needsUpdate = true; }
  }
}

// ───────────────────────── Agrupación del decorado ─────────────────────────
// Muros, vallas, arcenes y gradas vienen en trozos cortos; los que son vecinos y del mismo material se juntan en uno
const esLisaM = a => a.type === 'MeshStandardMaterial' && !a.userData.gancho && !a.map && !a.normalMap && !a.aoMap && !a.emissiveMap && !a.roughnessMap && !a.metalnessMap && !a.alphaMap && !a.transparent && !a.alphaTest && !a.vertexColors && !a.polygonOffset && !a.flatShading && a.opacity === 1 && a.emissive.getHex() === 0;
const matUnionM = lado => mat({ color: 0xffffff, roughness: 1, metalness: 1, vertexColors: true, side: lado }, s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=aRM;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y;');
});
// Todo lo que comparte material se une en una sola «cinta» ordenada a lo largo de la pista. En cada fotograma se dibujan únicamente los
// tramos que se ven, juntando los contiguos, así que cientos de piezas cuestan unas pocas órdenes.
const VENTANAS = 4;
function agrupaMundo(W, fijos) {
  const g0 = W.grupo, T = J.T, G = new Map(), un = {}; g0.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g0.matrixWorld).invert(), c = new THREE.Vector3(), fuera = new Set([W.linea, W.agua, ...fijos]); W.cintas = [];
  const enPista = (x, z) => { let m = 1e18, i = 0; for (let k = 0; k < T.N; k += 12) { const d = (T.px[k] - x) ** 2 + (T.pz[k] - z) ** 2; if (d < m) { m = d; i = k; } } return i; };
  g0.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || fuera.has(m) || !m.frustumCulled || !m.visible || Array.isArray(m.material) || m.children.length || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || m.geometry.isInstancedBufferGeometry) return; for (let q = m; q && q !== g0; q = q.parent) if (!q.visible || fuera.has(q)) return;
    const a = m.material, r = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), id = identidad(r); if (!id && (a.userData.gancho || a.isShaderMaterial)) return; const g = m.geometry, at = g.attributes; if (!at.position || Object.values(at).some(x => x.isInterleavedBufferAttribute || x.isInstancedBufferAttribute) || g.morphAttributes?.position || g.groups.length > 1 || g.drawRange.count !== Infinity) return;
    if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(r); const rad = g.boundingSphere.radius * r.getMaxScaleOnAxis(), lisa = esLisaM(a) && at.normal;
    const k = [lisa ? 'u' + a.side : a.uuid, +m.castShadow, +m.receiveShadow, m.renderOrder, m.customDepthMaterial?.uuid || '', lisa ? '' : Object.keys(at).sort().map(x => x + at[x].itemSize + at[x].array.constructor.name)].join('|'); let q = G.get(k); if (!q) G.set(k, q = { lisa, L: [] }); q.L.push({ m, r, x: c.x, y: c.y, z: c.z, rad, i: enPista(c.x, c.z) });
  });
  const viejas = new Set(); for (const { lisa, L } of G.values()) {
    L.sort((a, b) => a.i - b.i); const m0 = L[0].m, geo = unePiezas(L, lisa); if (!geo) continue; const R = []; let ini = 0; for (const p of L) { const n = p.m.geometry.index ? p.m.geometry.index.count : p.m.geometry.attributes.position.count, u = R[R.length - 1]; if (u && p.rad < 30 && u.rad < 55 && (u.x - p.x) ** 2 + (u.z - p.z) ** 2 < 55 ** 2) { const d = Math.hypot(u.x - p.x, u.y - p.y, u.z - p.z) + p.rad; u.rad = Math.max(u.rad, d); u.n += n; u.gr = Math.max(u.gr, p.rad); } else R.push({ x: p.x, y: p.y, z: p.z, rad: p.rad, gr: p.rad, ini, n }); ini += n; }
    for (const q of R) q.lej = q.gr < 1.2 ? 170 : q.gr < 3 ? 330 : q.gr < 8 ? 800 : 1e9; const mat1 = lisa ? un[m0.material.side] ??= matUnionM(m0.material.side) : m0.material;
    const vent = (sombra) => { const g = new THREE.BufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.setDrawRange(0, 0); const n = new THREE.Mesh(g, mat1); n.frustumCulled = false; n.matrixAutoUpdate = false; n.castShadow = !!sombra; n.receiveShadow = m0.receiveShadow; n.renderOrder = m0.renderOrder; if (m0.customDepthMaterial) n.customDepthMaterial = m0.customDepthMaterial; n.visible = false; g0.add(n); return n; };
    const V = Array.from({ length: Math.min(VENTANAS, R.length) }, () => vent()), S = m0.castShadow ? Array.from({ length: Math.min(2, R.length) }, () => { const n = vent(1); n.hay = 0; n.onBeforeShadow = () => { n.geometry.drawRange.count = n.hay; }; n.onAfterShadow = () => { n.geometry.drawRange.count = 0; }; return n; }) : []; W.cintas.push({ R, V, S });
    L.forEach(({ m }) => { m.parent.remove(m); viejas.add(m.geometry); });
  }
  viejas.forEach(g => g.dispose()); const vacios = []; g0.traverse(m => { if (m.type === 'Group' && !m.children.length && m !== g0) vacios.push(m); }); vacios.forEach(m => m.parent.remove(m));
  // el decorado no se mueve: sus posiciones se calculan una sola vez
  g0.updateMatrixWorld(true); g0.traverse(m => { if (m.isMesh) m.matrixAutoUpdate = false; });
}
// Reparte los tramos visibles en unas pocas ventanas contiguas; si hay más huecos que ventanas, se tapan los más pequeños
function reparte(R, V, ve) {
  const S = _lt.tr ??= []; S.length = 0; for (let k = 0; k < R.length; k++) { if (!ve(R[k])) continue; const q = R[k], u = S[S.length - 1]; if (u && u[1] === q.ini) u[1] = q.ini + q.n; else S.push([q.ini, q.ini + q.n]); }
  while (S.length > V.length) { let m = 1e12, j = 0; for (let k = 1; k < S.length; k++) { const h = S[k][0] - S[k - 1][1]; if (h < m) { m = h; j = k; } } S[j - 1][1] = S[j][1]; S.splice(j, 1); } return S;
}
function actCintas(cam, F, alc = 1e9) { // F: lo que abarca la cámara; sin F, todo lo que haya a menos de «alc» metros
  const W = J.W; if (!W?.cintas) return; const x = cam.position.x, y = cam.position.y, z = cam.position.z, B = _lt.bc ??= new THREE.Sphere(), fs = farSom() + 30, zoom = Math.max(1, 50 / (cam.fov || 50));
  const ve = q => { const d = Math.sqrt((q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2) - q.rad; if (d > alc || d > q.lej * zoom * (M3.ali > 2 ? .6 : 1)) return false; if (!F) return true; B.center.set(q.x, q.y, q.z); B.radius = q.rad; return F.intersectsSphere(B); }, so = q => (q.x - x) ** 2 + (q.z - z) ** 2 < (fs + q.rad) ** 2;
  for (const { R, V, S } of W.cintas) { let t = reparte(R, V, ve); V.forEach((n, k) => { const q = t[k]; n.visible = !!q; if (q) n.geometry.setDrawRange(q[0], q[1] - q[0]); }); if (!S.length) continue; t = reparte(R, S, so); S.forEach((n, k) => { const q = t[k]; n.visible = !!q; n.hay = 0; if (q) { n.geometry.setDrawRange(q[0], 0); n.hay = q[1] - q[0]; } }); }
}

// Durante la pantalla de carga se compila y se sube a la gráfica todo lo que puede llegar a verse, para que no haya parones en carrera
async function calienta(E) {
  const r = M3.r, rt = new THREE.WebGLRenderTarget(16, 9, { ...lienzoPista(), generateMipmaps: false, minFilter: THREE.LinearFilter, samples: M3.cal.msaa, depthTexture: new THREE.DepthTexture(16, 9, THREE.UnsignedIntType) }), V = [], F = [], Q = []; // Q: lo que aún no tiene nada que dibujar (humo, chispas, marcas…) se dibuja una vez con un solo elemento
  E.traverse(o => { if (o.isLight) return; if (!o.visible) { let l = false; o.traverse(q => { if (q.isLight) l = true; }); if (!l) V.push(o); } if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) F.push(o); const g = o.geometry; if (o.isInstancedMesh && !o.count) { o.count = 1; Q.push(() => { o.count = 0; }); } if (g?.isInstancedBufferGeometry && g.instanceCount === 0) { g.instanceCount = 1; Q.push(() => { g.instanceCount = 0; }); } if (g?.drawRange?.count === 0) { const { start } = g.drawRange; g.setDrawRange(0, 3); Q.push(() => g.setDrawRange(start, 0)); } }); V.forEach(o => { o.visible = true; });
  try { r.setRenderTarget(rt); if (r.extensions.has('KHR_parallel_shader_compile')) await r.compileAsync(E, M3.cam); else r.compile(E, M3.cam); F.forEach(o => { o.frustumCulled = false; }); r.setRenderTarget(rt); r.clear(); r.render(E, M3.cam); } catch (e) { console.warn(e); } finally { V.forEach(o => { o.visible = false; }); F.forEach(o => { o.frustumCulled = true; }); Q.forEach(f => f()); r.setRenderTarget(null); rt.depthTexture.dispose(); rt.dispose(); }
}
