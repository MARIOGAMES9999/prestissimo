// ───────────────────────── Controles táctiles a medida ─────────────────────────
// Cada control tiene posición, tamaño y visibilidad propios, distintos con el móvil en horizontal y en vertical. Las medidas de serie
// están pensadas sobre una pantalla de 844 × 390 (o 390 × 844) y se guardan como fracción de la pantalla, para que valgan en cualquier móvil.
const TAC0 = { base: 'barra', dir: 'barra', ped: 'todo', auto: 0, ersT: 1, zur: 0, opa: 75, tam: 100, ang: 28, vib: 1, ver: 'auto', ini: 0, h: {}, v: {} };
CFG.tac = { ...TAC0, ...(CFG.tac || {}) }; for (const o of ['h', 'v']) CFG.tac[o] = { ...(CFG.tac[o] || {}) };
const flechaSvg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15.5 4 7 12l8.5 8z' : 'M8.5 4 17 12l-8.5 8z'}" fill="currentColor"/></svg>`;
// clave: [nombre, texto del botón, clase, cuándo se ofrece]
const MANDOS = {
  vol: ['Dirección', '', 'vol', () => CFG.tac.dir === 'barra'], izq: ['Girar a la izquierda', flechaSvg(-1), 'fl', () => CFG.tac.dir === 'flechas'], der: ['Girar a la derecha', flechaSvg(1), 'fl', () => CFG.tac.dir === 'flechas'],
  gas: ['Acelerar', 'Gas', 'gas'], fre: ['Frenar', 'Freno', 'fre'], drs: ['DRS', 'DRS', 'drs'], ers: ['ERS', '<i></i><b>ERS</b>', 'ers'], mano: ['Freno de mano', 'Mano', 'sec2'],
  baja: ['Bajar marcha', '−', 'mar', () => !ayu().auto], sube: ['Subir marcha', '+', 'mar', () => !ayu().auto], lim: ['Limitador de boxes', 'Limit.', 'sec2', () => !ayu().box], cen: ['Centrar la dirección', 'Centrar', 'pil', () => CFG.tac.dir === 'giro'],
  cam: ['Cámara', 'Cámara', 'pil'], rep: ['Volver a la pista', 'Reponer', 'pil'], box: ['Boxes', 'Boxes', 'pil'], reb: ['Rebobinar', 'Rebobinar', 'pil', () => CFG.rebob !== 'no'], atras: ['Mirar atrás', 'Atrás', 'pil'], pausa: ['Pausa', 'Pausa', 'pil'],
};
const INDIC = { cua: ['Cuentavueltas', 'hCuad', 177 / 126], neu: ['Neumáticos', 'hNeu', 340 / 190], map: ['Mapa', 'hMapa', 360 / 424], rad: ['Radar', 'hRad', 1], tab: ['Clasificación§tabla', 'hTabla', 1] };
const LATERAL = new Set(['vol', 'izq', 'der', 'gas', 'fre', 'drs', 'ers', 'mano', 'baja', 'sube', 'lim', 'cen']); // lo que cambia de lado para zurdos
const cambiaLado = (k, vert) => LATERAL.has(k) || vert && ['cua', 'neu', 'rad'].includes(k); // en vertical, los indicadores que rozan los pedales también
const BASES = {
  barra: ['Barra y pedales', 'Desliza el pulgar para girar', { dir: 'barra', auto: 0 }], flechas: ['Flechas y pedales apilados', 'Acelerar arriba y frenar abajo', { dir: 'flechas', auto: 0 }], lado: ['Flechas y pedales juntos', 'Los pedales, uno al lado del otro', { dir: 'flechas', auto: 0 }],
  giro: ['Inclinar el móvil', 'Gira el móvil como un volante', { dir: 'giro', auto: 0 }], facil: ['Fácil', 'Acelera solo: tú giras y frenas', { dir: 'flechas', auto: 1 }],
};
// centro x, centro y, ancho, alto, visible
function serieTac(base, vert) {
  if (vert) {
    const c = { cam: [44, 814, 72, 40, 1], rep: [122, 814, 76, 40, 1], box: [196, 814, 62, 40, 1], reb: [272, 814, 82, 40, 1], pausa: [350, 814, 66, 40, 1], atras: [44, 768, 72, 36, 0], cua: [270, 520, 210, 150, 1], neu: [75, 612, 130, 73, 1], rad: [52, 526, 84, 84, 1], map: [322, 216, 112, 132, 1], tab: [67, 175, 114, 154, 1], baja: [42, 440, 64, 52, 1], sube: [116, 440, 64, 52, 1], lim: [190, 440, 64, 52, 1], mano: [168, 640, 58, 44, 1], cen: [104, 690, 88, 40, 1], vol: [104, 726, 172, 84, 1], izq: [58, 722, 98, 100, 1], der: [164, 722, 98, 100, 1] };
    const juntos = { fre: [236, 720, 84, 108, 1], gas: [330, 720, 84, 108, 1], ers: [236, 634, 84, 46, 1], drs: [330, 634, 84, 46, 1] };
    if (base === 'flechas') return { ...c, gas: [305, 690, 152, 62, 1], fre: [305, 758, 152, 62, 1], ers: [266, 628, 72, 46, 1], drs: [344, 628, 72, 46, 1] };
    if (base === 'giro') return { ...c, fre: [70, 726, 120, 108, 1], gas: [320, 726, 120, 108, 1], ers: [195, 750, 84, 48, 1], drs: [195, 694, 84, 48, 1], cen: [195, 640, 88, 40, 1], mano: [268, 640, 50, 44, 0] };
    if (base === 'facil') return { ...c, izq: [68, 716, 118, 124, 1], der: [322, 716, 118, 124, 1], fre: [195, 734, 112, 88, 1], gas: [195, 640, 90, 50, 0], ers: [276, 630, 76, 44, 1], drs: [350, 630, 66, 44, 1], mano: [168, 640, 58, 44, 0] };
    if (base === 'lado') return { ...c, ...juntos, izq: [50, 722, 86, 100, 1], der: [143, 722, 86, 100, 1] };
    return { ...c, ...juntos };
  }
  const c = { cam: [256, 25, 66, 34, 1], rep: [330, 25, 74, 34, 1], box: [401, 25, 60, 34, 1], reb: [475, 25, 80, 34, 1], pausa: [554, 25, 68, 34, 1], atras: [626, 25, 66, 34, 0], cua: [422, 325, 177, 126, 1], neu: [574, 349, 124, 70, 1], rad: [714, 84, 70, 70, 1], map: [168, 54, 78, 92, 1], tab: [67, 145, 114, 110, 1], baja: [52, 216, 72, 48, 1], sube: [132, 216, 72, 48, 1], lim: [212, 216, 72, 48, 1], mano: [570, 284, 58, 44, 1], cen: [300, 360, 84, 40, 1], vol: [145, 318, 254, 96, 1], izq: [70, 318, 108, 112, 1], der: [188, 318, 108, 112, 1] };
  const juntos = { fre: [690, 318, 90, 118, 1], gas: [790, 318, 90, 118, 1], ers: [690, 230, 90, 46, 1], drs: [790, 230, 90, 46, 1] };
  if (base === 'flechas') return { ...c, gas: [757, 254, 154, 84, 1], fre: [757, 344, 154, 76, 1], ers: [636, 270, 72, 50, 1], drs: [636, 214, 72, 50, 1], mano: [562, 284, 56, 44, 1] };
  if (base === 'giro') return { ...c, fre: [82, 312, 130, 130, 1], gas: [762, 312, 130, 130, 1], ers: [82, 214, 100, 48, 1], drs: [762, 214, 100, 48, 1], cen: [206, 360, 84, 40, 1], mano: [206, 306, 64, 46, 1] };
  if (base === 'facil') return { ...c, izq: [84, 304, 136, 144, 1], der: [760, 304, 136, 144, 1], fre: [224, 324, 120, 104, 1], gas: [640, 230, 90, 50, 0], ers: [84, 200, 90, 48, 1], drs: [760, 204, 90, 48, 1], mano: [570, 284, 58, 44, 0] };
  return { ...c, ...juntos };
}
// Bordes que tapan la muesca y la barra del sistema
const margenSeguro = () => { const s = getComputedStyle(document.documentElement), v = k => parseFloat(s.getPropertyValue(k)) || 0; return [v('--sat'), v('--sar'), v('--sab'), v('--sal')]; };
const TW = () => { const b = margenSeguro(); return innerWidth - b[1] - b[3]; }, TH = () => { const b = margenSeguro(); return innerHeight - b[0] - b[2]; };
const esVert = () => innerHeight > innerWidth, dirTac = () => J.sinGiro && CFG.tac.dir === 'giro' ? 'flechas' : CFG.tac.dir;
const ofrecido = k => !MANDOS[k] || (k === 'izq' || k === 'der' ? dirTac() === 'flechas' : k === 'cen' ? dirTac() === 'giro' : !MANDOS[k][3] || MANDOS[k][3]());
// Disposición completa en píxeles de esta pantalla: {clave: {x, y, w, h, vis}}
function disponeTac(vert = esVert(), W = 0, H = 0, T = CFG.tac, sinMios = false) {
  if (!W) { const b = margenSeguro(); W = innerWidth - b[1] - b[3]; H = innerHeight - b[0] - b[2]; }
  // cada mando conserva su distancia al borde que tiene más cerca: en pantallas cortas no se montan unos sobre otros
  const ancla = (s, R, L, u) => { const f = s / R; return f < .36 ? s * u : f > .64 ? L - (R - s) * u : lerp(.36 * R * u, L - .36 * R * u, (f - .36) / .28); };
  const sg = J.sinGiro && T.dir === 'giro' && !sinMios, S = serieTac(sg ? 'flechas' : T.base, vert), M = sinMios || sg ? {} : T[vert ? 'v' : 'h'], R = vert ? [390, 844] : [844, 390], u = Math.min(1.35, Math.min(W, H) / 390), out = {};
  for (const k in S) { const m = M[k], s = S[k], ind = k in INDIC, z = u * (ind ? 1 : T.tam / 100); let fx = m ? m[0] : ancla(s[0], R[0], W, u) / W; if (!m && T.zur && cambiaLado(k, vert)) fx = 1 - fx; const w = (m ? m[2] : s[2]) * z, h = (m ? m[3] : s[3]) * z; out[k] = { x: clamp(fx * W, w / 2 + 2, W - w / 2 - 2), y: clamp(m ? m[1] * H : ancla(s[1], R[1], H, u), h / 2 + 2, H - h / 2 - 2), w, h, vis: m ? m[4] : s[4], z }; }
  if (!vert) { // posición, tiempos y mapa miden siempre lo mismo: lo demás se acomoda en el hueco que dejan
    const zu = T.zur && !M.fre, bor = (q, l) => q.x + (l ? q.w : -q.w) / 2; if (!M.map) { const a = out.map, m = Math.max(48, Math.min(a.w, bor(out.cam) - 128)); a.w = a.h = m; a.x = 125 + m / 2; } if (!M.rad) { const a = out.rad, y1 = Math.min(out.ers.y - out.ers.h / 2, out.drs.y - out.drs.h / 2) - 3, m = clamp(y1 - 107, 46, a.w); a.w = a.h = m; a.y = 107 + m / 2; a.x = W - m / 2 - 12; } if (!M.neu && !zu) { const a = out.neu, x1 = bor(out.fre) - 3, x0 = bor(out.cua, 1) + 1; if (x1 - x0 > 60 && bor(out.fre) > bor(out.cua, 1)) { const q = Math.min(1, (x1 - x0) / a.w); a.w *= q; a.h *= q; a.x = Math.min(a.x, x1 - a.w / 2); a.x = Math.max(a.x, x0 + a.w / 2); } } if (!M.neu) out.neu.x = Math.max(out.neu.x, bor(out.cua, 1) + out.neu.w / 2 + 1); }
  if (vert && !M.rad) out.rad.y = Math.min(out.rad.y, out.neu.y - out.neu.h / 2 - out.rad.h / 2 - 3);
  if (vert && !M.cua) { // en pantallas cortas, el cuentavueltas se encoge para caber entre el mapa y los pedales
    const a = out.map, b = out.cua, y0 = a.vis ? a.y + a.h / 2 + 4 : 0, y1 = Math.min(...['ers', 'drs', 'cen', 'mano'].filter(k => out[k].vis && ofrecido(k) && Math.abs(out[k].x - b.x) < (out[k].w + b.w) / 2).map(k => out[k].y - out[k].h / 2), out.gas.y - out.gas.h / 2) - 4, q = clamp((y1 - y0) / b.h, .55, 1); b.w *= q; b.h *= q; b.y = clamp(b.y, y0 + b.h / 2, Math.max(y0 + b.h / 2, y1 - b.h / 2)); }
  if (!M.tab) sitioTabla(out, vert, W, H);
  return out;
}
const conTactil = () => CFG.tac.ver === 'si' || CFG.tac.ver !== 'no' && matchMedia('(pointer:coarse)').matches;
const cajaTac = (k, p) => `left:${(p.x - p.w / 2).toFixed(1)}px;top:${(p.y - p.h / 2).toFixed(1)}px;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;font-size:${(MANDOS[k]?.[2] === 'pil' ? clamp(p.h * .41, 11, 19) : clamp(Math.min(p.h * .42, p.w * .27), 11, 34)).toFixed(1)}px`;
function hazMando(k, p) { const e = document.createElement('div'); e.className = `tc tc-${MANDOS[k][2]}`; e.dataset.t = k; e.setAttribute('role', 'button'); e.setAttribute('aria-label', MANDOS[k][0]); e.style.cssText = cajaTac(k, p); e.innerHTML = k === 'vol' ? '<i></i>' : MANDOS[k][1]; return e; }
function colocaTactil() {
  const el = $('hTouch'); if (!el) return; sueltaTodoTac(); J.tactil = conTactil(); document.body.classList.toggle('tactil', !!J.tactil && !!J.T); el.hidden = !J.tactil; el.textContent = ''; TACE.e = {}; for (const k in INDIC) $(INDIC[k][1]).removeAttribute('style'); if (!J.tactil) return; const P = disponeTac(); el.style.setProperty('--op', CFG.tac.opa / 100);
  for (const k in MANDOS) { if (!P[k].vis || !ofrecido(k)) continue; if (k === 'drs' && J.yo && (!J.yo.e.drs || J.caos) || k === 'ers' && J.yo && !J.yo.e.ersKw && !J.caos || (k === 'box' || k === 'lim') && J.T && (!J.T.pit || J.caos)) continue; const e = hazMando(k, P[k]); TACE.e[k] = e; el.append(e); if (k === 'ers' && J.caos && J.yo) { e.lastElementChild.textContent = 'Usar'; e.setAttribute('aria-label', 'Usar el poder'); } }
  colocaTabla(P.tab); for (const k in INDIC) { if (k === 'tab') continue; const p = P[k], e = $(INDIC[k][1]); e.style.cssText = `left:${(p.x - p.w / 2).toFixed(1)}px;top:${(p.y - p.h / 2).toFixed(1)}px;right:auto;bottom:auto;margin:0;transform:none;width:${p.w.toFixed(1)}px;height:${(p.w / INDIC[k][2]).toFixed(1)}px${p.vis ? '' : ';display:none'}`; }
  TACE.giI = null; if (dirTac() === 'giro' && CFG.tac.cal.com.ver) { const g = nodo('div', 'giI'), i = nodo('i'); g.append(i); el.append(g); TACE.giI = i; }
  TACE.k = ''; pintaTactil();
}
const TACE = { e: {}, k: '', p: new Map() }; // botones en pantalla y dedos apoyados
// Estado de DRS y ERS, batería y ocultación con mando conectado
function pintaTactil() {
  const c = J.yo; if (!J.tactil || !c) return; if (J.caos) { const r = TACE.e.ers, l = !!c.ka?.it.length; if (r) { const a = c.ka, k0 = a?.it[0] || (a?.rul > 0 ? CLP[Math.floor(J.caos.t * 13) % CLP.length] : ''), k1 = a?.it[1] || '', q = k0 + k1 + l; if (r._q !== q) { r._q = q; r.classList.toggle('listo', l); r.classList.remove('on'); r.lastElementChild.innerHTML = k0 ? `<span style="color:${PODER[k0][1]};opacity:${l ? 1 : .55}">${svgP(k0, 30)}</span>${k1 ? `<span style="color:${PODER[k1][1]}">${svgP(k1, 17)}</span>` : ''}` : 'Poder'; r.setAttribute('aria-label', l ? `Usar ${PODER[k0][0]}` : 'Sin poder'); } } return; } const d = TACE.e.drs, r = TACE.e.ers, man = !!mandoActivo(), listo = drsPuede(c), b = Math.round(c.bateria * 20), k = [!!c.drs, listo, !!c.ers && c.bateria > 0, b, man, TAC.ers].join(); if (k === TACE.k) return; TACE.k = k;
  if (d) { d.classList.toggle('on', !!c.drs); d.classList.toggle('listo', !c.drs && !!listo); d.setAttribute('aria-pressed', !!c.drs); } if (r) { r.classList.toggle('on', !!TAC.ers || !!c.ers); r.classList.toggle('listo', b > 1); r.setAttribute('aria-pressed', !!TAC.ers); r.firstElementChild.style.height = b * 5 + '%'; } $('hTouch').classList.toggle('conmando', man);
}
const toque = (ms = 9) => { if (CFG.tac.vib) try { navigator.vibrate?.(ms); } catch { } };
// ── Dedos: cada uno se queda con su control; entre pedales o entre flechas se puede deslizar sin levantar ──
const GRUPOS = [['gas', 'fre'], ['izq', 'der']];
function aprietaTac(k, si, e) {
  if (k === 'gas') TAC.g = si ? fuerzaPedal(k, e) : 0; else if (k === 'fre') TAC.f = si ? fuerzaPedal(k, e) : 0; else if (k === 'izq') TAC.iz = +si; else if (k === 'der') TAC.de = +si; else if (k === 'mano') TAC.m = +si; else if (k === 'atras') TAC.at = +si;
  else if (k === 'ers' && J.caos && !CTL.on) { if (si) usaPoder(J.yo); } else if (k === 'ers') { if (CFG.tac.ersT) { if (si) TAC.ers = TAC.ers ? 0 : 1; } else TAC.ers = +si; } else if (k === 'reb') { J.rebT = +si; si ? rebobina() : sueltaRebobina(); } else if (k === 'cen') { if (si) centraGiro(250); } else if (si) accion[k]?.();
  TACE.e[k]?.classList.toggle('pul', !!si); TACE.k = '';
}
function fuerzaPedal(k, e) { if (CFG.tac.ped !== 'prog' || !e || !TACE.e[k]) return 1; const r = TACE.e[k].getBoundingClientRect(); return clamp((r.bottom - e.clientY) / (r.height * .8), .12, 1); }
function mueveVol(e) { const el = TACE.e.vol; if (!el) return; const r = el.getBoundingClientRect(), v = clamp((e.clientX - r.left - r.width / 2) / (r.width * .4), -1, 1); TAC.v = -v || 1e-4; el.firstElementChild.style.transform = `translateX(${v * (r.width - r.height) / 2}px)`; }
function sueltaTac(id) { const q = TACE.p.get(id); if (!q) return; TACE.p.delete(id); if ([...TACE.p.values()].some(x => x.k === q.k)) return; if (q.k === 'vol') { TAC.v = 0; const i = TACE.e.vol?.firstElementChild; if (i) i.style.transform = ''; TACE.e.vol?.classList.remove('pul'); } else aprietaTac(q.k, false); }
function sueltaTodoTac() { for (const id of [...TACE.p.keys()]) sueltaTac(id); Object.assign(TAC, { v: 0, g: 0, f: 0, iz: 0, de: 0, m: 0, at: 0 }); }
function enlazaTactil() {
  const el = $('hTouch');
  el.addEventListener('pointerdown', e => { const t = e.target.closest('.tc'); if (!t) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } const k = t.dataset.t; TACE.p.set(e.pointerId, { k }); if (k === 'vol') { t.classList.add('pul'); mueveVol(e); } else { toque(); aprietaTac(k, true, e); } });
  el.addEventListener('pointermove', e => { const q = TACE.p.get(e.pointerId); if (!q) return; if (q.k === 'vol') return mueveVol(e); const G = GRUPOS.find(g => g.includes(q.k)); if (!G) return; const o = G.find(k => { if (k === q.k || !TACE.e[k]) return false; const r = TACE.e[k].getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; }); if (o) { const a = q.k; q.k = o; if (![...TACE.p.values()].some(x => x.k === a)) aprietaTac(a, false); toque(6); aprietaTac(o, true, e); } else if (CFG.tac.ped === 'prog' && (q.k === 'gas' || q.k === 'fre')) TAC[q.k === 'gas' ? 'g' : 'f'] = fuerzaPedal(q.k, e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => sueltaTac(e.pointerId)); el.addEventListener('contextmenu', e => e.preventDefault());
  let tm = 0; const recoloca = () => { clearTimeout(tm); tm = setTimeout(() => { GIRO.cero = null; if (EDT.on) abreEdTac(); else if (J.T && !J.humanos) colocaTactil(); }, 120); }; addEventListener('resize', recoloca); addEventListener('orientationchange', recoloca); addEventListener('blur', sueltaTodoTac);
}
// ── De los dedos a la entrada común de dirección y pedales ──
function entradaTactil(en) {
  const T = CFG.tac, d = dirTac(); if (d === 'barra' || CTL.on && TAC.v) { if (TAC.v) { en.v = curvaCtl(TAC.v, 0, CFG.ctl.tac.curva); en.anal = en.tac = true; } } else if (d === 'giro' && !mandaMando()) { usaFuente('tac'); pasoGiro(); const g = giroAhora(); if (g) { en.v = curvaCtl(g, 0, CFG.ctl.tac.curva); en.anal = en.tac = true; } }
  if (d === 'flechas' || CTL.on) { const v = (TAC.iz ? 1 : 0) - (TAC.de ? 1 : 0); if (v) en.v = v; if (!en.anal) en.dig = true; } en.g = Math.max(en.g, TAC.g || 0); en.f = Math.max(en.f, TAC.f || 0); if (T.ped === 'prog' && (TAC.g || TAC.f)) en.pedal = true;
  if (T.auto && !en.f && !CTL.on && ['carrera', 'libre', 'quali'].includes(J.fase) && !J.pidePit) en.g = 1; if (TAC.m) en.mano = 1; if (TAC.at) en.atras = true; if (TAC.ers) { if (J.yo && J.yo.bateria <= .005) { if (T.ersT) TAC.ers = 0; } else en.ers = 1; }
}
// ── Editor: arrastrar, cambiar de tamaño, ocultar ──
const EDT = { on: 0, sel: null, hist: [], arr: null };
const oriTac = () => esVert() ? 'v' : 'h';
function abreEdTac() { EDT.on = 1; $('edTac').hidden = false; if (!EDT.hist.length) EDT.sel = null; pintaEdTac(); }
function cierraEdTac() { EDT.on = 0; EDT.hist = []; EDT.sel = null; $('edTac').hidden = true; guarda(); if (J.T && J.yo) colocaTactil(); if (CTL.on) pintaControles(); }
function pintaEdTac() {
  const P = EDT.P = disponeTac(), L = $('edL'); L.textContent = ''; L.style.setProperty('--op', Math.max(.45, CFG.tac.opa / 100)); $('edTac').classList.toggle('vert', esVert()); EDT.e = {};
  for (const k in P) { if (!P[k].vis || !ofrecido(k)) continue; let e; if (k in INDIC) { e = document.createElement('div'); e.className = 'tc tc-ind'; e.dataset.t = k; e.textContent = INDIC[k][0]; e.style.cssText = `left:${P[k].x - P[k].w / 2}px;top:${P[k].y - P[k].h / 2}px;width:${P[k].w}px;height:${P[k].h}px`; } else e = hazMando(k, P[k]); if (k === EDT.sel) e.classList.add('sel'); EDT.e[k] = e; L.append(e); }
  $('edDes').disabled = !EDT.hist.length; $('edNota').textContent = esVert() ? 'Arrastra los botones. Esta es la posición vertical: gira el móvil para ajustar la horizontal.' : 'Arrastra los botones, o esta barra si te tapa alguno. Esta es la posición horizontal: gira el móvil para ajustar la vertical.'; pintaSelTac(); marcaChoques();
}
function pintaSelTac() { const k = EDT.sel, s = k && EDT.P[k]; $('edSel').hidden = !s; $('edNota').hidden = !!s; if (!s) return; $('edNom').textContent = (MANDOS[k] || INDIC[k])[0]; $('edAn').hidden = $('edAl').hidden = k in INDIC; $('edOc').hidden = k === 'pausa'; }
function marcaChoques() { const C = Object.keys(EDT.e).filter(k => k in MANDOS); for (const k of C) { const a = EDT.P[k]; EDT.e[k].classList.toggle('mal', C.some(q => { if (q === k) return false; const b = EDT.P[q], w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2), h = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2); return w > 4 && h > 4 && w * h > .06 * Math.min(a.w * a.h, b.w * b.h); })); } }
const fotoTac = () => { EDT.hist.push(JSON.stringify(CFG.tac[oriTac()])); if (EDT.hist.length > 40) EDT.hist.shift(); };
function fijaTac(k, p) { CFG.tac[oriTac()][k] = [+(p.x / TW()).toFixed(4), +(p.y / TH()).toFixed(4), +(p.w / p.z).toFixed(1), +(p.h / p.z).toFixed(1), p.vis ? 1 : 0]; }
function escalaTac(a, b) { const k = EDT.sel, p = k && EDT.P[k]; if (!p) return; fotoTac(); const mi = k in INDIC ? 50 : 34, w = clamp(p.w / p.z * a, mi, 340), h = clamp(p.h / p.z * b, mi * .7, 260); fijaTac(k, { ...p, w: w * p.z, h: h * p.z }); pintaEdTac(); }
function listaEdTac() { const d = $('edEl'); d.hidden = !d.hidden; if (d.hidden) return; d.textContent = ''; const P = EDT.P; for (const k of [...Object.keys(MANDOS), ...Object.keys(INDIC)]) { if (!ofrecido(k) || k === 'pausa') continue; const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!P[k].vis; i.onchange = () => { fotoTac(); fijaTac(k, { ...EDT.P[k], vis: i.checked }); EDT.sel = i.checked ? k : null; pintaEdTac(); }; l.append(i, ' ' + (MANDOS[k] || INDIC[k])[0]); d.append(l); } }
function enlazaEdTac() {
  const L = $('edL'), Z = $('edTac');
  L.addEventListener('pointerdown', e => { const t = e.target.closest('.tc'); $('edEl').hidden = true; if (!t) { EDT.sel = null; pintaEdTac(); return; } e.preventDefault(); const k = t.dataset.t; if (EDT.sel !== k) { EDT.sel = k; for (const q in EDT.e) EDT.e[q].classList.toggle('sel', q === k); pintaSelTac(); } try { L.setPointerCapture(e.pointerId); } catch { } EDT.arr = { id: e.pointerId, k, x: e.clientX, y: e.clientY, p: { ...EDT.P[k] }, m: 0 }; });
  L.addEventListener('pointermove', e => {
    const a = EDT.arr; if (!a || a.id !== e.pointerId) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.m) { if (Math.hypot(dx, dy) < 5) return; a.m = 1; fotoTac(); Z.classList.add('arrastra'); toque(); } const p = EDT.P[a.k], iman = (v, C) => { let m = 7, r = null; for (const c of C) if (Math.abs(c - v) < m) { m = Math.abs(c - v); r = c; } return r; }; let x = clamp(a.p.x + dx, p.w / 2 + 2, TW() - p.w / 2 - 2), y = clamp(a.p.y + dy, p.h / 2 + 2, TH() - p.h / 2 - 2);
    const O = Object.keys(EDT.e).filter(k => k !== a.k).map(k => EDT.P[k]), gx = iman(x, [TW() / 2, ...O.map(o => o.x)]), gy = iman(y, O.map(o => o.y)); if (gx !== null) x = gx; if (gy !== null) y = gy; $('edGx').hidden = gx === null; $('edGy').hidden = gy === null; if (gx !== null) $('edGx').style.left = gx + 'px'; if (gy !== null) $('edGy').style.top = gy + 'px';
    p.x = x; p.y = y; const s = EDT.e[a.k].style; s.left = x - p.w / 2 + 'px'; s.top = y - p.h / 2 + 'px'; marcaChoques();
  });
  const fin = e => { const a = EDT.arr; if (!a || a.id !== e.pointerId) return; EDT.arr = null; Z.classList.remove('arrastra'); $('edGx').hidden = $('edGy').hidden = true; if (a.m) { fijaTac(a.k, EDT.P[a.k]); guarda(); $('edDes').disabled = false; } }; for (const n of ['pointerup', 'pointercancel']) L.addEventListener(n, fin);
  { const B = $('edBar'); let m = null; B.onpointerdown = e => { if (e.target.closest('button,label,input')) return; try { B.setPointerCapture(e.pointerId); } catch { } const r = B.getBoundingClientRect(); m = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; }; B.onpointermove = e => { if (!m) return; const r = B.getBoundingClientRect(); B.style.left = clamp(e.clientX - m[0], r.width / 2 + 4, innerWidth - r.width / 2 - 4) + 'px'; B.style.top = clamp(e.clientY - m[1], r.height / 2 + 4, innerHeight - r.height / 2 - 4) + 'px'; }; B.onpointerup = B.onpointercancel = () => { m = null; }; }
  $('edOk').onclick = cierraEdTac; $('edDes').onclick = () => { const h = EDT.hist.pop(); if (h) { CFG.tac[oriTac()] = JSON.parse(h); pintaEdTac(); } }; $('edRes').onclick = () => { fotoTac(); CFG.tac[oriTac()] = {}; EDT.sel = null; pintaEdTac(); }; $('edMas').onclick = listaEdTac; $('edEsp').onclick = () => { fotoTac(); for (const k in EDT.P) if (cambiaLado(k, esVert())) fijaTac(k, { ...EDT.P[k], x: innerWidth - EDT.P[k].x }); pintaEdTac(); };
  $('edZm').onclick = () => escalaTac(1.1, 1.1); $('edZn').onclick = () => escalaTac(1 / 1.1, 1 / 1.1); $('edAnM').onclick = () => escalaTac(1.1, 1); $('edAnN').onclick = () => escalaTac(1 / 1.1, 1); $('edAlM').onclick = () => escalaTac(1, 1.1); $('edAlN').onclick = () => escalaTac(1, 1 / 1.1); $('edOc').onclick = () => { fotoTac(); fijaTac(EDT.sel, { ...EDT.P[EDT.sel], vis: 0 }); EDT.sel = null; pintaEdTac(); };
  addEventListener('keydown', e => { if (!EDT.on) return; e.stopImmediatePropagation(); if (e.key === 'Escape') return cierraEdTac(); const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (d && EDT.sel) { e.preventDefault(); const p = EDT.P[EDT.sel]; if (!e.repeat) fotoTac(); fijaTac(EDT.sel, { ...p, x: p.x + d[0], y: p.y + d[1] }); pintaEdTac(); } }, true);
}
// ── Panel de ajustes táctiles ──
function miniTac(base) { const T = { ...CFG.tac, base, ...BASES[base][2] }, P = disponeTac(false, 844, 390, T, true), d = document.createElement('i'); d.className = 'mini'; for (const k of ['vol', 'izq', 'der', 'gas', 'fre', 'drs', 'ers']) { if (!P[k].vis || k === 'vol' && T.dir !== 'barra' || (k === 'izq' || k === 'der') && T.dir !== 'flechas') continue; const p = P[k], s = document.createElement('s'); s.className = 'm-' + k; s.style.cssText = `left:${(p.x - p.w / 2) / 8.44}%;top:${(p.y - p.h / 2) / 3.9}%;width:${p.w / 8.44}%;height:${p.h / 3.9}%`; d.append(s); } if (T.dir === 'giro') { const s = document.createElement('b'); s.textContent = '↺ ↻'; d.append(s); } return d; }
function eligeBase(b) { const T = CFG.tac; T.base = b; Object.assign(T, BASES[b][2]); T.h = {}; T.v = {}; T.ini = 1; J.sinGiro = 0; GIRO.cero = null; activaGiro(); guarda(); if (J.T && J.yo) colocaTactil(); }
function tarjetasBase(el, alElegir) { el.textContent = ''; for (const b in BASES) { const q = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span'); q.className = 'tBase'; q.setAttribute('aria-pressed', CFG.tac.base === b); t.textContent = BASES[b][0]; s.textContent = BASES[b][1]; q.append(miniTac(b), t, s); q.onclick = () => { eligeBase(b); alElegir(b); }; el.append(q); } }
const OPTAC = [
  ['dir', 'Dirección', [['barra', 'Barra deslizante'], ['flechas', 'Flechas'], ['giro', 'Inclinar el móvil']]], ['ped', 'Pedales', [['todo', 'Todo o nada'], ['prog', 'Progresivos: más fuerza cuanto más arriba']]], ['auto', 'Acelerador', [[0, 'Lo piso yo'], [1, 'Acelera solo']]], ['ersT', 'Botón del ERS', [[1, 'Un toque enciende y otro apaga'], [0, 'Mientras lo mantengas pulsado']]],
  ['zur', 'Mano principal', [[0, 'Diestra'], [1, 'Zurda: todo al otro lado']]], ['vib', 'Vibración', [[1, 'Sí, si el móvil lo permite'], [0, 'No']]], ['hor', 'Pantalla al correr', [[0, 'Como tengas el móvil'], [1, 'Completa y en horizontal']]], ['ver', 'Mostrar en pantalla', [['auto', 'Solo en pantallas táctiles'], ['si', 'Siempre'], ['no', 'Nunca']]],
];
function pintaAjustesTac(el) {
  const T = CFG.tac, h = document.createElement('div'); h.className = 'tBases'; tarjetasBase(h, () => pintaControles()); const b = document.createElement('button'); b.className = 'sec oscuro'; b.id = 'cEdTac'; b.textContent = 'Mover y cambiar de tamaño los botones'; b.onclick = abreEdTac; el.append(h); if (T.dir === 'giro') pintaAjustesGiro(el); el.append(b); const g = document.createElement('div'); g.className = 'tOp';
  for (const [k, n, op] of OPTAC) { const l = document.createElement('label'), s = document.createElement('select'); l.append(n, s); for (const [v, t] of op) s.append(new Option(t, v)); s.value = T[k]; s.onchange = () => { T[k] = typeof op[0][0] === 'number' ? +s.value : s.value; if (k === 'dir') { J.sinGiro = 0; activaGiro(true); } guarda(); if (J.T && J.yo) colocaTactil(); pintaControles(); }; g.append(l); } el.append(g);
  for (const [k, n, a, z, p, un] of [['opa', 'Opacidad de los botones', 20, 100, 5, ' %'], ['tam', 'Tamaño de todos los botones', 70, 150, 5, ' %']]) { const l = document.createElement('label'), o = document.createElement('output'), i = document.createElement('input'); l.className = 'desl'; l.append(n, o); Object.assign(i, { type: 'range', min: a, max: z, step: p, value: T[k] }); o.textContent = T[k] + un; i.oninput = () => { T[k] = +i.value; o.textContent = T[k] + un; }; i.onchange = () => { guarda(); if (J.T && J.yo) colocaTactil(); }; l.append(i); el.append(l); }
}
// Banco de pruebas táctil del panel de controles
function pintaPruebaTac() { const d = CTL.disp === 'tac', el = $('cTac'); el.hidden = !d; if (!d) return; el.textContent = ''; const m = CFG.tac.dir; if (m === 'giro') { const p = document.createElement('p'); p.className = 'nota'; p.textContent = J.sinGiro ? 'Este navegador no da acceso al giro del móvil. En carrera saldrán las flechas.' : 'Inclina el móvil: la esfera de arriba y la barra «Volante» deben moverse contigo.'; el.append(p); return; } const pon = (t, f, c) => { const b = document.createElement('div'); b.className = 'cT ' + c; b.innerHTML = t; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } f(e, 1, b); }; b.onpointermove = e => { if (e.buttons) f(e, 1, b); }; b.onpointerup = b.onpointercancel = e => f(e, 0, b); el.append(b); }; if (m === 'flechas') { pon(flechaSvg(-1), (e, s) => { TAC.iz = s; }, 'cTf'); pon(flechaSvg(1), (e, s) => { TAC.de = s; }, 'cTf'); } else pon('<i></i>', (e, s, b) => { const r = b.getBoundingClientRect(), v = clamp((e.clientX - r.left - r.width / 2) / (r.width * .4), -1, 1); TAC.v = s ? -v || 1e-4 : 0; b.firstElementChild.style.transform = s ? `translateX(${v * r.width * .4}px)` : ''; }, 'cTb'); }
// La primera vez en un móvil se pregunta cómo se quiere conducir
function primeraVezTac() { if (!conTactil() || CFG.tac.ini || J.red || J.humanos || mandoActivo()) return null; return new Promise(f => { $('eligeTac').hidden = false; tarjetasBase($('elT'), () => { $('eligeTac').hidden = true; f(); }); $('elT').firstElementChild.focus(); }); }
