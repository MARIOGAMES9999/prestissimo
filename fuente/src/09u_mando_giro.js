// ───────────────────────── Dirección girando el mando ─────────────────────────
// Los navegadores no incluyen el sensor de movimiento en su lectura normal de mandos, así que se lee directamente del aparato (WebHID).
// Lo llevan los mandos de PlayStation 4 y 5 y los de Nintendo Switch. Ningún mando de Xbox lo tiene.
const mandoDeSerie = () => { const M = CFG.ctl.man; M.dir ??= 'palanca'; M.cal = { ...CALO, izq: 35, der: 35, ...(M.cal || {}) }; M.com = { ...CALC, suav: 25, ...(M.com || {}) }; }; mandoDeSerie();
const APARATOS = {
  '054c:0ce6': ['DualSense', 'ds5'], '054c:0df2': ['DualSense Edge', 'ds5'], '054c:05c4': ['DualShock 4', 'ds4'], '054c:09cc': ['DualShock 4', 'ds4'], '054c:0ba0': ['DualShock 4', 'ds4'],
  '057e:2009': ['mando Pro de Nintendo Switch', 'nsw'], '057e:2006': ['Joy-Con izquierdo', 'nsw'], '057e:2007': ['Joy-Con derecho', 'nsw'], '057e:200e': ['Joy-Con', 'nsw'],
};
const MG = { d: null, tipo: '', nom: '', t: 0, u: null, w: [0, 0, 0], fia: 0, pad: null, tPad: 0, error: '', abriendo: 0, tPide: 0 };
const hx4 = n => (n | 0).toString(16).padStart(4, '0');
// Marca y modelo a partir del nombre que da el navegador (Chrome y Firefox lo escriben distinto)
function modeloMando(p) { const s = (p?.id || '').toLowerCase(), m = s.match(/vendor: *([0-9a-f]{4}).*product: *([0-9a-f]{4})/) || s.match(/^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/); return m ? `${m[1].padStart(4, '0')}:${m[2].padStart(4, '0')}` : /dualsense/.test(s) ? '054c:0ce6' : /dualshock|wireless controller/.test(s) && !/xbox/.test(s) ? '054c:09cc' : /xbox|xinput/.test(s) ? '045e:' : /pro controller/.test(s) ? '057e:2009' : ''; }
const hidPermitido = () => { try { const f = document.permissionsPolicy || document.featurePolicy; return !f?.allowsFeature || f.allowsFeature('hid') || !f.features?.().includes('hid'); } catch { return true; } };
// Qué puede hacer el mando que hay conectado. Devuelve [estado, texto]
function estadoGiroMando() {
  const p = mandoActivo(), k = modeloMando(p), viva = MG.d && performance.now() - MG.t < 1500; if (viva) return ['listo', `Sensor de tu ${MG.nom} conectado.`]; if (MG.d) return ['espera', `Esperando datos del sensor de tu ${MG.nom}. Mueve el mando; si no reacciona, prueba a conectarlo con cable.`];
  if (p && k.startsWith('045e')) return ['no', 'Tu mando es de Xbox y ninguno lleva sensor de giro, así que solo puedes usar la palanca.'];
  if (!navigator.hid) return ['no', (/android|iphone|ipad/i.test(navigator.userAgent) ? 'En móviles y tabletas el navegador no deja leer el sensor del mando.' : 'Este navegador no deja leer el sensor del mando.') + ' Funciona en un ordenador con Chrome, Edge u Opera.'];
  if (!hidPermitido()) return ['no', 'Dentro de esta página no se puede leer el sensor del mando. Sí funciona en la web pública del juego, con Chrome, Edge u Opera en un ordenador.'];
  if (p && APARATOS[k]) return ['puede', `Tu ${APARATOS[k][0]} tiene sensor de giro. Pulsa «Conectar el sensor» y elígelo en la lista.`];
  if (p) return ['duda', 'No reconozco este modelo. Tienen sensor compatible los mandos de PlayStation 4 y 5 y los de Nintendo Switch.'];
  return ['falta', 'Conecta un mando de PlayStation 4 o 5, o uno de Nintendo Switch, y pulsa cualquier botón.'];
}
const conGiroMando = () => CFG.ctl.man.dir === 'giro' && MG.d && performance.now() - MG.t < 1500 && !!MG.u;
const mandaMando = () => conGiroMando() && !(CTL.on && CTL.disp === 'tac');
// ── Conexión ──
async function abreHid(d) {
  if (!d || MG.abriendo) return false; const q = APARATOS[`${hx4(d.vendorId)}:${hx4(d.productId)}`]; if (!q) return false; MG.abriendo = 1;
  try {
    if (!d.opened) await d.open(); if (MG.d && MG.d !== d) cierraHid(); Object.assign(MG, { d, nom: q[0], tipo: q[1], u: null, fia: 0, error: '', t: 0, pad: null }); d.oninputreport = leeHid;
    if (q[1] === 'ds5') await d.receiveFeatureReport(5).catch(() => { }); // por Bluetooth, pedir la calibración despierta el informe completo
    if (q[1] === 'ds4') await d.receiveFeatureReport(2).catch(() => { });
    if (q[1] === 'nsw') { let n = 0; const orden = (s, a) => d.sendReport(1, new Uint8Array([n++ & 15, 0, 1, 64, 64, 0, 1, 64, 64, s, a])).catch(() => { }), usb = x => d.sendReport(128, new Uint8Array([x])).catch(() => { }), pausa = ms => new Promise(f => setTimeout(f, ms)); await usb(2); await pausa(60); await usb(4); await pausa(60); await orden(64, 1); await pausa(60); await orden(3, 48); }
    return true;
  } catch (e) { MG.d = null; MG.error = /access|denied|open/i.test(e?.message || '') ? 'El mando está ocupado por otro programa (por ejemplo, Steam). Ciérralo y vuelve a probar.' : 'No se ha podido abrir el sensor del mando.'; return false; } finally { MG.abriendo = 0; }
}
function cierraHid() { const d = MG.d; MG.d = null; MG.u = null; MG.pad = null; if (d) { d.oninputreport = null; d.close?.().catch?.(() => { }); } }
async function conectaSensor() { // el navegador solo enseña la lista de aparatos si se lo pide un clic
  MG.error = ''; try { const L = await navigator.hid.requestDevice({ filters: Object.keys(APARATOS).map(k => ({ vendorId: parseInt(k.slice(0, 4), 16), productId: parseInt(k.slice(5), 16) })) }); if (L.length) { const ok = await abreHid(L.find(d => d.collections?.some(c => c.usagePage === 1 && (c.usage === 5 || c.usage === 4))) || L[0]); if (ok) { CFG.ctl.man.dir = 'giro'; guarda(); usaFuente('man'); } } else MG.error = 'No has elegido ningún mando.'; } catch (e) { MG.error = /policy|disallowed|security/i.test(`${e?.name} ${e?.message}`) ? 'Esta página no tiene permiso para leer el sensor. Sí funciona en la web pública del juego.' : 'El navegador no ha podido abrir la lista de mandos.'; } if (CTL.on) pintaControles();
}
async function retomaSensor() { if (!navigator.hid || CFG.ctl.man.dir !== 'giro' || MG.d) return; try { const L = await navigator.hid.getDevices(); for (const d of L) if (await abreHid(d)) return; } catch { } } // los permisos ya dados se recuerdan
try { if (navigator.hid) { navigator.hid.addEventListener('connect', () => setTimeout(retomaSensor, 400)); navigator.hid.addEventListener('disconnect', e => { if (e.device === MG.d) { cierraHid(); if (CTL.on) pintaControles(); else if (J.estado === 'carrera' && CFG.ctl.man.dir === 'giro') mensaje('', 'Se ha desconectado el mando', 3); } }); setTimeout(retomaSensor, 900); } } catch { }
// ── Lectura ──
const HATX = [0, 1, 1, 1, 0, -1, -1, -1], HATY = [-1, -1, 0, 1, 1, 1, 0, -1];
function leeHid(ev) {
  const v = ev.data, id = ev.reportId, T = MG.tipo, i16 = o => v.getInt16(o, true); try {
    if (T === 'ds5') { const b = id === 1 && v.byteLength >= 40 ? 0 : id === 49 ? 1 : -1; if (b < 0) return; sensor([i16(b + 21) / 8192, i16(b + 23) / 8192, i16(b + 25) / 8192], [i16(b + 15) / 16.384, i16(b + 17) / 16.384, i16(b + 19) / 16.384]); padSony(v, b, b + 7, b + 4); }
    else if (T === 'ds4') { const b = id === 1 && v.byteLength >= 40 ? 0 : id >= 17 && id <= 25 ? 2 : -1; if (b < 0) return; sensor([i16(b + 18) / 8192, i16(b + 20) / 8192, i16(b + 22) / 8192], [i16(b + 12) / 16.384, i16(b + 14) / 16.384, i16(b + 16) / 16.384]); padSony(v, b, b + 4, b + 7); }
    else if (T === 'nsw') { if (id !== 48 || v.byteLength < 48) return; const s = MG.d.productId === 0x2007 ? -1 : 1; for (let k = 0; k < 3; k++) { const o = 12 + k * 12; sensor([-s * i16(o + 2) / 4096, s * i16(o + 4) / 4096, -i16(o) / 4096], [-s * i16(o + 8) / 14.247, s * i16(o + 10) / 14.247, -i16(o + 6) / 14.247], .005); } padNsw(v); }
  } catch { }
}
// La vertical vista desde el mando (x a la derecha, y saliendo de la cara, z hacia quien lo sujeta). El acelerómetro la da sin deriva pero
// con sacudidas; el giroscopio, limpia pero con deriva: juntos, un volante firme y sin retardo.
function sensor(a, w, paso) {
  const t = performance.now(), dt = paso || clamp((t - (MG.t || t - 4)) / 1000, .0005, .05); MG.t = t; const n = Math.hypot(...a); if (n < .2) return; const q = a.map(x => x / n); let u = MG.u;
  if (!u) u = MG.u = q; else {
    const r = w.map(x => x * GRA), g = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]]; // giro de la vertical según el giroscopio
    // antes de fiarse del giroscopio se comprueba que gira hacia el mismo lado que el acelerómetro
    const s = MG.s ??= [...q], f = Math.min(1, dt * 12), va = q.map((x, i) => x - s[i]); for (let i = 0; i < 3; i++) s[i] += va[i] * f; const co = g[0] * va[0] + g[1] * va[1] + g[2] * va[2]; if (Math.hypot(...g) > .35 && Math.hypot(...va) > .02) MG.fia = clamp(MG.fia + Math.sign(co) * dt * 5, -1, 1);
    const usa = MG.fia > .3 ? 1 : 0, k = usa ? Math.min(1, dt * (Math.abs(n - 1) < .12 ? 2.2 : .35)) : Math.min(1, dt * 14); for (let i = 0; i < 3; i++) u[i] += g[i] * dt * usa; for (let i = 0; i < 3; i++) u[i] += (q[i] - u[i]) * k; const m = Math.hypot(...u) || 1; for (let i = 0; i < 3; i++) u[i] /= m;
  }
  if (fuenteGiro() === 'man') mideGiro(u[0], u[1]);
}
const botonMG = x => ({ value: +x, pressed: x > .1, touched: x > .1 });
// Copia de botones y palancas: algunos navegadores dejan de darlos por Bluetooth cuando el mando pasa a enviar el sensor
function padSony(v, b, k, g) { const p = MG.pad ??= { id: MG.nom, connected: true, axes: [0, 0, 0, 0], buttons: [], index: -1, mapping: 'standard' }, e = i => (v.getUint8(b + i) - 127.5) / 127.5, B0 = v.getUint8(k), B1 = v.getUint8(k + 1), B2 = v.getUint8(k + 2), h = B0 & 15; p.axes = MG.tipo === 'ds5' ? [e(0), e(1), e(2), e(3)] : [e(0), e(1), e(2), e(3)]; const bit = (x, n) => x >> n & 1; p.buttons = [bit(B0, 5), bit(B0, 6), bit(B0, 4), bit(B0, 7), bit(B1, 0), bit(B1, 1), v.getUint8(g) / 255, v.getUint8(g + 1) / 255, bit(B1, 4), bit(B1, 5), bit(B1, 6), bit(B1, 7), h < 8 && HATY[h] < 0, h < 8 && HATY[h] > 0, h < 8 && HATX[h] < 0, h < 8 && HATX[h] > 0, bit(B2, 0)].map(botonMG); MG.tPad = performance.now(); }
function padNsw(v) { const p = MG.pad ??= { id: MG.nom, connected: true, axes: [0, 0, 0, 0], buttons: [], index: -1, mapping: 'standard' }, R = v.getUint8(2), C = v.getUint8(3), L = v.getUint8(4), bit = (x, n) => x >> n & 1, e = (o, s) => { const a = v.getUint8(o), b = v.getUint8(o + 1), c = v.getUint8(o + 2), q = s ? b >> 4 | c << 4 : a | (b & 15) << 8; return clamp((q - 2048) / 1500, -1, 1); }; p.axes = [e(5, 0), -e(5, 1), e(8, 0), -e(8, 1)]; p.buttons = [bit(R, 2), bit(R, 3), bit(R, 0), bit(R, 1), bit(L, 6), bit(R, 6), bit(L, 7), bit(R, 7), bit(C, 0), bit(C, 1), bit(C, 3), bit(C, 2), bit(L, 1), bit(L, 0), bit(L, 3), bit(L, 2), bit(C, 4)].map(botonMG); MG.tPad = performance.now(); }
// Si el mando «oficial» se queda mudo mientras el sensor sigue vivo, se usa la copia
function mandoVivo(p) { if (!MG.pad || performance.now() - MG.tPad > 800) return p; if (!p) return MG.pad; const h = MG.pad.buttons.some((b, i) => b.pressed !== !!p.buttons[i]?.pressed && i < 16) || Math.abs(MG.pad.axes[0] - (p.axes[0] || 0)) > .3; MG.mudo = h ? (MG.mudo || 0) + 1 : 0; if (MG.mudo > 20) MG.copia = 1; if (!h && MG.copia && p.buttons.some(b => b.pressed)) MG.copia = 0; if (MG.copia) { MG.pad.vibrationActuator = p.vibrationActuator; return MG.pad; } return p; }
// ── Ajustes en el panel de controles ──
function pintaMandoGiro(el) {
  const M = CFG.ctl.man, [e, tx] = estadoGiroMando(), d = nodo('div', 'mgA'); d.append(nodo('h3', '', 'Cómo giras')); const s = nodo('div', 'seg'); for (const [k, n] of [['palanca', 'Con la palanca'], ['giro', 'Girando el mando']]) { const b = nodo('button', '', n); b.setAttribute('aria-pressed', M.dir === k); b.onclick = () => { M.dir = k; guarda(); if (k === 'giro') retomaSensor(); usaFuente(k === 'giro' ? 'man' : 'tac'); pintaControles(); }; s.append(b); } d.append(s); const n = nodo('p', 'nota mgE', MG.error || tx); n.dataset.e = MG.error ? 'no' : e; n.setAttribute('role', 'status'); if (M.dir === 'giro' || e !== 'falta') d.append(n);
  if (M.dir === 'giro' && !MG.d && navigator.hid && hidPermitido() && e !== 'no') d.append(botonS('Conectar el sensor', conectaSensor, 'cta')); el.append(d); if (M.dir === 'giro' && MG.d) { usaFuente('man'); pintaAjustesGiro(el, 'man'); }
}
