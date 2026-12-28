// ───────────────────────── Inclinar el móvil: medida, calibración e indicador ─────────────────────────
// Se mide cuánto se aparta del horizonte el borde largo de la pantalla. Esa cuenta vale igual con el móvil de pie, recostado o casi
// tumbado, y no depende de hacia dónde mire la persona. El recorrido, la zona muerta y el sentido se aprenden en la calibración.
const CALO = { izq: 28, der: 28, zona: 2, inv: 0, c: null, hecha: 0 }, CALC = { suav: 35, ini: 1, sigue: 1, ver: 1 };
{ const g = CFG.tac.cal || {}, a = CFG.tac.ang || 28; CFG.tac.cal = { com: { ...CALC, ...(g.com || {}) }, h: { ...CALO, izq: a, der: a, ...(g.h || {}) }, v: { ...CALO, izq: a, der: a, ...(g.v || {}) } }; }
const GIRO = { ang: null, cero: null, cero0: 0, on: 0, t: 0, tOri: 0, vel: 0, prev: 0, H: [], recto: 0, pan: null }, calGiro = () => CFG.tac.cal[esVert() ? 'v' : 'h'], GRA = Math.PI / 180;
const ESIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1;
const angPantalla = () => mod(Math.round((screen.orientation?.angle ?? window.orientation ?? 0) / 90) * 90, 360) * GRA;
// Inclinación lateral en radianes a partir de la vertical vista desde el móvil. Positiva: volante a la izquierda
function mideGiro(ux, uy) {
  const p = angPantalla(), t = performance.now(); if (p !== GIRO.pan) { GIRO.pan = p; GIRO.H = []; GIRO.ang = null; } const r = Math.asin(clamp(ux * Math.cos(p) - uy * Math.sin(p), -1, 1)), dt = clamp((t - GIRO.t) / 1000, .002, .2), al = f => 1 / (1 + 1 / (TAU * f * dt)); GIRO.t = t;
  if (GIRO.ang === null) { GIRO.ang = GIRO.prev = r; GIRO.vel = 0; } else { // filtro que deja pasar los giros rápidos y calma el pulso
    GIRO.vel += ((r - GIRO.prev) / dt - GIRO.vel) * al(1.5); GIRO.prev = r; GIRO.ang += (r - GIRO.ang) * al(lerp(9, 1.1, CFG.tac.cal.com.suav / 100) + 9 * Math.abs(GIRO.vel)); }
  GIRO.H.push([t, r]); while (GIRO.H.length && t - GIRO.H[0][0] > 1600) GIRO.H.shift();
}
function oyeOrienta(e) { if (e.beta === null || e.gamma === null || e.beta === undefined) return; const b = e.beta * GRA, g = e.gamma * GRA; GIRO.tOri = performance.now(); mideGiro(-Math.cos(b) * Math.sin(g), Math.sin(b)); }
function oyeGiro(e) { if (GIRO.tOri && performance.now() - GIRO.tOri < 1000) return; const a = e.accelerationIncludingGravity; if (!a || a.x === null || a.x === undefined) return; const n = Math.hypot(a.x, a.y, a.z || 0), s = ESIOS ? -1 : 1; if (n < 5 || n > 16) return; mideGiro(s * a.x / n, s * a.y / n); }
const escuchaGiro = () => { for (const [n, f] of [['deviceorientation', oyeOrienta], ['devicemotion', oyeGiro]]) { removeEventListener(n, f); addEventListener(n, f); } };
async function activaGiro(forza) { // en iPhone el permiso solo se puede pedir al pulsar un botón; otros navegadores contestan «prompt» y envían datos igualmente
  if (!forza && (CFG.tac.dir !== 'giro' || !conTactil())) return false; escuchaGiro(); if (!GIRO.on) { let v = []; try { v = await Promise.all([window.DeviceOrientationEvent, window.DeviceMotionEvent].filter(D => D?.requestPermission).map(D => D.requestPermission())); if (!v.length || v.includes('granted')) { GIRO.on = 1; escuchaGiro(); } } catch { } if (v.length && v.every(x => x === 'denied')) { J.sinGiro = 1; return false; } }
  J.sinGiro = 0; return true;
}
const fijaPantalla = () => { try { if (CFG.tac.dir === 'giro' && J.tactil && (document.fullscreenElement || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches)) screen.orientation?.lock?.(screen.orientation.type)?.catch?.(() => { }); } catch { } }; // que la pantalla no gire sola en plena curva
const sueltaPantalla = () => { try { screen.orientation?.unlock?.(); } catch { } };
// Si a los pocos segundos de empezar no llega ningún dato del giro, salen las flechas
function vigilaGiro() { if (CFG.tac.dir !== 'giro' || !J.tactil || J.sinGiro) return; fijaPantalla(); const c = J.yo; setTimeout(() => { if (J.yo !== c || J.estado !== 'carrera' || GIRO.ang !== null) return; J.sinGiro = 1; colocaTactil(); mensaje('', 'Este navegador no da acceso al giro del móvil: usa las flechas', 4); }, 2500); }
// Media y temblor de los últimos milisegundos, en radianes
function mediaGiro(ms = 700) { const t = performance.now(), L = GIRO.H.filter(q => t - q[0] < ms).map(q => q[1]); if (!L.length) return GIRO.ang === null ? null : { m: GIRO.ang, d: 0, r: 0, n: 0 }; const m = L.reduce((a, b) => a + b, 0) / L.length; return { m, d: Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length), r: Math.max(...L) - Math.min(...L), n: L.length }; }
function centraGiro(ms) { const q = mediaGiro(ms); if (q) { GIRO.cero = GIRO.cero0 = q.m; GIRO.recto = 0; } }
function giroAhora() {
  if (GIRO.ang === null) return 0; if (GIRO.cero === null) { const c = calGiro().c; if (c !== null && !CFG.tac.cal.com.ini) GIRO.cero = GIRO.cero0 = c; else centraGiro(500); } const K = calGiro(), d = GIRO.ang - GIRO.cero, a = Math.abs(d) / GRA, R = d > 0 === !K.inv ? K.izq : K.der; return a <= K.zona ? 0 : Math.sign(d) * (K.inv ? -1 : 1) * Math.min(1, (a - K.zona) / Math.max(2, R - K.zona));
}
// En carrera: el centro es la postura con la que se espera el semáforo, y en las rectas se corrige poco a poco si las manos se van moviendo
function pasoGiro() {
  if (GIRO.ang === null || CTL.on || J.estado !== 'carrera') return; const C = CFG.tac.cal.com, t = performance.now(), dt = clamp((t - (GIRO.tp || t)) / 1000, 0, .1); GIRO.tp = t; if (C.ini && (J.fase === 'intro' || J.fase === 'luces')) return centraGiro(800); if (GIRO.yo !== J.yo) { GIRO.yo = J.yo; if (C.ini && J.fase !== 'carrera') centraGiro(500); }
  const v = giroAhora(), c = J.yo; if (C.sigue && c && c.u > 18 && Math.abs(v) < .2 && Math.abs(J.T.k[c.idx]) < 1 / 1200 && Math.abs(GIRO.vel) < .25) { GIRO.recto += dt; if (GIRO.recto > 1.2) GIRO.cero = clamp(GIRO.cero + (GIRO.ang - GIRO.cero) * dt * .16, GIRO.cero0 - .2, GIRO.cero0 + .2); } else GIRO.recto = 0; const i = TACE.giI; if (i) { const x = Math.round(-v * 50); if (i._x !== x) { i._x = x; i.style.transform = `translateX(${x}%)`; } }
}
// ── Calibración guiada ──
const CALI = { on: 0 };
function abreCalibra() { if (CALI.on) return; Object.assign(CALI, { on: 1, paso: 0, c: null, izq: 0, der: 0, sg: 0, zona: 2, t: 0, t0: 0, max: 0, v0: esVert(), foco: document.activeElement }); $('calib').hidden = false; pasoCali(0); activaGiro(true); requestAnimationFrame(bucleCali); }
function cierraCalibra() { CALI.on = 0; $('calib').hidden = true; if (CTL.on) pintaControles(); $('cCalB')?.focus(); }
const TXCALI = [
  ['Ponte cómodo', 'Siéntate como vas a jugar y sujeta el móvil con las dos manos, mirando la pantalla. Cualquier postura vale: de pie, recostado o casi tumbado.', 'Empezar'],
  ['Quieto, como en una recta', 'Aguanta un momento sin mover el móvil. Esta será tu posición central.'],
  ['Gira a la izquierda', 'Hasta donde te resulte cómodo, y aguanta. Ahí el volante llegará al tope.'],
  ['Ahora, a la derecha', 'Igual que antes: hasta donde te resulte cómodo, y aguanta.'],
  ['Listo. Pruébalo', 'Mueve el móvil: el volante debe seguirte. Si algo no te convence, repítelo o ajústalo a mano en Controles.', 'Guardar'],
];
function pasoCali(n) { CALI.paso = n; CALI.t = CALI.t0 = performance.now(); CALI.max = 0; const [a, b, c] = TXCALI[n]; $('caT').textContent = a; $('caP').textContent = b; $('caN').textContent = n && n < 4 ? `Paso ${n} de 3` : ''; $('caIr').hidden = !c; $('caIr').textContent = c || ''; $('caRe').hidden = n < 2; $('caE').textContent = ''; if (n > 1) { pitido(n === 4 ? 1040 : 760, .12, .15); toque(30); } if (c) $('caIr').focus(); }
function guardaCali() { const K = calGiro(); Object.assign(K, { izq: CALI.izq, der: CALI.der, zona: CALI.zona, inv: CALI.sg < 0 ? 1 : 0, c: CALI.c, hecha: 1 }); GIRO.cero = GIRO.cero0 = CALI.c; guarda(); cierraCalibra(); }
function bucleCali() {
  if (!CALI.on) return; requestAnimationFrame(bucleCali); const t = performance.now(), E = $('caE'), n = CALI.paso; if (esVert() !== CALI.v0) { CALI.v0 = esVert(); GIRO.H = []; pasoCali(0); E.textContent = 'Has girado la pantalla: cada posición tiene su propia calibración, así que empezamos de nuevo.'; }
  const viva = GIRO.ang !== null && t - GIRO.t < 5000; if (!viva) { pintaEsfera($('caG'), 0, null); if (t - CALI.t0 > 2500) E.textContent = J.sinGiro ? 'El navegador no ha dado permiso para leer el giro del móvil. Actívalo en sus ajustes y vuelve a probar.' : 'No llegan datos de inclinación. Hace falta un móvil o una tableta con sensor de movimiento.'; $('caIr').disabled = true; return; } $('caIr').disabled = false; if (!n) { pintaEsfera($('caG'), 0, null, 1); return; }
  const q = mediaGiro(n === 1 ? 1100 : 550), est = q.n > 8 || t - CALI.t > 900, g = q.r / GRA; let pr = 0;
  if (n === 1) { const firme = g < 4; if (!firme) CALI.t = t; pr = clamp((t - CALI.t) / 1300, 0, 1); if (!firme && t - CALI.t0 > 4000) E.textContent = 'Te tiembla un poco el pulso: apoya los codos si puedes.'; const tarde = t - CALI.t0 > 9000; if (est && (pr >= 1 || tarde)) { CALI.c = q.m; CALI.zona = clamp(Math.ceil(q.d / GRA * 2.5 * 2) / 2, 1, 5); pasoCali(2); } pintaEsfera($('caG'), 0, pr, 1); return; }
  const d = (GIRO.ang - CALI.c) / GRA, a = Math.abs(d);
  if (n === 2 || n === 3) { const s = Math.sign(d), bien = n === 2 || s !== CALI.sg; CALI.max = bien ? Math.max(CALI.max, a) : 0; const firme = a > 10 && bien && a > CALI.max * .85 && g < 5; if (!firme) CALI.t = t; pr = clamp((t - CALI.t) / 800, 0, 1); E.textContent = !bien && a > 8 ? 'Ese es el lado de antes: gira hacia el otro.' : a < 10 && t - CALI.t0 > 5000 ? 'Gira un poco más: hacen falta al menos 10 grados.' : ''; if (pr >= 1) { const R = clamp(Math.round(Math.abs(q.m - CALI.c) / GRA * .94), 8, 60); if (n === 2) { CALI.izq = R; CALI.sg = s; } else CALI.der = R; pasoCali(n + 1); } pintaEsfera($('caG'), n === 2 ? a : -a, pr); return; }
  const lado = Math.sign(d) === CALI.sg ? 1 : -1, R = lado > 0 ? CALI.izq : CALI.der, v = a <= CALI.zona ? 0 : Math.min(1, (a - CALI.zona) / (R - CALI.zona)); pintaEsfera($('caG'), lado * a, v, 2, CALI); $('caE').textContent = `Izquierda ${CALI.izq}°, derecha ${CALI.der}°, zona muerta ${String(CALI.zona).replace('.', ',')}°.`;
}
// Esfera: el móvil visto de frente, el recorrido de cada lado y, si procede, cuánto falta
function pintaEsfera(cv, gr, pr, modo, K) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, x = W / 2, y = H * .56, r = Math.min(W * .4, H * .47), A = q => -Math.PI / 2 - q * GRA; g.clearRect(0, 0, W, H); g.lineCap = 'butt'; const arco = (a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, Math.min(A(a), A(b)), Math.max(A(a), A(b))); g.stroke(); };
  arco(62, -62, '#3a4048', 14); if (K) { arco(K.izq, 0, '#1fb765', 14); arco(0, -K.der, '#1fb765', 14); arco(K.zona, -K.zona, '#f2c21a', 14); } if (pr !== null && !modo && pr > 0) arco(0, gr, '#d3121b', 14); { const a = A(clamp(gr, -75, 75)); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16)); g.lineTo(x + Math.cos(a) * (r + 16), y + Math.sin(a) * (r + 16)); g.stroke(); }
  g.save(); g.translate(x, y); g.rotate(-gr * GRA); const ve = esVert(), w = ve ? r * .62 : r * 1.18, h = ve ? r * 1.18 : r * .62; g.fillStyle = '#f4f4f1'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.fillStyle = '#212429'; g.beginPath(); g.roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 6); g.fill(); if (pr !== null && pr > 0 && modo !== 2) { g.fillStyle = '#1fb765'; g.fillRect(-w / 2 + 7, h / 2 - 17, (w - 14) * pr, 10); } g.fillStyle = '#fff'; g.font = `600 ${r * .22}px "Barlow Condensed",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(modo === 2 && pr !== null ? `${Math.round(pr * 100)} %` : modo === 1 ? '' : `${Math.round(Math.abs(gr))}°`, 0, 0); g.restore();
}
// ── Ajustes en el panel de controles ──
function pintaAjustesGiro(el) {
  const K = calGiro(), C = CFG.tac.cal.com, d = nodo('div', 'giA'), cv = nodo('canvas'); cv.width = 520; cv.height = 300; cv.id = 'giG'; const b = botonS(K.hecha ? 'Calibrar otra vez' : 'Calibrar', abreCalibra, 'cta'), c = botonS('Centrar ahora', () => centraGiro(500), 'sec oscuro'); b.id = 'cCalB'; const bs = nodo('div', 'giB'); bs.append(b, c);
  d.append(cv, bs, nodo('p', 'nota', `${K.hecha ? 'Calibrado' : 'Sin calibrar'} con la pantalla en ${esVert() ? 'vertical' : 'horizontal'}. Cada posición guarda la suya. Bloquea el giro automático de la pantalla en tu móvil para que no cambie en plena curva.`)); el.append(d);
  const des = (o, k, n, a, z, p, un, ay) => { const l = nodo('label', 'desl'), s = nodo('output', '', String(o[k]).replace('.', ',') + un), i = nodo('input'); l.append(n, s); Object.assign(i, { type: 'range', min: a, max: z, step: p, value: o[k] }); i.oninput = () => { o[k] = +i.value; s.textContent = String(o[k]).replace('.', ',') + un; guarda(); }; l.append(i); if (ay) l.append(nodo('small', '', ay)); el.append(l); };
  des(K, 'izq', 'Cuánto inclinar a la izquierda', 8, 60, 1, '°', 'Menos grados, dirección más directa'); des(K, 'der', 'Cuánto inclinar a la derecha', 8, 60, 1, '°'); des(K, 'zona', 'Zona muerta', 0, 10, .5, '°', 'Súbela si el coche se mueve solo en las rectas'); des(C, 'suav', 'Filtrado', 0, 100, 5, ' %', 'Calma el temblor de las manos. Los giros rápidos pasan igual');
  const v = nodo('div', 'ayudas uno'); for (const [o, k, n] of [[C, 'ini', 'Centrar al empezar y al volver de la pausa'], [C, 'sigue', 'Corregir el centro poco a poco en las rectas'], [C, 'ver', 'Ver el indicador de inclinación en carrera'], [K, 'inv', 'Invertir la dirección']]) { const l = nodo('label'), i = nodo('input'); i.type = 'checkbox'; i.checked = !!o[k]; i.onchange = () => { o[k] = i.checked ? 1 : 0; guarda(); if (J.T && J.yo) colocaTactil(); }; l.append(i, ' ' + n); v.append(l); } el.append(v);
  el.append(botonS('Valores de serie de la inclinación', () => { CFG.tac.cal[esVert() ? 'v' : 'h'] = { ...CALO }; Object.assign(C, CALC); GIRO.cero = null; guarda(); pintaControles(); }, 'sec'));
}
function pintaEsferaGiro() { const cv = $('giG'); if (!cv) return; const K = calGiro(), viva = GIRO.ang !== null && performance.now() - GIRO.t < 5000, v = viva ? giroAhora() : 0, d = viva ? (GIRO.ang - GIRO.cero) / GRA * (K.inv ? -1 : 1) : 0; pintaEsfera(cv, d, viva ? Math.abs(v) : null, 2, K); }
function enlazaGiro() { $('caIr').onclick = () => { if (CALI.paso === 4) return guardaCali(); if (!GIRO.on) activaGiro(true); pasoCali(1); }; $('caRe').onclick = () => pasoCali(1); $('caX').onclick = cierraCalibra; addEventListener('keydown', e => { if (CALI.on && e.key === 'Escape') { e.stopImmediatePropagation(); cierraCalibra(); } }, true); }
