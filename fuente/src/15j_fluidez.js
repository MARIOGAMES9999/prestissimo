// ───────────────────────── Que vaya fluido de principio a fin ─────────────────────────
// Lo que cuesta de más la primera vez se hace antes de salir: se recorre el circuito entero dibujándolo de verdad, con todas las cámaras y los efectos, y de paso se mide
// cuánto le cuesta a este equipo, para decidir la resolución una sola vez y no andar cambiándola en marcha
const FLU = { salta: 0, k: '', t90: 0, med: 0, hz: 60, esc: 1, L: [], n: 0, seg: 0, marca: '' }; CFG.repaso = ['rapida', 'no'].includes(CFG.repaso) ? CFG.repaso : 'completa'; CFG.flex = CFG.flex === 0 ? 0 : 1;
const lienzoPista = () => M3.cal.blur || M3.cal.msaa ? { type: THREE.HalfFloatType } : colorRT({}); // el mismo formato que en carrera: con otro, muchos equipos lo preparan todo otra vez al salir
// Dibuja un punto del circuito y espera a que la gráfica termine: devuelve lo que ha tardado
function dibujaPunto(m, cam, atras) {
  const T = J.T, y = J.yo, i = mod(Math.round(m / T.ds), T.N), t = performance.now(), L = J.coches; let k = 0; J.camM = cam; J.trasera = !!atras; for (const c of L) { const p = c === y ? 0 : (k++, k % 5 === 4 ? -12 - k * 5 : 9 + k * 13); coloca(c, mod(i + Math.round(p / T.ds), T.N), c === y ? 0 : k % 2 ? 2.2 : -2.2); c.u = 40; c.sk = null; } J.t += 1 / 60; UNI.uT.value = J.t % 1000; J.corte = true;
  for (const c of L) { if (c.fuera) continue; sincroniza(c, 1 / 60); visibilidad(c, (c.x - M3.cam.position.x) ** 2 + (c.z - M3.cam.position.z) ** 2); } camara(1 / 60, true); for (const c of L) if (!c.fuera) visibilidad(c, (c.x - M3.cam.position.x) ** 2 + (c.z - M3.cam.position.z) ** 2); J.F.act(1 / 60, M3.cam, J.vel3); J.fund = 0; pintaCarrera(1 / 60, .3); esperaDibujo(); return performance.now() - t;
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
  FLU.L = []; FLU.n = FLU.seg = 0; M3.escala = 1; if (!conRepaso()) return; const modo = CFG.repaso; FLU.salta = 0; const T = J.T, t0 = performance.now(), clave = [J.idC, CFG.coche, J.ka, M3.calidad, innerWidth, innerHeight].join('|'), ya = FLU.k === clave, tope = (J.red ? 11 : modo === 'rapida' ? 6 : ya ? 9 : 32) * 1000, queda = () => tope - (performance.now() - t0), b = $('cargaYa'); pulsaYa(); b.hidden = false; b.onclick = () => { FLU.salta = 1; };
  const guarda = J.coches.map(c => [c, copia(c, SINC)]), G = { t: J.t, camM: J.camM, camI: J.camI, trasera: J.trasera, fund: J.fund, fov: J.fov, fase: J.fase, tFase: J.tFase, modoA: J.modoA, foco: J.foco, prueba: J.prueba }, fin = () => FLU.salta || queda() < 0, cuenta = async f => { $('cargaBar').style.width = (47 + f * 52) + '%'; const s = Math.ceil(Math.max(0, FLU.est ? FLU.est - (performance.now() - t0) : 0) / 1000); pon('cargaTxt', `Repasando el circuito para que vaya fluido…${s > 1 ? ` ${s} s` : ''}`); await new Promise(r => setTimeout(r, 0)); if (pulsaYa()) FLU.salta = 1; }; redimensionar(innerWidth, innerHeight); FLU.hz = await hzPantalla();
  try {
    calientaFisica(); J.fase = 'carrera'; J.foco = null;
    let paso = 12, n = Math.ceil(T.L / paso), un = 0; { const L = []; for (let k = 0; k < 5; k++) L.push(dibujaPunto(k * 40, G.camM)); un = cuantil(L.slice(2), .5); } const caben = Math.floor(tope * .5 / Math.max(2, un)); if (n > caben) { n = Math.max(12, caben); paso = T.L / n; } FLU.est = Math.min(tope, un * n * 1.9 + 900);
    for (let k = 0; k < n && !fin(); k++) { dibujaPunto(k * paso, G.camM); if (k % Math.max(1, Math.round(60 / Math.max(4, un))) === 0) await cuenta(k / n * .5); } // una vuelta con tu cámara
    { const otras = [0, 1, 2, 3, 5].filter(q => q !== G.camM), m = Math.min(40, Math.ceil(n / 4)); for (let k = 0; k < m && !fin(); k++) { dibujaPunto(k * T.L / m, k % 6 === 5 ? G.camM : otras[k % otras.length], k % 6 === 5); if (k % 4 === 0) await cuenta(.5 + k / m * .15); } } // las demás, por si cambias, y mirando atrás
    if (!fin()) { const c = J.yo; for (let k = 0; k < 5; k++) { for (let q = 0; q < 6; q++) { J.F.humo(c.x + q - 3, c.y + .4, c.z, 0, 1, 0, .6, 3, 1.4, .8, .8, .8, .3); } J.F.chispas(c.x, c.y + .3, c.z, 0, 2, 12); dibujaPunto(k * 30, G.camM); } }
    const M = []; for (let k = 0; k < n && !fin(); k += 2) { M.push(dibujaPunto(k * paso, G.camM)); if (k % Math.max(2, 2 * Math.round(30 / Math.max(4, un))) === 0) await cuenta(.65 + k / n * .33); } // otra más, ya todo a punto: esta es la que se mide
    if (M.length > 8) { FLU.t90 = cuantil(M, .92); FLU.med = cuantil(M, .5); eligeEscala(); } if (!FLU.salta) FLU.k = clave;
  } catch (e) { apuntaFallo(e, 'al repasar el circuito'); } finally {
    for (const [c, s] of guarda) { repone(c, s, SINC); c.sk = null; } Object.assign(J, G, { corte: true }); J.F.limpia?.(); J.estela?.limpia?.(); b.hidden = true; FLU.est = 0; for (const c of J.coches) sincroniza(c, .016); camara(.016, true); redimensionar(innerWidth, innerHeight); if (!FLU.salta) { pintaCarrera(.016, 0); esperaDibujo(); await new Promise(r => setTimeout(r, J.red ? 300 : 900)); } /* un respiro, como al pausar: el navegador aprovecha para limpiar la memoria y acabar lo que tenga pendiente */
  }
}
// La resolución se decide aquí, con el peor tramo ya medido, y casi no se vuelve a tocar: cada cambio en marcha rehace los lienzos y se nota
function eligeEscala() { FLU.esc = 1; if (!puedeFlex()) return; const meta = 1000 / Math.min(FLU.hz, CFG.lim || 999, 62) * .86, fijo = Math.min(FLU.t90 * .4, meta * .6); if (FLU.t90 > meta * (CFG.calidad === 'auto' ? 1 : 1.2)) FLU.esc = clamp(Math.sqrt((meta - fijo) / Math.max(1, FLU.t90 - fijo)), CFG.calidad === 'auto' ? .7 : .8, 1); M3.escala = FLU.esc = Math.round(FLU.esc * 50) / 50; }
const puedeFlex = () => CFG.calidad === 'auto' || CFG.calidad === 'propia' ? CFG.calidad === 'auto' || !!CFG.graf?.din : !!CFG.flex;
let _paYa = 0; function pulsaYa() { let p = 0; for (const g of navigator.getGamepads?.() || []) if (g?.buttons?.[0]?.pressed) p = 1; const r = p && !_paYa; _paYa = p; return r; }
// ── Tirones: se apuntan los de la última carrera, con lo que estaba pasando, para poder arreglarlos ──
function vigilaTirones(tr, js) {
  if (J.estado !== 'carrera' || J.rampa < 1 || document.hidden || !(tr > 0)) return; if (J.tFase < 1 && J.fase === 'intro') return; FLU.n++; FLU.seg += tr / 1000; const m = FLU.mm = (FLU.mm || tr) * .97 + Math.min(tr, 60) * .03; if (tr > 30 && tr > m * 1.8 && tr < 1500) { FLU.L.push([+(J.tCar || 0).toFixed(1), Math.round(tr), Math.round(js), FLU.marca || (js > tr * .6 ? 'juego' : 'gráfica o sistema'), Math.round(J.yo.idx * J.T.ds)]); if (FLU.L.length > 60) FLU.L.shift(); } FLU.marca = '';
}
const informeFluidez = () => { const g = FLU, f = g.seg ? Math.round(g.n / g.seg) : 0; return [`Prestissimo V${NOVEDADES[0].v} · fluidez de la última carrera`, `${M3.gpu || ''} · ${innerWidth}×${innerHeight} · pantalla a ${g.hz} Hz · calidad ${M3.calidad} al ${Math.round((g.esc || 1) * 100)} % · ${J.idC || ''}`, `${f} imágenes por segundo de media en ${Math.round(g.seg)} s · repaso: ${g.med.toFixed(1)} ms por imagen, ${g.t90.toFixed(1)} en lo más cargado`, `${g.L.length} tirones${g.L.length ? ':' : ''}`, ...g.L.slice(-30).map(([s, a, b, c, m]) => `  a los ${s} s, en el metro ${m}: ${a} ms (${b} del juego) · ${c}`), navigator.userAgent].join('\n'); };
// ── Guardar la carrera sin que se note: se copia en un fotograma y se escribe a trozos en los siguientes ──
function guardaPoco() {
  const g = GUA.cola; if (!g) return; if (!puedeGuardar()) { GUA.cola = null; return; } try { if (g.i < g.C.length) { for (let k = 0; k < 2 && g.i < g.C.length; k++) g.t.push(JSON.stringify(g.C[g.i++], aTexto)); return; } if (!g.cab) { g.cab = JSON.stringify(g.G, aTexto); return; } GUA.cola = null; FLU.marca = 'guardar la carrera'; localStorage.setItem(nomLS('sigue'), `${g.cab.slice(0, -1)},"C":[${g.t.join(',')}]}`); } catch (e) { GUA.cola = null; if (e?.name !== 'QuotaExceededError') apuntaFallo(e, 'al guardar la carrera'); }
}
