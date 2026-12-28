// ───────────────────────── Ajustes gráficos a medida y prueba de rendimiento ─────────────────────────
// Cada ajuste: clave, nombre, valores (o deslizador) y qué se nota al cambiarlo. El peso va de 1 a 3 y dice cuánto suele costar.
const AJUSTES = [
  ['res', 'Resolución', { min: 35, max: 150, paso: 5, un: ' %' }, 3, 'Lo que más se nota en gráficas integradas. Por encima de 100 % solo suaviza los bordes.'],
  ['arb', 'Árboles', { min: 10, max: 180, paso: 10, un: ' %' }, 2],
  ['som', 'Sombras', [[0, 'Sin sombras'], [1, 'Bajas'], [2, 'Medias'], [3, 'Altas'], [4, 'Ultra'], [5, 'Máximas']], 3],
  ['msaa', 'Suavizado de bordes', [[0, 'No'], [2, 'x2'], [4, 'x4']], 3],
  ['humo', 'Humo y polvo', [[.25, 'Mínimo'], [.5, 'Poco'], [1, 'Normal'], [2, 'Bastante'], [4, 'Mucho'], [8, 'Sin recortar']], 2, 'Pesa sobre todo al frenar y al derrapar.'],
  ['env', 'Reflejos del coche', [[0, 'Fijos'], [1, 'En vivo'], [2, 'En vivo y nítidos']], 3],
  ['blur', 'Desenfoque de movimiento', [[0, 'No'], [6, 'Suave'], [8, 'Normal'], [12, 'Fino']], 2],
  ['hierba', 'Hierba', [[0, 'No'], [.4, 'Poca'], [1, 'Normal'], [1.6, 'Mucha'], [2, 'Muchísima']], 2],
  ['publico', 'Público', [[0, 'Escaso'], [.35, 'Poco'], [.5, 'Medio'], [1, 'Lleno']], 1],
  ['lod', 'Detalle de los rivales', [[30, 'Básico'], [45, 'Medio'], [70, 'Alto'], [110, 'Muy alto'], [180, 'Máximo']], 2],
  ['det', 'Detalle del circuito', [[0, 'Básico'], [1, 'Medio'], [2, 'Completo']], 1],
  ['tex', 'Texturas del terreno', [[512, 'Normales'], [1024, 'Finas'], [2048, 'Alta definición']], 1, 'La alta definición incluye los cielos y necesita el juego descargado.'],
  ['aniso', 'Nitidez del suelo a lo lejos', [[1, 'Mínima'], [2, 'Baja'], [4, 'Media'], [8, 'Alta'], [16, 'Máxima']], 1],
  ['bloom', 'Resplandor de las luces', [[0, 'No'], [1, 'Sí']], 1],
  ['din', 'Bajar la resolución si va justo', [[0, 'No'], [1, 'Sí']], 0, 'El juego la reduce solo mientras haga falta.'],
];
const NIV = ['minima', 'baja', 'media', 'alta', 'ultra'], PRU = { r: null };
function abreGraficos() { $('graficos').hidden = false; pintaGraficos(); $('gCerrar').focus(); }
function cierraGraficos() { $('graficos').hidden = true; $('calidad').value = CFG.calidad; }
function ponCalidad(n) { if (n === 'maxima' && !hdListo()) { cierraGraficos(); return abreInstala(); } if (n === 'propia' && !CFG.graf) CFG.graf = ajustesDe(calidadAuto()); CFG.calidad = n; guarda(); $('calidad').value = n; recalidad(); pintaGraficos(); }
const ajustesAhora = () => { const n = calidadAuto(); return n === 'propia' ? { ...ajustesDe('baja'), ...(CFG.graf || {}) } : ajustesDe(n); };
function cambiaAjuste(k, v) { const g = ajustesAhora(); g[k] = v; CFG.graf = g; const foco = document.activeElement?.id; ponCalidad('propia'); if (foco) $(foco)?.focus(); }
function pintaGraficos() {
  const n = calidadAuto(), g = ajustesAhora(); $('gNiv').innerHTML = [['auto', 'Automática'], ...Object.entries(NIVELES).filter(([k]) => k !== 'maxima' || ABIERTA)].map(([k, t]) => `<button data-v="${k}" aria-pressed="${CFG.calidad === k}">${t}</button>`).join('');
  $('gQue').textContent = CFG.calidad === 'propia' ? 'Tus ajustes. Puedes partir de otra calidad: elígela arriba y cambia lo que quieras.' : CFG.calidad === 'auto' ? `Ahora equivale a ${NIVELES[n]}. Si cambias algo, pasa a Personalizada.` : `Así es la calidad ${NIVELES[n]}. Si cambias algo, pasa a Personalizada.`;
  const px = v => `${Math.round(innerWidth * (devicePixelRatio || 1) * v / 100)} × ${Math.round(innerHeight * (devicePixelRatio || 1) * v / 100)}`, el = $('gAj'); el.textContent = '';
  for (const [k, t, op, , ay] of AJUSTES) {
    const l = document.createElement('label'); l.className = 'gFila'; const s = document.createElement('span'); s.textContent = t; l.append(s);
    if (Array.isArray(op)) { const e = document.createElement('select'); e.id = 'g-' + k; const c = op.reduce((a, b) => Math.abs(b[0] - g[k]) < Math.abs(a[0] - g[k]) ? b : a); e.innerHTML = op.map(([v, x]) => `<option value="${v}">${x}</option>`).join(''); e.value = c[0]; if (k === 'tex' && !hdListo()) e.lastElementChild.disabled = true; e.onchange = () => cambiaAjuste(k, +e.value); l.append(e); }
    else { const e = document.createElement('input'), o = document.createElement('output'), tx = v => v + op.un + (k === 'res' ? ` · ${px(v)}` : ''); e.type = 'range'; e.id = 'g-' + k; e.min = op.min; e.max = op.max; e.step = op.paso; e.value = clamp(g[k], op.min, op.max); o.textContent = tx(e.value); e.oninput = () => { o.textContent = tx(e.value); }; e.onchange = () => cambiaAjuste(k, +e.value); l.classList.add('desl'); l.append(o, e); }
    if (ay) { const q = document.createElement('small'); q.textContent = ay; l.append(q); } el.append(l);
  }
  $('gLim').value = CFG.lim || 0; pintaPrueba();
}
// ── Prueba de rendimiento ──
const VERE = { fluida: ['Va fluida', 3], jugable: ['Se juega bien', 2], justa: ['Va justa', 1], no: ['No recomendable', 0] };
function veredicto(m, p, hz) { const o = Math.min(60, hz || 60); return m >= o * .93 && p >= o * .6 ? 'fluida' : m >= o * .6 && p >= o * .4 ? 'jugable' : m >= o * .42 ? 'justa' : 'no'; }
function mejorDe(R) { const L = NIV.filter(k => R[k]?.m); for (const v of ['fluida', 'jugable', 'justa']) { const c = L.filter(k => R[k].v === v); if (c.length) return c[c.length - 1]; } return null; }
function pintaPrueba() {
  const P = LS.lee('prueba', null), R = P?.r || {}, T = $('gTab'), filas = [...NIV, ...(CFG.graf || R.propia ? ['propia'] : [])]; const nu = v => v === undefined ? '–' : String(Math.round(v));
  T.innerHTML = '<thead><tr><th>Calidad</th><th>Promedio</th><th>Al frenar</th><th>Peor momento</th><th>Resultado</th><th></th></tr></thead><tbody>' + filas.map(k => { const q = R[k], vie = k === 'propia' && q && q.g !== JSON.stringify(CFG.graf); return `<tr class="${P?.mejor === k ? 'yo' : ''}"><td>${NIVELES[k]}</td><td>${nu(q?.m)}</td><td>${nu(q?.f)}</td><td>${nu(q?.p)}</td><td>${q ? q.salta ? 'Sin probar: iría más lenta' : vie ? 'Has cambiado los ajustes' : VERE[q.v][0] : 'Sin probar'}</td><td><button class="sec" data-p="${k}">Probar</button></td></tr>`; }).join('') + '</tbody>';
  const m = P?.mejor, q = m && R[m], el = $('gVer'); $('gUsa').hidden = !m || CFG.calidad === m; if (m) $('gUsa').textContent = `Usar ${NIVELES[m]}`;
  el.textContent = !P ? 'Cada calidad se prueba unos segundos en carrera: la salida, una frenada con humo y un tramo rápido. Los números son imágenes por segundo: cuantas más, más fluido; 60 es lo ideal.' : !m ? (Object.values(R).some(x => x.m) ? 'Ahora mismo no es viable jugar con fluidez en este equipo. Prueba Personalizada con la resolución al 40 %, sin sombras, y pon menos rivales. Comprueba también que el navegador usa la tarjeta gráfica.' : '')
    : (q.v === 'fluida' ? `Tu equipo mueve bien el juego. La mejor calidad para ti es ${NIVELES[m]}.` : q.v === 'jugable' ? `Se puede jugar bien, aunque notarás alguna bajada. La mejor calidad para ti es ${NIVELES[m]}.` : `Se puede jugar, pero va justo. Usa ${NIVELES[m]} y pon menos rivales, o baja la resolución en Personalizada.`);
  $('gDonde').textContent = P ? `Medido en ${P.c} con ${P.n} rivales el ${P.d}${P.gpu ? ' · ' + P.gpu : ''}. Tu pantalla llega a ${P.hz} por segundo.` : '';
}
const espera = ms => new Promise(r => setTimeout(r, ms));
// Un fotograma de la prueba: se dibuja una carrera de verdad y se apunta cuánto ha tardado
function pasoPrueba(dt, tr) {
  const G = PRU.toma; if (!G) return; J.t += dt; UNI.uT.value = J.t % 1000; if (G.vacia) { G.L.push(tr); } else { if (G.humo) { const c = J.yo, s = Math.sin(c.psi), k = Math.cos(c.psi), e = c.e; for (let q = 0; q < 4; q++) if (Math.random() < dt * 70) { const zf = q < 2 ? e.a : -e.b, xl = (q & 1 ? -1 : 1) * e.via / 2; J.F.humo(c.x + s * zf + k * xl, c.y + .15, c.z + k * zf - s * xl, s * c.u * .28 + Math.random() - .5, .5 + Math.random() * .8, k * c.u * .28 + Math.random() - .5, .5, 3.6, .9 + Math.random() * 1.1, .86, .87, .9, .3); } } cuadro(dt); if (G.n++ > 3) G.L.push(tr); }
  const a = performance.now(); G.t0 ??= a; const pas = a - G.t0; if (a - (G.tT || 0) > 300 && !G.vacia && G.L.length) { G.tT = a; const u = G.L.slice(-20); $('pruT').textContent = `${G.txt} · ${Math.round(1000 * u.length / u.reduce((x, y) => x + y))} por segundo`; }
  if (PRU.para || pas > G.ms || pas > 1600 && !G.vacia && G.L.length < 14 && G.L.length > 3) { PRU.toma = null; G.fin(G.L); }
}
const toma = (ms, txt, o = {}) => new Promise(fin => { PRU.toma = { ms, txt, L: [], n: 0, fin, ...o }; });
async function adelantaHasta(cond, seg) { for (let i = 0; i < seg * 60; i++) { J.t += 1 / 60; simula(1 / 60); if (cond()) return true; if (i % 240 === 239) { await espera(0); if (PRU.para) return false; } } return false; }
const mediaDe = L => L.length ? 1000 * L.length / L.reduce((a, b) => a + b) : 0, peorDe = L => { const s = [...L].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(L.length * .04))); return mediaDe(s); };
async function pruebaUna(q, i, n) {
  CFG.calidad = q; recalidad(); $('pruT').textContent = `Preparando ${NIVELES[q]} (${i} de ${n})`; await prepararCarrera(); PRU.toma = null; J.estado = 'prueba'; const t = `${NIVELES[q]} (${i} de ${n})`; radio(null); J.fase = 'carrera'; J.tFase = J.tCar = 0; J.fund = 0; J.coches.forEach(c => { if (c.marcha === 0) c.marcha = 1; }); conduceIA(); if (PRU.para) return null;
  const S = await toma(2800, t + ', salida'); if (PRU.para) return null;
  await adelantaHasta(() => J.t > 0 && J.tCar > 14 && J.yo.freno > .35 && J.yo.u > 28, 70); if (PRU.para) return null; J.corte = true; const F = await toma(3200, t + ', frenada', { humo: 1 }); if (PRU.para) return null;
  await adelantaHasta(() => J.yo.gas > .9 && J.yo.u > 35 && J.yo.freno < .05, 30); if (PRU.para) return null; J.corte = true; const V = await toma(2600, t + ', tramo rápido'); if (PRU.para) return null;
  const T = [...S, ...F, ...V], m = mediaDe(T), p = peorDe(T); return { m, f: mediaDe(F), p, v: veredicto(m, p, PRU.hz) };
}
async function correPrueba(L) { if (enOtraSala(() => correPrueba(L))) return;
  if (J.prueba || J.estado !== 'menu') return; if (RED.sala) { $('gVer').textContent = 'Sal primero de la sala en línea para hacer la prueba.'; return; }
  const todas = L.length > 1, v = LS.lee('prueba', null), copia = structuredClone(CFG), res = { ...(v?.r || {}) }; J.prueba = 1; PRU.para = 0; PRU.msg = ''; $('graficos').hidden = true; $('prueba').hidden = false; $('pruT').textContent = 'Midiendo tu pantalla'; const son = SON.on; SON.on = false; if (SON.master) SON.master.gain.value = 0;
  try {
    J.estado = 'prueba'; const Z = (await toma(500, '', { vacia: 1 })).slice(2).sort((a, b) => a - b); const med = Z[Z.length >> 1] || 16.7; PRU.hz = Math.round(1000 / med); for (const h of [30, 50, 60, 75, 90, 100, 120, 144, 165, 240]) if (Math.abs(PRU.hz - h) < h * .06) PRU.hz = h; PRU.hz = Math.max(30, PRU.hz);
    Object.assign(CFG, { modo: 'carrera', clasif: 0, averias: 0, obligatoria: 0, radio: 0, dano: 0, fis: 'std', camp: null, vueltas: Math.max(3, copia.vueltas), salida: 'medio', fps: 0 }); if (todas) for (const k of NIV) delete res[k];
    for (let i = 0; i < L.length; i++) { const q = L[i], r = await pruebaUna(q, i + 1, L.length); if (!r) break; if (q === 'propia') r.g = JSON.stringify(copia.graf); res[q] = r; if (todas && (r.v === 'justa' || r.v === 'no')) { for (const k of L.slice(i + 1)) res[k] = { salta: 1 }; break; } }
  } catch (e) { console.error(e); PRU.msg = 'La prueba ha fallado: ' + e.message; }
  PRU.toma = null; J.vuelveA = 'carrera'; J.iaYo = null; for (const k of Object.keys(CFG)) if (!(k in copia)) delete CFG[k]; Object.assign(CFG, copia); await alMenu(); J.prueba = 0; SON.on = son; if (SON.master) SON.master.gain.value = son ? SON.vol : 0;
  if (Object.values(res).some(x => x.m) && !(PRU.para && todas)) LS.pon('prueba', { r: res, mejor: mejorDe(res), hz: PRU.hz, c: circuitoDe(CFG.circuito).name, n: CFG.rivales, d: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }), gpu: M3.gpu === 'ninguna' ? '' : M3.gpu || '' });
  recalidad(); $('prueba').hidden = true; abreGraficos(); if (PRU.para || PRU.msg) $('gVer').textContent = PRU.msg || 'Prueba cancelada. No se ha guardado nada.';
}
function paraPrueba(m) { if (!J.prueba) return; PRU.para = 1; PRU.msg = m || ''; $('pruT').textContent = 'Cancelando…'; }
function enlazaGraficos() {
  $('btnGraf').onclick = abreGraficos; $('gCerrar').onclick = cierraGraficos; $('gNiv').onclick = e => { if (e.target.dataset.v) ponCalidad(e.target.dataset.v); }; $('gLim').onchange = e => { CFG.lim = +e.target.value; guarda(); }; $('gUsa').onclick = () => { const m = LS.lee('prueba', null)?.mejor; if (m) ponCalidad(m); };
  $('gTodas').onclick = () => correPrueba([...NIV]); $('gTab').onclick = e => { const k = e.target.dataset.p; if (k) correPrueba([k]); }; $('pruX').onclick = () => paraPrueba(); addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (J.prueba) { e.stopImmediatePropagation(); paraPrueba(); } else if (!$('graficos').hidden) cierraGraficos(); }, true);
  addEventListener('visibilitychange', () => { if (document.hidden) paraPrueba('La prueba se ha parado porque has cambiado de pestaña. Déjala a la vista hasta que acabe.'); });
}
