// ───────────────────────── Motor gráfico ─────────────────────────
const $ = id => document.getElementById(id);
// humo: cuántas pantallas enteras puede cubrir el humo, capa sobre capa · det: detalle del circuito (0 a 2)
const CALIDAD = {
  minima: { px: .55, msaa: 0, casc: 1, sombra: 768, farS: 55, arboles: .25, hierba: 0, blur: 0, bloom: 1, env: 0, tex: 512, publico: .35, aniso: 1, lod: 30, humo: .5, det: 0 },
  baja: { px: .75, msaa: 0, casc: 1, sombra: 1024, farS: 90, arboles: .35, hierba: 0, blur: 0, bloom: 1, env: 0, tex: 512, publico: .5, aniso: 2, lod: 30, humo: 1, det: 0 },
  media: { px: 1, msaa: 2, casc: 2, sombra: 1536, farS: 150, arboles: .65, hierba: .4, blur: 6, bloom: 1, env: 0, tex: 1024, publico: 1, aniso: 4, lod: 45, humo: 2, det: 1 },
  alta: { px: 1.5, msaa: 4, casc: 3, sombra: 2048, farS: 240, arboles: 1, hierba: 1, blur: 8, bloom: 1, env: 1, tex: 1024, publico: 1, aniso: 8, lod: 70, humo: 4, det: 2 },
  ultra: { px: 2, min: 1.35, msaa: 4, casc: 3, sombra: 3072, farS: 340, arboles: 1.4, hierba: 1.6, blur: 12, bloom: 1, env: 2, tex: 1024, publico: 1, aniso: 16, lod: 110, humo: 8, det: 2 },
  // solo con el juego descargado: cielos y suelos en alta definición
  maxima: { px: 2, min: 1.5, msaa: 4, casc: 3, sombra: 4096, farS: 420, arboles: 1.8, hierba: 2, blur: 12, bloom: 1, env: 2, tex: 2048, hd: 1, publico: 1, aniso: 16, lod: 180, humo: 8, det: 2 },
};
const NIVELES = { minima: 'Mínima', baja: 'Baja', media: 'Media', alta: 'Alta', ultra: 'Ultra', maxima: 'Máxima', propia: 'Personalizada' };
const SOMBRAS = [[1, 0, 1], [1, 1024, 90], [2, 1536, 150], [3, 2048, 240], [3, 3072, 340], [3, 4096, 420]]; // partes, tamaño y alcance de cada nivel
const escalaDe = q => q.rel ? q.rel * (window.devicePixelRatio || 1) : Math.max(q.min || 0, Math.min(window.devicePixelRatio || 1, q.px));
// Los ajustes personalizados parten siempre de los valores de una calidad
function ajustesDe(n) { const q = CALIDAD[n] || CALIDAD.baja; return { res: Math.round(escalaDe(q) / (window.devicePixelRatio || 1) * 20) * 5, msaa: q.msaa, som: { minima: 1, baja: 1, media: 2, alta: 3, ultra: 4, maxima: 5 }[n] || 1, arb: Math.round(q.arboles * 100), hierba: q.hierba, publico: q.publico, env: q.env, humo: q.humo, tex: q.tex, aniso: q.aniso, lod: q.lod, det: q.det, blur: q.blur, bloom: q.bloom, din: 0 }; }
// Versión ligera de una calidad, para gráficas que no llegan: lo que más les cuesta son los triángulos, así que el circuito lleva menos piezas pequeñas y lo que sobra
// se gasta en resolución. Se decide por lo medido en este equipo; la primera vez, por el tipo de gráfica
const LIGERO = { px: 1.5, min: 0, msaa: 0, casc: 1, sombra: 1024, farS: 90, arboles: .35, hierba: 0, blur: 0, env: 0, publico: .5, lod: 30, humo: 1, det: 0 };
function vaLigera(n) { if (n === 'propia' || CFG.calidad !== 'auto' && !CFG.baja) return 0; const f = LS.lee('flu', {})[`${M3.gpu}|${n}`]; return f?.l !== undefined ? f.l : /Intel|UHD|Iris|Mali|Adreno|PowerVR|^ninguna$/i.test(M3.gpu || '') && !/Arc/i.test(M3.gpu) && !(CFG.calidad === 'auto' && ['alta', 'ultra'].includes(n)) ? 1 : 0; }
function calidadDe(n) { const q = calidadBase(n); if (vaLigera(n)) { for (const k in LIGERO) q[k] = Math.min(q[k] ?? LIGERO[k], LIGERO[k]); q.lig = 1; } return q; }
function calidadBase(n) { if (n !== 'propia') { const q = { ...(CALIDAD[n] || CALIDAD.baja) }; if (q.hd && !hdListo()) { q.hd = 0; q.tex = 1024; } return q; } const g = { ...ajustesDe('baja'), ...(CFG.graf || {}) }, [casc, sombra, farS] = SOMBRAS[g.som] || SOMBRAS[1]; return { px: 1, rel: g.res / 100, msaa: g.msaa, casc, sombra, farS, arboles: g.arb / 100, hierba: g.hierba, blur: g.blur, bloom: g.bloom, env: g.env, tex: g.tex > 1024 && !hdListo() ? 1024 : g.tex, hd: g.tex > 1024 && hdListo() ? 1 : 0, publico: g.publico, aniso: g.aniso, lod: g.lod, humo: g.humo, det: g.det }; }
// Ambientes: cielo fotográfico HDR + sol coherente con él
const AMBIENTES = {
  dia: { nombre: 'Día', cielo: 'dia', esc: 1, sol: [4.6, 4.5, 4.05], el: 44, exp: .82, niebla: .000105, agarre: 1, temp: 28, colorNiebla: [.36, .42, .55], sat: 1.06 },
  cambiante: { nombre: 'Clima cambiante', corto: 'Cambiante', cielo: 'dia', esc: 1, sol: [4.6, 4.5, 4.05], el: 44, exp: .82, niebla: .000105, agarre: 1, temp: 26, colorNiebla: [.36, .42, .55], sat: 1.06, cambia: 1 },
  tarde: { nombre: 'Atardecer', cielo: 'tarde', esc: .92, sol: [5.2, 2.75, 1.05], el: 9, exp: .95, niebla: .00019, agarre: .99, temp: 22, colorNiebla: [.52, .4, .33], sat: 1.12 },
  niebla: { nombre: 'Amanecer con bruma', corto: 'Bruma', cielo: 'niebla', esc: .72, sol: [1.9, 1.25, .75], el: 8, exp: .95, niebla: .0011, agarre: .96, gBase: .97, temp: 12, colorNiebla: [.40, .43, .5], sat: .95 },
  llovizna: { nombre: 'Lluvia floja', cielo: 'lluvia', esc: .6, sol: [.72, .75, .82], el: 62, exp: .95, niebla: .00055, agarre: .85, temp: 17, colorNiebla: [.36, .39, .45], sat: .94, lluvia: 1, mojado: .42, r: .38 },
  lluvia: { nombre: 'Lluvia fuerte', cielo: 'lluvia', esc: .5, sol: [.55, .58, .65], el: 62, exp: .95, niebla: .00085, agarre: .72, temp: 15, colorNiebla: [.33, .36, .41], sat: .9, lluvia: 1, mojado: 1, r: 1 },
  noche: { nombre: 'Noche', cielo: 'noche', esc: .045, sol: [.2, .24, .34], el: 38, exp: 1.25, niebla: .00012, agarre: .98, gBase: .985, temp: 17, colorNiebla: [.012, .016, .026], sat: 1.05, noche: 1 },
  aleatorio: { nombre: 'Aleatorio', cielo: 'dia', esc: 1, sol: [4.6, 4.5, 4.05], el: 44, exp: .82, niebla: .000105, agarre: 1, temp: 24, colorNiebla: [.36, .42, .55], sat: 1.06, cambia: 1, azar: 1 }, // la hora y el cielo se sortean al cargar
};
// Lo que se enciende de noche. En las carreras que cambian de hora se construye todo y se sube o se baja con la luz (09zp_hora.js)
const NOC = [], apagable = o => { const S = new Set(); o.traverse(q => { for (const m of [q.material].flat()) if (m?.emissive && m.emissive.getHex() && m.emissiveIntensity && !S.has(m)) { S.add(m); const i = m.emissiveIntensity; NOC.push(n => { m.emissiveIntensity = i * n; }); } }); };
const M3 = {}; // estado global del motor
const _obj = {}; async function descarga(u) { const r = await fetch(conHuella(u)); if (!r.ok) throw new Error('no se ha podido descargar ' + u); return r; }
async function imagen(nombre) { const hd = M3.cal?.hd && DATOS.hd?.[nombre]; if (hd) try { const im = new Image(); im.src = _obj['hd' + nombre] ??= URL.createObjectURL(await (await descarga(hd)).blob()); await im.decode(); return im; } catch { delete _obj['hd' + nombre]; } const im = new Image(); let u = DATOS[nombre]; if (u.startsWith('img/')) u = _obj[nombre] ??= URL.createObjectURL(await (await descarga(u)).blob()); im.src = u; await im.decode(); return im; }
// Edición en archivos sueltos: los datos se descargan al arrancar. En la de un solo archivo ya vienen incrustados
async function cargaDatos() { if (DATOS.circuitos) return; const j = async u => (await descarga(u)).json(); [DATOS.circuitos, DATOS.sky, DATOS.trees] = await Promise.all([j('datos/circuitos.json'), j('datos/cielos.json'), j('datos/arboles.json')]); }
async function cargaCoche() { if (DATOS.car) return; const j = async u => (await descarga(u)).json(), I = await j('datos/coche.json'), o = {}; for (const lod of ['hi', 'lo']) o[lod] = { meta: (await Promise.all(I[lod].map(j))).flat() }; DATOS.car = o; }
async function textura(nombre, { srgb = true, rep = true, aniso = 8 } = {}) { const t = new THREE.Texture(await imagen(nombre)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; return t; }
async function texturaCapas(nombres, tam, srgb) {
  const cv = document.createElement('canvas'); cv.width = cv.height = tam; const g = cv.getContext('2d', { willReadFrequently: true }), n = tam * tam * 4, d = new Uint8Array(n * nombres.length); let i = 0;
  for (const s of nombres) { g.drawImage(await imagen(s), 0, 0, tam, tam); d.set(g.getImageData(0, 0, tam, tam).data, n * i++); }
  const t = new THREE.DataArrayTexture(d, tam, tam, nombres.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = M3.cal.aniso; t.needsUpdate = true; return t;
}
function lienzo(w, h, fn, { srgb = true, rep = true, aniso = 8 } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; }
function texRuido() { // ruido periódico en 4 canales
  const n = 256, d = new Uint8Array(n * n * 4); const oct = (x, y, f, s) => { const X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y), u = X - xi, v = Y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash2(mod(p, f) + s * 91, mod(q, f) + s * 47); return lerp(lerp(h(xi, yi), h(xi + 1, yi), a), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), a), b); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let s = 0, a = .5, t = 0, f = [4, 8, 16, 32][c]; for (let o = 0; o < 4; o++) { s += oct(x / n, y / n, f, c + 1) * a; t += a; a *= .5; f *= 2; } d[(y * n + x) * 4 + c] = clamp((s / t - .5) * 1.7 + .5, 0, 1) * 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// Uniformes compartidos por todos los sombreadores propios
const UNI = { uT: { value: 0 }, uMojado: { value: 0 }, uNoche: { value: 0 }, uRuido: { value: null }, uSolDir: { value: new THREE.Vector3(0, 1, 0) }, uSolCol: { value: new THREE.Color() }, uAmbCol: { value: new THREE.Color() }, uViento: { value: 1 } };
let idMat = 0;
// Material PBR con sombras en cascada y modificaciones propias del sombreador
// Las sombras en cascada apuntan cada material en una lista suya: si no se borra al soltarlo, el material y sus lienzos se quedan en memoria para siempre
function sueltaMat(e) { M3.csm?.shaders?.delete(e.target); M3.mats.delete(e.target); }
function mat(p, gancho, clase = 'Standard') {
  const m = new THREE[`Mesh${clase}Material`](p); m.userData.gancho = gancho; prepararMat(m); M3.mats.add(m); m.addEventListener('dispose', sueltaMat); return m;
}
// Dos materiales con el mismo sombreador comparten programa: menos cambios por fotograma y mucho menos que compilar
const claves = new Map();
function claveDe(m) {
  if (m.userData.clave) return m.userData.clave; const b = THREE.ShaderLib?.[m.isMeshStandardMaterial ? 'physical' : m.isMeshLambertMaterial ? 'lambert' : m.isMeshPhongMaterial ? 'phong' : 'basic'], g = m.userData.gancho; if (!b) return m.userData.clave = 'x' + ++idMat;
  const s = { uniforms: {}, vertexShader: b.vertexShader, fragmentShader: b.fragmentShader }; if (g) g(s); const t = s.vertexShader + '\u0000' + s.fragmentShader; if (!claves.has(t)) claves.set(t, claves.size + 1); return m.userData.clave = claves.get(t);
}
function prepararMat(m) {
  if (M3.csm) M3.csm.setupMaterial(m); const csm = m.onBeforeCompile, g = m.userData.gancho, v = '_' + (M3.vCsm || 0);
  m.onBeforeCompile = (s, r) => { if (csm) csm.call(m, s, r); if (g) { Object.assign(s.uniforms, UNI); g(s); } }; m.customProgramCacheKey = () => 'm' + claveDe(m) + v;
}
function iniciarMotor(canvas, calidad) {
  // lectura de sombras sin derivadas: mismo resultado, y la gráfica puede saltárselas donde no hay sombra
  if (THREE.ShaderChunk) {
    // Filtro de sombras en dos tiempos: ocho lecturas dicen si el punto está entero al sol o entero a la sombra (casi siempre); solo en
    // el borde se hacen las demás. Mismo resultado que el filtro completo con la mitad de trabajo.
    const C = THREE.ShaderChunk.shadowmap_pars_fragment.replace('texture2D( depths, uv )', 'textureLod( depths, uv, 0. )'), i = C.indexOf('uv -= f * texelSize;'), a = C.indexOf('shadow = (', i), b = C.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i), L = (x, y) => `texture2DCompare( shadowMap, uv + vec2( ${x}, ${y} ) * texelSize, shadowCoord.z )`;
    if (i > 0 && a > 0 && b > a) THREE.ShaderChunk.shadowmap_pars_fragment = C.slice(0, a) + `float s0 = ${L('0.', '0.')}, s1 = ${L('1.', '0.')}, s2 = ${L('0.', '1.')}, s3 = ${L('1.', '1.')}, e0 = ${L('-1.', '-1.')}, e1 = ${L('2.', '-1.')}, e2 = ${L('-1.', '2.')}, e3 = ${L('2.', '2.')}; float q = s0 + s1 + s2 + s3 + e0 + e1 + e2 + e3;
      if ( q < .5 ) shadow = 0.; else if ( q > 7.5 ) shadow = 1.; else shadow = ( s0 + s1 + s2 + s3 + mix( ${L('-1.', '0.')}, ${L('2.', '0.')}, f.x ) + mix( ${L('-1.', '1.')}, ${L('2.', '1.')}, f.x ) + mix( ${L('0.', '-1.')}, ${L('0.', '2.')}, f.y ) + mix( ${L('1.', '-1.')}, ${L('1.', '2.')}, f.y ) + mix( mix( e0, e1, f.x ), mix( e2, e3, f.x ), f.y ) ) / 9.;
      ` + C.slice(b);
  }
  let ctx = null; try { ctx = canvas.getContext('webgl2', { alpha: false, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch { } /* opaco: el navegador no tiene que mezclarlo con la página */
  const r = new THREE.WebGLRenderer({ canvas, ...(ctx ? { context: ctx } : null), antialias: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
  M3.r = r; M3.mats = new Set(); M3.gpu = nombreGrafica(r.getContext())[0]; M3.cal = calidadDe(calidad); M3.r11 = pruebaR11(r); M3.calidad = calidad; M3.escala = 1; M3.cam = new THREE.PerspectiveCamera(62, 1, .12, 42000); M3.cielos = {}; M3.caps = r.capabilities; M3.post = crearPost(); M3.pmrem = new THREE.PMREMGenerator(r); const nada = new THREE.Scene(); crearLuces(nada, AMBIENTES.dia, { sol: new THREE.Vector3(.4, .8, .3).normalize(), amb: [1, 1, 1] });
  M3.ancho = 1; M3.alto = 1;
}
function redimensionar(w, h) {
  const q = M3.cal, e = escalaDe(q) * M3.escala; const W = Math.max(2, Math.round(w * e)), H = Math.max(2, Math.round(h * e)); if (W === M3.ancho && H === M3.alto) return; M3.ancho = W; M3.alto = H; M3.r.setPixelRatio(1); M3.r.setSize(W, H, false); const [dc, df] = M3.div || [1, 1]; M3.cam.aspect = w / dc / (h / df); M3.cam.updateProjectionMatrix(); M3.post.tam(Math.floor(W / dc), Math.floor(H / df)); M3.fovS = 0; if (M3.csm) M3.csm.updateFrustums();
}
// ── Cielo ──
const GLSL_CIELO = `uniform sampler2D uCielo,uCielo2; uniform float uM,uS,uEsc,uGiro,uMez; uniform vec4 uC2; uniform vec3 uHor;
vec3 leeC(sampler2D t,float M,float S,float E,float G,vec3 d){ float u=atan(d.x,d.z)/6.2831853+G; float v=asin(clamp(d.y,-1.,1.))/1.5707963; vec3 q=texture2D(t,vec2(u,clamp(v,.002,.998))).rgb; return (exp2(q*log2(1.+M*S))-1.)/S*E; }
vec3 leeCielo(vec3 d){ vec3 a=leeC(uCielo,uM,uS,uEsc,uGiro,d); if(uMez>.002){ vec3 b=leeC(uCielo2,uC2.x,uC2.y,uC2.z,uC2.w,d); a=mix(a,b,uMez); } return a; }`;
async function cargarCielo(a) {
  if (!M3.cielos[a.cielo]) { const t = new THREE.Texture(await imagen('sky_' + a.cielo)); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; M3.cielos[a.cielo] = t; }
  return M3.cielos[a.cielo];
}
async function crearCielo(a, azSol, b = null) { // b: segundo cielo para el clima cambiante
  const metB = b && DATOS.sky[b.cielo], texB = b ? await cargarCielo(b) : null;
  const met = DATOS.sky[a.cielo], tex = await cargarCielo(a); const el = a.el * Math.PI / 180; const sol = new THREE.Vector3(Math.sin(azSol) * Math.cos(el), Math.sin(el), Math.cos(azSol) * Math.cos(el));
  const uni = { uCielo: { value: tex }, uM: { value: met.M }, uS: { value: met.S }, uEsc: { value: a.esc }, uGiro: { value: met.az / 360 - azSol / TAU }, uCielo2: { value: texB || tex }, uMez: { value: 0 }, uC2: { value: b ? new THREE.Vector4(metB.M, metB.S, b.esc, metB.az / 360 - azSol / TAU) : new THREE.Vector4(1, 1, 1, 0) }, uHor: { value: new THREE.Color(...a.colorNiebla) }, uSuelo: { value: new THREE.Color(...(a.suelo || [.16, .17, .14])).multiplyScalar(a.noche ? .06 : 1) }, uDens: { value: a.niebla }, uPmrem: { value: 0 }, uDesvEl: { value: (met.el - a.el) } };
  const g = new THREE.SphereGeometry(1, 48, 32); const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, depthTest: true, vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: GLSL_CIELO + `uniform vec3 uSuelo; uniform float uDens,uPmrem; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=leeCielo(vec3(d.x,max(d.y,0.),d.z)); float n=uPmrem>.5?0.:exp(-max(d.y,0.)/(.018+uDens*70.)); c=mix(c,uHor,clamp(n*(.35+uDens*650.),0.,1.)); if(uPmrem>.5) c=mix(c,uSuelo,smoothstep(.0,-.06,d.y)); else if(d.y<0.) c=uHor; gl_FragColor=vec4(c,1.); }` });
  const cielo = new THREE.Mesh(g, m); cielo.frustumCulled = false; cielo.renderOrder = 60; // al final: solo se pinta el cielo que se ve
  // iluminación ambiental a partir del cielo
  const es = new THREE.Scene(); let rt = null; const regenera = () => { const pa = cielo.parent; uni.uPmrem.value = 1; es.add(cielo); const n = M3.pmrem.fromScene(es, 0, .01, 10); uni.uPmrem.value = 0; es.remove(cielo); if (pa) pa.add(cielo); const v = rt; rt = n; if (v) setTimeout(() => v.dispose(), 60); return n.texture; }; const env = regenera();
  const amb = met.amb.map(v => v * a.esc / Math.PI); const ambB = b ? metB.amb.map(v => v * b.esc / Math.PI) : amb; return { mesh: cielo, env, sol, amb, ambB, uni, regenera, libera: () => { rt?.dispose(); rt = null; m.dispose(); } };
}
function crearLuces(esc, a, cielo) {
  const q = M3.cal; M3.cam.updateProjectionMatrix(); const dir = cielo.sol.clone().negate();
  if (M3.csm) { const k = M3.csm; k.parent = esc; k.lights.forEach(l => esc.add(l, l.target)); k.lightDirection.copy(dir); }
  else M3.csm = new THREE.CSM({ camera: M3.cam, parent: esc, cascades: q.casc, maxFar: q.farS, mode: 'custom', shadowMapSize: q.sombra || 16, lightDirection: dir, lightIntensity: 1, lightNear: 1, lightFar: 1400, lightMargin: 260, shadowBias: -.00012, customSplitsCallback: (n, near, far, t) => { const b = { 1: [1], 2: [.2, 1], 3: [.075, .3, 1] }[n]; t.push(...b); } });
  M3.csm.fade = q.casc > 1; M3.csm.lights.forEach(l => { l.castShadow = !!q.sombra; }); const m = Math.max(...a.sol), i = [0, 0, 0]; M3.csm.lights.forEach((l, k) => { l.color.setRGB(a.sol[0] / m, a.sol[1] / m, a.sol[2] / m); l.intensity = m; l.shadow.normalBias = [.02, .05, .12][k]; l.shadow.radius = 1.6; });
  UNI.uSolDir.value.copy(cielo.sol); UNI.uSolCol.value.setRGB(...a.sol); UNI.uAmbCol.value.setRGB(...cielo.amb); UNI.uMojado.value = a.lluvia ? 1 : 0; UNI.uNoche.value = a.noche ? 1 : 0; M3.csm.updateFrustums();
}
// Formato de color compacto (32 bits por píxel en vez de 64): el mismo aspecto con la mitad de memoria que mover, que es lo que
// más frena a una gráfica integrada. Se comprueba que el equipo lo admite.
function pruebaR11(r) { try { const g = r.getContext(), t = g.createTexture(), f = g.createFramebuffer(); g.getExtension('EXT_color_buffer_float'); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.R11F_G11F_B10F, 4, 4, 0, g.RGB, g.UNSIGNED_INT_10F_11F_11F_REV, null); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, null); g.deleteFramebuffer(f); g.deleteTexture(t); r.resetState(); return ok && !!THREE.UnsignedInt101111Type; } catch { return false; } }
const colorRT = o => M3.r11 ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, ...o } : { type: THREE.HalfFloatType, ...o };
// ── Posprocesado: desenfoque de movimiento, resplandor, tono ACES y gradación ──
function crearPost() {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene(), malla = new THREE.Mesh(tri, null); malla.frustumCulled = false; esc.add(malla);
  const vs = `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, sm = (u, fs, v2) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v2 || vs, fragmentShader: 'varying vec2 v;\n' + fs, depthTest: false, depthWrite: false });
  const P = { mips: [], rt: null, prevVP: new THREE.Matrix4(), primera: true };
  const baja = sm({ t: { value: null }, px: { value: new THREE.Vector2() }, pre: { value: 0 }, kR: { value: new THREE.Vector2(1, 1) }, kM: { value: new THREE.Vector2(1, 1) } }, `uniform sampler2D t; uniform vec2 px,kR,kM; uniform float pre; vec3 s(vec2 o){ vec3 c=texture2D(t,min(v*kR+o*px,kM)).rgb; c=min(c,vec3(60.)); if(pre>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-1.15)/max(l,1e-4); c/=1.+l*.02; } return c; } void main(){ vec3 a=s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); vec3 b=s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)); gl_FragColor=vec4(a*.17+b*.05+s(vec2(0.))*.12,1.); }`);
  const sube = sm({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .85 } }, `uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*k,1.); }`);
  const fin = sm({ t: { value: null }, d: { value: null }, bl: { value: null }, invVP: { value: new THREE.Matrix4() }, prevVP: { value: new THREE.Matrix4() }, mb: { value: 0 }, n: { value: 8 }, expo: { value: 1 }, sat: { value: 1 }, res: { value: new THREE.Vector2() }, tm: { value: 0 }, sol: { value: new THREE.Vector4() }, solc: { value: new THREE.Color() }, gotas: { value: 0 }, vel: { value: 0 }, fundido: { value: 0 }, bk: { value: .055 }, asp: { value: 1 }, frio: { value: 0 }, rayos: { value: 0 }, dof: { value: 0 }, foco: { value: 8 }, camP: { value: new THREE.Vector3() }, filtro: { value: 0 }, espejo: { value: 0 }, kR: { value: new THREE.Vector2(1, 1) }, kM: { value: new THREE.Vector2(1, 1) }, pn: { value: new THREE.Vector2() }, nit: { value: 0 }, aa: { value: 0 } }, `
    varying float vOc; uniform sampler2D t,d,bl; uniform mat4 invVP,prevVP; uniform float mb,expo,sat,tm,gotas,vel,fundido,bk,asp,frio,rayos,dof,foco,filtro,espejo; uniform vec3 camP; uniform int n; uniform vec2 res; uniform vec4 sol; uniform vec3 solc; uniform vec2 kR,kM,pn; uniform float nit,aa;
    float lu(vec3 c){ float l=dot(c,vec3(.2126,.7152,.0722))*expo; return l/(1.+l); } // bordes suavizados después de dibujar: cuesta muy poco y sustituye al suavizado de verdad cuando no hay
    vec4 tt(vec2 u){ return texture2D(t,min(u*kR,kM)); } vec4 td(vec2 u){ return texture2D(d,min(u*kR,kM)); }
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 aces(vec3 c){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=a*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(b*c,0.,1.); }
    vec2 gota(vec2 uv,float t0){ vec2 g=uv*vec2(asp*7.,6.); g.y+=t0*.22; vec2 id=floor(g),f=fract(g)-.5; float a=h(id),b=h(id+7.3); vec2 c=vec2(a-.5,b-.5)*.55; float q=fract(t0*.14+a*9.); float r=.13*b*smoothstep(0.,.05,q)*smoothstep(1.,.35,q); vec2 e=f-c; float m=smoothstep(r,r*.45,length(e)); return e*m; }
    void main(){ vec2 uv=v; if(espejo>.5) uv.x=1.-uv.x; if(gotas>.01){ vec2 g=gota(uv,tm)+gota(uv*1.9+3.1,tm*1.3); uv-=g*.34*gotas; }
      vec4 c0=tt(uv); vec3 c=c0.rgb; if(nit>.001||aa>.5){ vec2 q=pn*.5; vec3 n1=tt(uv-q).rgb,n2=tt(uv+vec2(q.x,-q.y)).rgb,n3=tt(uv+vec2(-q.x,q.y)).rgb,n4=tt(uv+q).rgb; float a1=lu(n1),a2=lu(n2),a3=lu(n3),a4=lu(n4),am=lu(c),lo=min(am,min(min(a1,a2),min(a3,a4))),hi=max(am,max(max(a1,a2),max(a3,a4)));
        if(aa>.5&&hi-lo>max(.035,hi*.13)){ vec2 g=vec2((a3+a4)-(a1+a2),(a1+a3)-(a2+a4)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a1+a2+a3+a4)*.03125,.0078)),-8.,8.)*pn; vec3 A=.5*(tt(uv-g/6.).rgb+tt(uv+g/6.).rgb),B=A*.5+.25*(tt(uv-g*.5).rgb+tt(uv+g*.5).rgb); float b=lu(B); c=b<lo||b>hi?A:B; }
        else if(nit>.001) c=clamp(c+(c-(n1+n2+n3+n4)*.25)*nit*1.7,min(c,min(min(n1,n2),min(n3,n4))),max(c,max(max(n1,n2),max(n3,n4)))); } float z=td(uv).r;
      if(mb>.001){ vec4 w=invVP*vec4(uv*2.-1.,z*2.-1.,1.); w/=w.w; vec4 p=prevVP*w; vec2 pr=p.xy/p.w*.5+.5; vec2 ve=(uv-pr)*mb; float l=length(ve); ve*=min(1.,.045/max(l,1e-5)); float j=h(gl_FragCoord.xy+fract(tm)*61.)-.5; float m0=c0.a; if(l>.0004&&m0>.5){ vec3 s=c; float k=1.; for(int i=0;i<16;i++){ if(i>=n) break; float f=(float(i)+.5+j)/float(n)-.5; vec4 q=tt(uv+ve*f); float ww=step(.5,q.a); s+=min(q.rgb,vec3(24.))*ww; k+=ww; } c=s/k; } }
      if(dof>.001){ vec4 w=invVP*vec4(uv*2.-1.,z*2.-1.,1.); w/=w.w; float di=length(w.xyz-camP), coc=clamp(abs(1.-foco/max(di,.05))*dof,0.,1.)*.018; if(coc>.0006){ vec3 s=c; float k=1.; float j=h(gl_FragCoord.xy)*6.283; for(int i=0;i<34;i++){ float f=(float(i)+.5)/34.; float a=float(i)*2.39996+j; vec2 o=vec2(cos(a)/asp,sin(a))*sqrt(f)*coc; float z2=td(uv+o).r; vec4 w2=invVP*vec4((uv+o)*2.-1.,z2*2.-1.,1.); w2/=w2.w; float d2=length(w2.xyz-camP); float c2=clamp(abs(1.-foco/max(d2,.05))*dof,0.,1.)*.018; float ok=d2>di-.4?1.:smoothstep(0.,1.,c2/max(coc*sqrt(f),1e-5)); s+=min(tt(uv+o).rgb,vec3(20.))*ok; k+=ok; } c=s/k; } }
      c+=texture2D(bl,uv).rgb*bk;
      if(rayos>.5&&sol.w>0.){ vec2 dl=(sol.xy-uv)/26.; vec2 q=uv+dl*h(gl_FragCoord.xy+fract(tm)*31.); float s=0.; for(int i=0;i<26;i++){ if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) s+=step(.99999,td(q).r)*exp(-dot((q-sol.xy)*vec2(asp,1.),(q-sol.xy)*vec2(asp,1.))*16.); q+=dl; } c+=solc*s/26.*.05; }
      if(sol.w>.0){ vec2 e=(uv-sol.xy)*vec2(asp,1.); float r=length(e); float oc=vOc*sol.w; c+=solc*oc*(.055*exp(-r*2.6)+.12*exp(-r*r*90.)+.018*exp(-abs(e.y)*70.)*exp(-abs(e.x)*2.2)); vec2 gh=vec2(.5)-(sol.xy-.5)*.55; float rg=length((uv-gh)*vec2(asp,1.)); c+=solc*vec3(.35,.8,1.)*oc*.004*smoothstep(.09,.075,rg); }
      c*=expo; float vi=1.-dot(v-.5,v-.5)*(.55+.45*vel); c*=vi; c=aces(c*1.35);
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.22); c=mix(c,c*vec3(.92,.98,1.08),frio); if(filtro>.5){ float l2=dot(c,vec3(.2126,.7152,.0722)); if(filtro<1.5) c=vec3(l2)*vec3(1.02,1.,.97); else if(filtro<2.5) c=mix(vec3(l2),c,.72)*vec3(1.1,1.,.82)+vec3(.012,.006,0.); else if(filtro<3.5) c=mix(vec3(l2),c,1.35); else c=mix(c,vec3(l2)*vec3(.72,.95,1.2),.5); }
      c=pow(max(c,0.),vec3(1./2.2)); c+=(h(gl_FragCoord.xy+fract(tm)*97.)-.5)*.018; c*=1.-fundido; gl_FragColor=vec4(c,1.); }`,
    // si el sol está tapado se calcula una vez por imagen, no una vez por píxel
    `varying vec2 v; varying float vOc; uniform sampler2D d; uniform vec4 sol; uniform vec2 kR,kM; void main(){ v=position.xy*.5+.5; vOc=0.; if(sol.w>0.) for(int i=0;i<9;i++){ vec2 q=sol.xy+vec2(float(i%3)-1.,float(i/3)-1.)*.006; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) vOc+=step(.99999,texture2D(d,min(q*kR,kM)).r)/9.; } gl_Position=vec4(position.xy,0.,1.); }`);
  P.fin = fin; const pinta = (m, rt) => { malla.material = m; M3.r.setRenderTarget(rt); M3.r.render(esc, cam); };
  P.tam = (w, h) => { if (P.rt) { P.rt.depthTexture.dispose(); P.rt.dispose(); P.mips.forEach(x => (x.a.dispose(), x.b.dispose())); } const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const al = M3.ali || 0, ms = al > 1 ? 0 : M3.cal.msaa, bl = al > 0 ? 0 : M3.cal.blur, co = { samples: ms, depthTexture: dt, generateMipmaps: false, minFilter: THREE.LinearFilter }; P.rt = new THREE.WebGLRenderTarget(w, h, bl || ms ? { type: THREE.HalfFloatType, ...co } : colorRT(co)); P.mips = []; let a = w, b = h; P.bar = al > 1 || M3.cal.lig ? 1 : 0; if (P.bar) { a >>= 1; b >>= 1; } /* resplandor barato: empieza en un cuarto de la imagen */ for (let i = 0; i < 6 - P.bar && Math.min(a, b) > 12; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); const o = colorRT({ depthBuffer: false }); P.mips.push({ a: new THREE.WebGLRenderTarget(a, b, o), b: new THREE.WebGLRenderTarget(a, b, o), w: a, h: b }); } fin.uniforms.res.value.set(w, h); fin.uniforms.asp.value = w / h; P.primera = true; P.pon(P.k); };
  // Resolución variable: se dibuja en una parte del lienzo y se amplía al final. Cambiarla no cuesta nada, así que se puede ajustar en plena carrera
  const kR = new THREE.Vector2(1, 1), kM = new THREE.Vector2(1, 1), uno = new THREE.Vector2(1, 1); P.k = 1; P.pon = k => { P.k = clamp(k, .3, 1); const t = P.rt; if (!t) return; const a = Math.max(2, Math.round(t.width * P.k)), b = Math.max(2, Math.round(t.height * P.k)); t.viewport.set(0, 0, a, b); t.scissor.set(0, 0, a, b); t.scissorTest = P.k < 1; kR.set(a / t.width, b / t.height); kM.set((a - .5) / t.width, (b - .5) / t.height); };
  const VP = new THREE.Matrix4(), vs3 = new THREE.Vector3();
  P.render = (escena, camara, o) => {
    const r = M3.r; if (!o.som) for (const l of M3.csm.lights) l.shadow.autoUpdate = true; r.setRenderTarget(P.rt); r.clear(); r.render(escena, camara); let src = P.rt.texture, W = P.rt.width, H = P.rt.height;
    const luz = M3.cal.bloom; if (luz) for (let i = 0; i < P.mips.length; i++) { baja.uniforms.t.value = src; baja.uniforms.px.value.set((!i && P.bar ? 2 : 1) / W, (!i && P.bar ? 2 : 1) / H); baja.uniforms.pre.value = i ? 0 : 1; baja.uniforms.kR.value.copy(i ? uno : kR); baja.uniforms.kM.value.copy(i ? uno : kM); pinta(baja, P.mips[i].a); src = P.mips[i].a.texture; W = P.mips[i].w; H = P.mips[i].h; }
    if (luz) for (let i = P.mips.length - 2; i >= 0; i--) { sube.uniforms.t.value = src; sube.uniforms.b.value = P.mips[i].a.texture; sube.uniforms.px.value.set(1 / P.mips[i + 1].w, 1 / P.mips[i + 1].h); pinta(sube, P.mips[i].b); src = P.mips[i].b.texture; }
    const u = fin.uniforms; VP.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse); u.invVP.value.copy(VP).invert(); { const pv = o.prev; if (pv) { u.prevVP.value.copy(!pv.ok || o.corte ? VP : pv.m); pv.m.copy(VP); pv.ok = true; } else { u.prevVP.value.copy(P.primera || o.corte ? VP : P.prevVP); P.prevVP.copy(VP); } P.primera = false; }
    u.t.value = P.rt.texture; u.d.value = P.rt.depthTexture; u.bl.value = luz ? src : P.mips[0].b.texture; u.bk.value = luz ? .055 : 0; const esT = P.k * (M3.escala || 1); u.kR.value.copy(kR); u.kM.value.copy(kM); u.pn.value.set(1 / (P.rt.width * kR.x), 1 / (P.rt.height * kR.y)); u.nit.value = esT < .97 ? Math.min(.9, .35 + (1 - esT) * 1.4) : 0; u.aa.value = P.rt.samples || M3.calidad === 'minima' && !M3.ali ? 0 : 1; u.mb.value = M3.cal.blur && !M3.ali ? (o.mb || 0) : 0; u.n.value = M3.cal.blur || 1; u.expo.value = o.exp; u.sat.value = o.sat || 1; u.tm.value = o.t; u.gotas.value = o.gotas || 0; u.vel.value = o.vel || 0; u.fundido.value = o.fundido || 0; u.frio.value = o.frio || 0; u.rayos.value = o.rayos || 0; u.dof.value = o.dof || 0; u.foco.value = o.foco || 8; u.camP.value.copy(camara.position); u.filtro.value = o.filtro || 0; u.espejo.value = 0;
    if (o.sol) { vs3.copy(o.sol).multiplyScalar(1e4).add(camara.position).project(camara); const vis = vs3.z < 1 && Math.abs(vs3.x) < 1.3 && Math.abs(vs3.y) < 1.3; u.sol.value.set(vs3.x * .5 + .5, vs3.y * .5 + .5, 0, vis ? 1 : 0); u.solc.value.copy(o.solCol); } else u.sol.value.w = 0;
    if (o.rect) { r.setRenderTarget(null); r.setViewport(...o.rect); r.setScissor(...o.rect); r.setScissorTest(true); malla.material = fin; r.render(esc, cam); r.setScissorTest(false); r.setViewport(0, 0, M3.ancho, M3.alto); } else pinta(fin, null);
  };
  // Retrovisor: segunda cámara, más barata, dibujada en una franja superior e invertida
  P.espejo = (escena, cam2, o, x, y, w, h, fijo) => { const W = Math.max(64, Math.round(w)), Hh = Math.max(24, Math.round(h)), r = M3.r; if (!P.rtE || P.rtE.width !== W || P.rtE.height !== Hh) { P.rtE?.depthTexture.dispose(); P.rtE?.dispose(); P.rtE = new THREE.WebGLRenderTarget(W, Hh, { ...(M3.ali > 1 || !M3.cal.msaa ? colorRT({}) : { type: THREE.HalfFloatType }), samples: M3.cal.msaa && !(M3.ali > 1) ? 2 : 0, depthTexture: new THREE.DepthTexture(W, Hh, THREE.UnsignedIntType) }); fijo = 0; } const au = r.shadowMap.autoUpdate; if (!fijo) { r.shadowMap.autoUpdate = false; r.setRenderTarget(P.rtE); r.clear(); r.render(escena, cam2); r.shadowMap.autoUpdate = au; } const u = fin.uniforms, g = [u.t.value, u.d.value, u.mb.value, u.sol.value.w, u.gotas.value, u.dof.value, u.bk.value]; u.t.value = P.rtE.texture; u.d.value = P.rtE.depthTexture; u.mb.value = 0; u.sol.value.w = 0; u.gotas.value = 0; u.dof.value = 0; u.bk.value = 0; u.kR.value.copy(uno); u.kM.value.copy(uno); u.nit.value = 0; u.aa.value = 0; u.espejo.value = 1; r.setRenderTarget(null); r.setViewport(x, y, W, Hh); r.setScissor(x, y, W, Hh); r.setScissorTest(true); malla.material = fin; r.render(esc, cam); r.setScissorTest(false); r.setViewport(0, 0, M3.ancho, M3.alto); [u.t.value, u.d.value, u.mb.value, u.sol.value.w, u.gotas.value, u.dof.value, u.bk.value] = g; u.espejo.value = 0; };
  return P;
}
// Constructor de mallas a mano
class Malla {
  constructor(attrs = {}) { this.p = []; this.i = []; this.a = {}; this.t = attrs; for (const k in attrs) this.a[k] = []; this.n = 0; }
  v(x, y, z, at) { this.p.push(x, y, z); for (const k in this.t) { const q = at[k]; if (this.t[k] === 1) this.a[k].push(q); else for (let j = 0; j < this.t[k]; j++) this.a[k].push(q[j]); } return this.n++; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo(normales = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); for (const k in this.t) g.setAttribute(k, new THREE.Float32BufferAttribute(this.a[k], this.t[k])); g.setIndex(this.i); if (normales) g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
