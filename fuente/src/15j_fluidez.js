// ───────────────────────── Que vaya fluido de principio a fin ─────────────────────────
// Lo que cuesta de más la primera vez se hace antes de salir: se recorre el circuito entero dibujándolo de verdad, con todas las cámaras y los efectos, y de paso se mide
// cuánto le cuesta a este equipo: si no llega, se quita lo justo, en el orden en que menos se nota, y en carrera solo se retoca la resolución, que no cuesta nada cambiar
const FLU = { salta: 0, k: '', t90: 0, med: 0, hz: 60, L: [], n: 0, seg: 0, marca: '', tope: 0, fin: 0, sal: 1, kn: 1, km: 1, gp: [], tr: [], js: 0 }; CFG.repaso = ['rapida', 'no'].includes(CFG.repaso) ? CFG.repaso : 'completa'; CFG.flex = CFG.flex === 0 ? 0 : 1;
const lienzoPista = () => M3.ali > 1 ? colorRT({}) : M3.cal.blur && !M3.ali || M3.cal.msaa ? { type: THREE.HalfFloatType } : colorRT({}); // el mismo formato que en carrera: con otro, muchos equipos lo preparan todo otra vez al salir
// Dibuja un punto del circuito y espera a que la gráfica termine: devuelve lo que ha tardado
function dibujaPunto(m, cam, atras, seguido) {
  const T = J.T, y = J.yo, i = mod(Math.round(m / T.ds), T.N), t = performance.now(), L = J.coches; let k = 0; J.camM = cam; J.trasera = !!atras; for (const c of L) { const p = c === y ? 0 : (k++, k % 5 === 4 ? -12 - k * 5 : 9 + k * 13); coloca(c, mod(i + Math.round(p / T.ds), T.N), c === y ? 0 : k % 2 ? 2.2 : -2.2); c.u = 40; c.sk = null; } J.t += 1 / 60; UNI.uT.value = J.t % 1000; J.corte = true;
  for (const c of L) { if (c.fuera) continue; sincroniza(c, 1 / 60); visibilidad(c, (c.x - M3.cam.position.x) ** 2 + (c.z - M3.cam.position.z) ** 2); } camara(1 / 60, true); for (const c of L) if (!c.fuera) visibilidad(c, (c.x - M3.cam.position.x) ** 2 + (c.z - M3.cam.position.z) ** 2); J.F.act(1 / 60, M3.cam, J.vel3); J.fund = 0; if (seguido) J.corte = false; pintaCarrera(1 / 60, .3); if (!seguido) esperaDibujo(); return performance.now() - t;
}
const _pxE = new Uint8Array(4); function esperaDibujo() { const g = M3.r.getContext(); M3.r.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, _pxE); }
// El navegador va afinando el código según se usa: se ensaya un rato la física y a los rivales, y se deja todo como estaba
function calientaFisica() {
  if (J.q || J.humanos || J.sigue) return; const F = instante(), L = J.coches, T = J.T, a = J.acum, p = J.prueba, k4 = J.k4, t0 = performance.now(); J.prueba = p || { ens: 1 };
  try { L.forEach((c, k) => { coloca(c, mod(k * 37, T.N), 0); c.u = 30; c.w = c.w.map(() => 30 / (c.e.Rt || .33)); c.marcha = 3; }); for (let i = 0; i < 2400 && performance.now() - t0 < (J.red ? 400 : 1100); i++) { if (i % 4 === 0) for (const c of L) if (c.ia && !c.remoto && !c.yo) { pasoIA(c.ia, H * 4, L, true); cajaAuto(c); if (c.ia.reponer) c.ia.reponer = false; } for (const c of L) if (!c.remoto) pasoCoche(c, H, J.amb); for (let x = 0; x < L.length; x++) for (let y = x + 1; y < L.length; y++) choqueCoches(L[x], L[y]); } }
  catch (e) { apuntaFallo(e, 'al ensayar la física'); } finally { restaura(F); J.acum = a; J.k4 = k4; J.prueba = p; }
}
const cuantil = (L, q) => { const a = L.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * q))] || 0; };
const hzPantalla = () => new Promise(r => { const L = []; let u = 0; setTimeout(() => r(60), 900); /* con la pestaña tapada no llegan fotogramas */ const f = t => { if (u) L.push(t - u); u = t; L.length < 24 && !document.hidden ? requestAnimationFrame(f) : r(L.length ? clamp(Math.round(1000 / Math.max(3, cuantil(L, .3))), 30, 240) : 60); }; requestAnimationFrame(f); });
const conRepaso = () => !globalThis.SIN_REPASO && !J.prueba && CFG.repaso !== 'no'; // la barra de carga le reserva la segunda mitad
async function repasaPista() {
  quitaAlivio(); ritmoNuevo(); FLU.rep = null; FLU.cpu = FLU.fin = FLU.t0 = FLU.med = FLU.t90 = 0; if (!conRepaso()) return; const modo = CFG.repaso; FLU.salta = 0; const T = J.T, t0 = performance.now(), clave = [J.idC, CFG.coche, J.ka, M3.calidad, innerWidth, innerHeight].join('|'), ya = FLU.k === clave, tope = (J.red ? 11 : modo === 'rapida' ? 6 : ya ? 9 : 32) * 1000, queda = () => tope - (performance.now() - t0), b = $('cargaYa'); pulsaYa(); b.hidden = false; b.onclick = () => { FLU.salta = 1; };
  const guarda = J.coches.map(c => [c, copia(c, SINC)]), G = { t: J.t, camM: J.camM, camI: J.camI, trasera: J.trasera, fund: J.fund, fov: J.fov, fase: J.fase, tFase: J.tFase, modoA: J.modoA, foco: J.foco, prueba: J.prueba }, fin = () => FLU.salta || queda() < 0, cuenta = async f => { $('cargaBar').style.width = (47 + f * 52) + '%'; const s = Math.ceil(Math.max(0, FLU.est ? FLU.est - (performance.now() - t0) : 0) / 1000); pon('cargaTxt', `Repasando el circuito para que vaya fluido…${s > 1 ? ` ${s} s` : ''}`); await new Promise(r => setTimeout(r, 0)); if (pulsaYa()) FLU.salta = 1; }; redimensionar(innerWidth, innerHeight); FLU.hz = await hzPantalla();
  try {
    calientaFisica(); J.fase = 'carrera'; J.foco = null;
    let paso = 12, n = Math.ceil(T.L / paso), un = 0; { const L = []; for (let k = 0; k < 5; k++) L.push(dibujaPunto(k * 40, G.camM)); un = cuantil(L.slice(2), .5); } const caben = Math.floor(tope * .44 / Math.max(2, un)); if (n > caben) { n = Math.max(12, caben); paso = T.L / n; } FLU.est = Math.min(tope, un * n * 1.9 + 900);
    for (let k = 0; k < n && !fin(); k++) { dibujaPunto(k * paso, G.camM); if (k % Math.max(1, Math.round(60 / Math.max(4, un))) === 0) await cuenta(k / n * .5); } // una vuelta con tu cámara
    { const otras = [0, 1, 2, 3, 5].filter(q => q !== G.camM), m = Math.min(40, Math.ceil(n / 4)); for (let k = 0; k < m && !fin(); k++) { dibujaPunto(k * T.L / m, k % 6 === 5 ? G.camM : otras[k % otras.length], k % 6 === 5); if (k % 4 === 0) await cuenta(.5 + k / m * .15); } } // las demás, por si cambias, y mirando atrás
    if (!fin()) { const c = J.yo; for (let k = 0; k < 5; k++) { for (let q = 0; q < 6; q++) { J.F.humo(c.x + q - 3, c.y + .4, c.z, 0, 1, 0, .6, 3, 1.4, .8, .8, .8, .3); } J.F.chispas(c.x, c.y + .3, c.z, 0, 2, 12); dibujaPunto(k * 30, G.camM); } }
    const M = [], pz = Math.max(1, Math.round(n / clamp(Math.floor((queda() * (puedeFlex() ? .45 : .9)) / Math.max(2, un)), 16, n))); for (let k = 0; k < n && !fin(); k += pz) { M.push([dibujaPunto(k * paso, G.camM), k * paso]); if (k % Math.max(pz, pz * Math.round(30 / Math.max(4, un))) === 0) await cuenta(.65 + k / n * .15); } // otra más, ya todo a punto: dice cuáles son los tramos que más cuestan
    if (M.length > 8) { FLU.t90 = cuantil(M.map(q => q[0]), .92); FLU.med = cuantil(M.map(q => q[0]), .5); if (puedeFlex() && !FLU.salta) await afina(M.sort((a, b) => b[0] - a[0]).filter((q, k) => k % 2 === 0).slice(0, clamp(Math.round(700 / un), 3, 10)).map(q => q[1]), G.camM, cuenta); } if (!FLU.salta) FLU.k = clave;
  } catch (e) { apuntaFallo(e, 'al repasar el circuito'); } finally {
    for (const [c, s] of guarda) { repone(c, s, SINC); c.sk = null; } if (M3.ali && !FLU.salta) pon('cargaTxt', 'Ajustado a tu equipo para que vaya fluido'); Object.assign(J, G, { corte: true }); J.F.limpia?.(); J.estela?.limpia?.(); b.hidden = true; FLU.est = 0; for (const c of J.coches) sincroniza(c, .016); camara(.016, true); redimensionar(innerWidth, innerHeight); if (!FLU.salta) { pintaCarrera(.016, 0); esperaDibujo(); await new Promise(r => setTimeout(r, J.red ? 300 : 900)); } /* un respiro, como al pausar: el navegador aprovecha para limpiar la memoria y acabar lo que tenga pendiente */
  }
}
// ── Alivio: qué se quita cuando la gráfica no llega, de lo que menos se nota a lo que más ──
// 1: sin desenfoque y sombras lejanas más de tarde en tarde. 2: además, lienzo ligero (sin suavizado de bordes: la mitad de memoria que mover). 3: además, sin hierba, menos humo y coches lejanos sencillos
const ALIVIO = ['', 'sin desenfoque', 'sin suavizado de bordes', 'sin hierba y con menos detalle a lo lejos'];
function ponAlivio(n) { const a = M3.ali || 0; M3.ali = n; if ((a > 0) !== (n > 0) || (a > 1) !== (n > 1)) { M3.ancho = 1; redimensionar(innerWidth, innerHeight); M3.post.rtE?.depthTexture.dispose(); M3.post.rtE?.dispose(); M3.post.rtE = null; } if (M3.csm.maxFar !== farSom()) { M3.csm.maxFar = farSom(); M3.csm.updateFrustums(); } J.corte = true; }
const farSom = () => M3.cal.farS * (M3.ali > 2 ? .6 : 1); // hasta dónde llegan las sombras
function quitaAlivio() { M3.escala = 1; M3.post.pon(1); if (M3.ali) ponAlivio(0); FLU.tope = 0; }
const metaMs = () => 1000 / Math.min(FLU.hz, CFG.lim || 999, FLU.tope || 999, 62);
// Tiempo por imagen de los tramos más pesados, dibujados seguidos: así se mide el ritmo real y no el de ir esperando cada vez. Antes de medir hay que tenerla
// trabajando un rato: en reposo baja de velocidad, y tras un cambio de lienzo prepara cosas nuevas; medida en frío parece el doble de lenta de lo que es
function mideTramos(P, cam) {
  const ronda = () => { const t = performance.now(); for (const m of P) dibujaPunto(m, cam, 0, 1); esperaDibujo(); return performance.now() - t; }; let g = 0; for (let k = 0; k < 4 && g < 320; k++) g += ronda(); let me = 1e9; g = 0; for (let k = 0; k < 4 && g < 380; k++) { const t = ronda(); g += t; me = Math.min(me, t / P.length); } return me;
}
async function afina(P, cam, cuenta) {
  let f = .82; const mira = async () => { const t = mideTramos(P, cam); await cuenta(f = Math.min(.99, f + .02)); return t; }, suelo = CFG.calidad === 'auto' ? .5 : .56, pon = s => { const e = M3.escala; if (s / e > 1 || s / e < .62) { M3.escala = Math.min(1, Math.ceil(s / .75 * 20) / 20); /* con margen para subir en carrera */ M3.post.pon(s / M3.escala); redimensionar(innerWidth, innerHeight); } else M3.post.pon(s / e); }; let meta = metaMs() * .82, t = FLU.t0 = await mira(); FLU.fin = t; if (t <= meta) return;
  if (M3.cal.msaa || M3.cal.blur) { ponAlivio(2); t = await mira(); if (t > FLU.t0 * .93) { const t2 = t; M3.post.pon(.6); t = await mira(); M3.post.pon(1); if (t > t2 * .93) { ponAlivio(0); FLU.fin = FLU.t0; FLU.cpu = 1; return; } t = t2; } /* no es la gráfica la que frena: quitarle trabajo no arregla nada */ } if (t > meta * 1.25) { ponAlivio(3); t = await mira(); }
  if (t > meta && !FLU.salta) { // con dos medidas se sabe qué parte depende de los píxeles y cuál no, y sale una primera resolución; después se corrige midiendo de verdad
    M3.post.pon(.6); const t6 = await mira(), b = Math.max(.1, (t - t6) / .64), a = Math.max(0, t - b); if (t6 > t * .94) { M3.post.pon(1); FLU.fin = t; FLU.cpu = 1; ritmoNuevo(); return; }
    let s = clamp(meta > a ? Math.sqrt((meta - a) / b) : 0, suelo, 1); pon(s); t = await mira(); const busca = async n => { for (let k = 0; k < n && !FLU.salta; k++) { let z = s; if (t > meta * 1.05 && s > suelo) z = Math.max(suelo, s * clamp(Math.sqrt(meta / t), .8, .97)); else if (t < meta * .9 && s < 1) z = Math.min(1, s * clamp(Math.sqrt(meta * .97 / t), 1.02, 1.2)); if (Math.abs(z - s) < .008) break; s = z; pon(s); t = await mira(); } }; await busca(3);
    if (s <= suelo + .01 && t > metaMs() * 1.12 && !CFG.lim && FLU.hz >= 50) { FLU.tope = 30; meta = metaMs() * .7; await busca(3); } // ni así: mejor 30 regulares que 45 a saltos
  }
  FLU.fin = t; if (CFG.repaso === 'completa' && !J.red && !FLU.salta) await repartoMs(P.slice(0, 6), cam, mira); ritmoNuevo();
}
// En qué se va el tiempo en este equipo, para saber dónde recortar: solo se apunta en el informe
async function repartoMs(P, cam, mira) { recogeGpu(); const i = M3.r.info, k = M3.post.k, base = await mideR(P, cam), gp = recogeGpu(), R = [base]; i.reset(); const reset = i.reset; i.reset = () => { }; dibujaPunto(P[0], cam, 0, 1); FLU.lla = [i.render.calls, Math.round(i.render.triangles / 1000)]; i.reset = reset; M3.post.pon(k * .6); R.push(await mideR(P, cam)); M3.post.pon(k); const W = J.W.grupo; FLU.sinSom = 1; R.push(await mideR(P, cam)); FLU.sinSom = 0; const v = W?.visible; if (W) { W.visible = false; R.push(await mideR(P, cam)); W.visible = v; } FLU.rep = R; FLU.gpM = gp.length ? cuantil(gp, .5) : 0; }
async function mideR(P, cam) { const t = mideTramos(P, cam); await new Promise(r => setTimeout(r, 0)); mideFin(); return t; }
const recogeGpu = () => { const g = FLU.gx || []; FLU.gx = []; return g; };
// ── En carrera: la resolución sube o baja un poco según vaya la gráfica. No se rehace nada, así que no hay tirón ──
function ritmoNuevo() { FLU.prob = 0; FLU.ali = M3.ali || 0; FLU.tp = FLU.tope; FLU.nc = J.coches?.length || 0; FLU.L = []; FLU.n = FLU.seg = FLU.js = 0; FLU.tr = []; FLU.gp = []; FLU.gm = []; FLU.sal = FLU.kn = FLU.km = M3.post.k * M3.escala; FLU.v = { n: 0, p: 0, js: 0, t: 0, g: 0, ng: 0 }; FLU.bien = 0; FLU.esp = 5; FLU.mal = 0; FLU.t0C = 0; }
function adaptar(dt, tr, js) {
  J.ema = (J.ema ?? .016) * .95 + dt * .05; if (CFG.fps) { J.tF = (J.tF || 0) + dt; if (J.tF > .4) { J.tF = 0; pon('hFps', `${Math.round(1 / J.ema)} fps · ${Math.round(M3.ancho * M3.post.k)}×${Math.round(M3.alto * M3.post.k)}`); } }
  if (!puedeFlex() || document.hidden || !(tr > 0) || tr > 400) return; if ((FLU.t0C += tr) < 2500) return; if (FLU.tope && !FLU.prob && FLU.t0C > 14000) { FLU.tope = 0; FLU.prob = 1; FLU.v = { n: 0, p: 0, js: 0, t: 0, g: 0, ng: 0 }; } /* por si la medida se quedó corta: se prueba a soltarla y, si no aguanta, vuelve a 30 */ const v = FLU.v, T = metaMs(), P = M3.post; v.n++; v.t += tr; v.js += js; if (tr > T * 1.45) v.p++; if (v.t < 600) return;
  const pe = v.p / v.n, j = v.js / v.n, g = v.ng ? v.g / v.ng : 0, min = Math.min(P.k, Math.max(.42, (CFG.calidad === 'auto' ? .46 : .5) / M3.escala)); FLU.v = { n: 0, p: 0, js: 0, t: 0, g: 0, ng: 0 }; let k = P.k;
  if (FLU.prob && FLU.prob < 5) { if (pe > .22) { FLU.tope = 30; FLU.prob = 9; return; } FLU.prob++; if (FLU.prob === 5) FLU.tp = 0; }
  const cul = pe > .08 && (g ? g > T * .7 : j < T * .85); // solo si es la gráfica la que no llega: si es el procesador, bajar la resolución no arregla nada
  if (cul) { FLU.bien = 0; FLU.mal++; if (FLU.sube) { FLU.esp = Math.min(60, FLU.esp * 2); FLU.sube = 0; } k = Math.max(min, k * (g ? clamp(Math.sqrt(T * .78 / g), .8, .97) : pe > .4 ? .9 : .95)); if (k <= min + .005 && FLU.mal > 5 && (M3.ali || 0) < 3 && M3.ali > 1) { ponAlivio(3); FLU.ali = 3; FLU.mal = 0; } }
  else if (pe < .04) { FLU.mal = 0; FLU.bien += .6; if (P.k < 1 && FLU.bien > FLU.esp && (!g || g < T * .84)) { k = Math.min(1, k + .04); FLU.bien = 0; FLU.sube = 1; } }
  if (Math.abs(k - P.k) > .004) { P.pon(k); FLU.kn = Math.min(FLU.kn, k * M3.escala); FLU.km = Math.max(FLU.km, k * M3.escala); }
}
// Las sombras lejanas se rehacen una vez cada dos o tres fotogramas, repartidas: a esa distancia no se nota y es de lo que más cuesta
function ritmoSombras(V) { const L = M3.csm.lights, a = M3.ali || 0, junto = V || nJug() > 1 || J.corte || J.estado === 'foto' || J.rp; J.nSo = (J.nSo || 0) + 1; L.forEach((l, k) => { const n = k ? a ? 3 : 2 : 1, s = l.shadow; s.autoUpdate = (!!junto || n === 1) && !FLU.sinSom; if (!s.autoUpdate) s.needsUpdate = !FLU.sinSom && (J.nSo + k) % n === 0; }); }
// Tiempo real de la gráfica en cada imagen, si el navegador lo dice
const GPT = { x: null, L: [], on: null, lib: [] };
function mideIni(V) { if (V || GPT.x === 0) return; const g = M3.r.getContext(); if (GPT.g !== g) { GPT.g = g; GPT.x = g.getExtension('EXT_disjoint_timer_query_webgl2') || 0; GPT.L = []; GPT.lib = []; GPT.on = null; if (!GPT.x) return; } if (GPT.on || GPT.L.length > 5) return; const q = GPT.lib.pop() || g.createQuery(); g.beginQuery(GPT.x.TIME_ELAPSED_EXT, q); GPT.on = q; }
function mideFin(V) {
  if (V || !GPT.x) return; const g = GPT.g; if (GPT.on) { g.endQuery(GPT.x.TIME_ELAPSED_EXT); GPT.L.push(GPT.on); GPT.on = null; } if (!GPT.L.length) return; const mal = g.getParameter(GPT.x.GPU_DISJOINT_EXT);
  while (GPT.L.length && g.getQueryParameter(GPT.L[0], g.QUERY_RESULT_AVAILABLE)) { const q = GPT.L.shift(), t = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; GPT.lib.push(q); if (mal || !(t > 0) || t > 900) continue; if (J.estado !== 'carrera') { (FLU.gx ??= []).push(t); continue; } FLU.v.g += t; FLU.v.ng++; const n = FLU.gm.length; if (n < 4000) FLU.gm.push(t); else FLU.gm[Math.floor(Math.random() * 4000)] = t; }
}
const puedeFlex = () => CFG.calidad === 'auto' || CFG.calidad === 'propia' ? CFG.calidad === 'auto' || !!CFG.graf?.din : !!CFG.flex;
let _paYa = 0; function pulsaYa() { let p = 0; for (const g of navigator.getGamepads?.() || []) if (g?.buttons?.[0]?.pressed) p = 1; const r = p && !_paYa; _paYa = p; return r; }
// ── Tirones: se apuntan los de la última carrera, con lo que estaba pasando, para poder arreglarlos ──
// Si el navegador lo cuenta, se sabe qué parte de la página estaba ocupada en cada tirón
const LAF = []; try { new PerformanceObserver(l => { if (J.estado !== 'carrera') return; for (const e of l.getEntries()) { const S = [...(e.scripts || [])].sort((a, b) => b.duration - a.duration)[0]; LAF.push([e.startTime, e.startTime + e.duration, S && S.duration > 12 ? `${S.sourceFunctionName || S.invoker || 'página'} ${Math.round(S.duration)} ms` : `página libre, ${Math.round(e.duration)} ms`]); } if (LAF.length > 400) LAF.splice(0, 200); }).observe({ type: 'long-animation-frame' }); } catch { }
const quienFue = t => { const e = LAF.find(q => q[0] < t[5] && q[1] > t[5] - t[1]); return e ? ` · ${e[2]}` : ''; };
function vigilaTirones(tr, js) {
  if (J.estado !== 'carrera' || J.rampa < 1 || document.hidden || !(tr > 0)) return; if (J.tFase < 1 && J.fase === 'intro') return; FLU.n++; FLU.seg += tr / 1000; FLU.js += js; const m = FLU.mm = (FLU.mm || tr) * .97 + Math.min(tr, 60) * .03, z = Math.floor((J.tCar || 0) / 20), Z = FLU.tr[z] ??= [0, 0, 0]; Z[0]++; Z[1] += tr;
  if (tr > 30 && tr > m * 1.8 && tr < 1500) { Z[2]++; FLU.L.push([+(J.tCar || 0).toFixed(1), Math.round(tr), Math.round(js), FLU.marca || (js > tr * .6 ? 'juego' : 'gráfica o sistema'), Math.round(J.yo.idx * J.T.ds), Math.round(J.ult)]); if (FLU.L.length > 300) { let k = 0; FLU.L.forEach((q, i) => { if (q[1] < FLU.L[k][1]) k = i; }); FLU.L.splice(k, 1); } } FLU.marca = '';
}
const txUltima = () => { const g = FLU; if (!(g.seg > 20)) return ''; const f = Math.round(g.n / g.seg), r = Math.round(g.sal * 100); return g.ali || r < 99 ? `Última carrera: ${f} imágenes por segundo. Se ha ajustado a tu equipo, con la resolución al ${r} %.` : `Última carrera: ${f} imágenes por segundo, sin tener que quitar nada.`; };
const informeFluidez = () => {
  const g = FLU, f = g.seg ? Math.round(g.n / g.seg) : 0, G = g.gm || [], pc = x => Math.round((x || 1) * 100), a = g.ali || 0, D = g.tr.map((z, i) => z ? `${i * 20}-${i * 20 + 20} s: ${Math.round(1000 * z[0] / z[1])} por segundo y ${z[2]} tirones` : '').filter(Boolean);
  return [`Prestissimo V${NOVEDADES[0].v} · fluidez de la última carrera`, `${M3.gpu || ''} · ${innerWidth}×${innerHeight} · pantalla a ${g.hz} Hz · calidad ${M3.calidad} · ${J.idC || ''} · ${J.ka || ''} · ${g.nc || 0} coches`,
    `${f} imágenes por segundo de media en ${Math.round(g.seg)} s · el juego, ${(g.js / Math.max(1, g.n)).toFixed(1)} ms por imagen · la gráfica, ${G.length ? `${cuantil(G, .5).toFixed(1)} ms y ${cuantil(G, .95).toFixed(1)} en lo peor` : 'sin dato'}`,
    `Repaso: ${g.med.toFixed(1)} ms por imagen y ${g.t90.toFixed(1)} en lo más cargado; ${(g.t0 || 0).toFixed(1)} seguidas y ${(g.fin || 0).toFixed(1)} tras el ajuste`, `Ajuste: ${ALIVIO.slice(1, a + 1).join(', ') || 'nada que quitar'} · resolución al ${pc(g.sal)} % al salir y entre el ${pc(g.kn)} y el ${pc(g.km)} % en carrera${g.tp ? ' · fijado a 30 por segundo' : ''}${g.cpu ? ' · frena el procesador' : ''}`,
    g.rep ? `Reparto en lo más cargado: ${g.rep[0].toFixed(1)} ms por imagen (${g.gpM ? g.gpM.toFixed(1) : 'sin dato'} de la gráfica) · con un tercio de los píxeles, ${g.rep[1].toFixed(1)} · sin sombras, ${g.rep[2].toFixed(1)} · sin decorado, ${(g.rep[3] || 0).toFixed(1)} · ${g.lla.join(' llamadas y ')} mil triángulos` : '',
    ...D, g.L.length ? 'Los peores tirones:' : 'Sin tirones.', ...g.L.slice().sort((p, q) => q[1] - p[1]).slice(0, 12).map(q => { const [s, t, b, c, m] = q; return `  a los ${s} s, en el metro ${m}: ${t} ms (${b} del juego) · ${c}${quienFue(q)}`; }), navigator.userAgent].filter(Boolean).join('\n');
};
// ── Guardar la carrera sin que se note: se copia en un fotograma y se escribe a trozos en los siguientes ──
function guardaPoco() {
  const g = GUA.cola; if (!g) return; if (!puedeGuardar()) { GUA.cola = null; return; } try { if (g.i < g.C.length) { for (let k = 0; k < 2 && g.i < g.C.length; k++) g.t.push(JSON.stringify(g.C[g.i++], aTexto)); return; } if (!g.cab) { g.cab = JSON.stringify(g.G, aTexto); return; } GUA.cola = null; FLU.marca = 'guardar la carrera'; localStorage.setItem(nomLS('sigue'), `${g.cab.slice(0, -1)},"C":[${g.t.join(',')}]}`); } catch (e) { GUA.cola = null; if (e?.name !== 'QuotaExceededError') apuntaFallo(e, 'al guardar la carrera'); }
}
