// ───────────────────────── Resistencia: carreras largas a relevos ─────────────────────────
// Se corre por minutos y con los días que haga falta: el depósito y los neumáticos se ajustan para que haya que parar varias veces. En cada parada decides si sigues tú o se sube tu
// compañero, que conduce con la misma IA que los rivales mientras tú miras, a la velocidad que quieras. Los dos tenéis que cumplir un mínimo al volante. Los rivales también se relevan
CFG.resis = 0; CFG.resM ??= 20; CFG.resA ??= 'anochecer'; CFG.resC ??= ''; const RESM = { 10: 1, 20: 2, 40: 3, 60: 4, 120: 7 }, MINP = .2, resis = () => !!CFG.resis;
const RELEVOS = ['Aldana', 'Berger', 'Salas', 'Weiss', 'Moretti', 'Ishida', 'Larsen', 'Quiroga', 'Hagen', 'Dumont', 'Nyberg', 'Ricci', 'Tanaka', 'Varga', 'Roldán', 'Eriksen', 'Fonseca', 'Kovac', 'Linares', 'Baker', 'Santoro', 'Vogel', 'Prieto', 'Halvorsen'];
const nomComp = () => limpiaT(CFG.resC, 14) || RELEVOS[(CFG.piloto || 'x').length * 5 % RELEVOS.length];
function montaResis() { const F = { modo: 'carrera', ambiente: CFG.resA, desgaste: 'real', averias: 1, obligatoria: 0 }; CFG.previo ??= {}; for (const k in F) CFG.previo[k] ??= CFG[k]; Object.assign(CFG, F); CFG.resis = 1; CFG.resV = 1; }
const vueltasResis = t => clamp(Math.round(CFG.resM * 60 / (t * 1.04)), 4, 240);
// Un depósito y un juego de gomas duran lo justo para las paradas que toca hacer
const multResis = km => AUTON / 1.16 / Math.max(.5, km * J.vTot / ((RESM[CFG.resM] || 2) + .62));
function iniciaResis() {
  J.res = null; $('resP').hidden = $('hRes').hidden = true; document.documentElement.classList.remove('relevo'); if (!resis() || !J.carr) return; const L = J.coches, yo = J.yo; J.res = { q: 0, t: [0, 0], d0: 0, vel: 1, n: 0, av: 0, sube: 0, com: nomComp(), sig: null }; const N = RELEVOS.filter(n => n !== J.res.com && !L.some(c => c.nombre === n)); let k = 0; for (const c of L) { c.pil = 0; c.par = null; if (c === yo || c.g || c.hum) continue; c.par = [c.nombre, N[k++ % N.length]]; }
  const M = L.filter(c => !c.yo && c.mg).map(c => c.mg); J.pIA = J.hacePerfil(M.length ? M.reduce((a, b) => a + b, 0) / M.length : .94, 0);
}
const minuT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, totRes = () => J.res.t[0] + J.res.t[1], quedaRes = () => Math.max(0, J.vTot * J.T.L - J.yo.prog) / J.T.L * (J.yo.mejor < 1e4 ? J.yo.mejor * 1.03 : J.perfilYo.tiempo * 1.06);
const faltaRes = w => Math.max(0, MINP * (totRes() + quedaRes()) - J.res.t[w]);
// Paradas que le quedan al compañero, repartidas
function planRes(c) { const V = J.vTot - c.vuelta - 1, n = Math.max(0, Math.ceil(V / Math.max(1, vueltasComb({ ...c, comb: 1 })) - .06) - 1); c.plan = Array.from({ length: n }, (_, i) => clamp(Math.round(c.vuelta + 1 + V * (i + 1) / (n + 1)), 1, J.vTot - 1)); }
// Al parar: la pregunta. Al salir: el cambio
function paradaResis(c) {
  const R = J.res; if (!R) return; if (c !== J.yo) { if (c.par && J.vTot - c.vuelta > 2) { c.parada.rel = 1; c.parada.dur = Math.max(c.parada.dur, 9.5 + Math.random() * 2.5); } return; }
  R.vel = 1; R.sig = faltaRes(1 - R.q) > 0 ? 1 - R.q : R.q; c.parada.dur = Math.max(c.parada.dur, 8); c.parada.t0 = R.sig !== R.q ? 0 : -1; pintaRes(1);
}
function eligeRes(w) { const R = J.res, p = J.yo.parada; if (!R || !p) return; R.sig = w; if (w !== R.q) { p.dur = Math.max(p.dur, Math.min(p.t + 7, 16)); } pintaRes(1); }
function salidaResis(c) {
  const R = J.res; if (!R) return; if (c !== J.yo) { if (c.parada?.rel || c._rel) { c.pil ^= 1; c.nombre = c.par[c.pil]; c._sig = null; } return; } const w = R.sig ?? R.q; R.sig = null; if (w === R.q) { if (R.q) planRes(c); pintaRes(1); return; }
  R.q = w; R.n++; R.d0 = totRes(); if (w) { J.iaPit = null; J.pidePit = false; if (!J.iaYo) conduceIA(); c.ia.pit = 4; c.ia.box = c.box; c.marcha = 1; planRes(c); radio(`${R.com} al volante. Puedes acelerar la carrera mientras descansas.`); actPitUI(); } else { R.sube = 1; radio('Te toca. El coche es tuyo al salir de boxes.'); } pintaRes(1);
}
function pasoResis(dt) {
  const R = J.res, yo = J.yo; if (!R || !yo) return; const corre = J.fase === 'carrera' && !yo.fuera && !yo.fin; if (corre) { const d = J.tCar - (R.tc ?? J.tCar); if (d > 0 && d < 60) R.t = R.q ? [R.t[0], R.t[1] + d] : [R.t[0] + d, R.t[1]]; } R.tc = J.tCar;
  if (corre && !yo.parada) { if (R.q && !J.iaYo && !J.iaPit && !yo.enPit) { conduceIA(); planRes(yo); } if (R.sube && J.iaYo && !yo.enPit && !(yo.ia?.pit > 0)) { R.sube = 0; R.vel = 1; conduceIA(); mensaje('Conduces tú', `${R.com} descansa`, 2); pitido(880, .12, .12); actPitUI(); pintaRes(1); } }
  if (yo.fin || yo.fuera) R.vel = 1; if ((R.tp = (R.tp || 0) - dt) < 0) { R.tp = .25; pintaRes(); if (corre) avisosRes(); }
}
function avisosRes() {
  const R = J.res; if (R.q === 0 && !(R.av & 1) && faltaRes(1) > quedaRes() * .7) { R.av |= 1; radio(`Llevas mucho rato al volante. En la próxima parada tiene que subirse ${R.com}.`); }
  if (R.q === 1 && !(R.av & 2) && faltaRes(0) > quedaRes() * .8) { R.av |= 2; radio('Súbete en la próxima parada o no llegarás al mínimo de conducción.'); }
}
function finResis(c) { const R = J.res; if (!R || c !== J.yo) return; const T = totRes(); for (const w of [0, 1]) if (R.t[w] < MINP * T - 5) { sanciona(c, 30, w ? `${R.com} no ha cumplido el mínimo al volante` : 'No has cumplido el mínimo al volante'); break; } }
function tablaResis() { for (const c of J.coches) if (c.par) { c.nombre = c.par[c.pil || 0]; c._sig = null; } } // al rebobinar o recuperar una carrera
const nombreRes = c => J.res ? c === J.yo ? `${c.nombre} / ${J.res.com}` : c.par ? c.par.join(' / ') : c.nombre : c.nombre;
// ── En pantalla: quién conduce y, si no eres tú, los mandos para mirar ──
function pintaRes(ya) {
  const R = J.res, el = $('resP'), h = $('hRes'); if (!R) { el.hidden = h.hidden = true; return; } const p = J.yo.parada, viendo = R.q === 1 && !R.sube && J.fase === 'carrera' && !J.yo.fin && !J.yo.fuera, ver = J.fase === 'carrera' && (p || viendo) && J.estado === 'carrera' && !ESP.on; document.documentElement.classList.toggle('relevo', !!ver); h.hidden = !['carrera', 'forma'].includes(J.fase);
  const tx = `${R.q ? R.com : 'Tú'} · ${minuT(R.t[R.q])}`, mal = faltaRes(1 - R.q) > 0; if (h._t !== tx) { h._t = tx; h.textContent = tx; } h.classList.toggle('mal', mal && quedaRes() < faltaRes(1 - R.q) * 1.6); if (el.hidden === ver) { el.hidden = !ver; MU.tc = 0; ya = 1; } if (!ver) return; const k = p ? 'p' + R.sig + R.q : 'v' + R.vel + J.pidePit + (J.yo.ia?.pit || 0); if (!ya && el._k === k) { const s = el.querySelector('small'); if (s) s.textContent = subRes(p); return; } el._k = k; const f = document.activeElement?.closest?.('#resP') && document.activeElement.dataset.f; el.textContent = '';
  if (p) mete(el, UI('b', '¿Quién sale?'), UI('small', subRes(p)), UI('div', [[0, 'Conduzco yo'], [1, R.com]].map(([w, t]) => UI('button', { type: 'button', 'data-f': 'q' + w, 'aria-pressed': String(R.sig === w), onclick: () => eligeRes(w) }, t)), pau()));
  else mete(el, UI('b', `Conduce ${R.com}`), UI('small', subRes()), UI('div', [1, 2, 4, 8].map(v => UI('button', { type: 'button', 'data-f': 'v' + v, 'aria-pressed': String(R.vel === v), 'aria-label': `Velocidad ${v}`, onclick: () => { R.vel = v; pintaRes(1); } }, '×' + v)), UI('button.box', { type: 'button', 'data-f': 'b', 'aria-pressed': String(!!(J.yo.ia?.pit)), onclick: () => { const i = J.yo.ia; if (!i || i.pit > 1) return; i.pit = i.pit ? 0 : 1; pintaRes(1); } }, J.yo.ia?.pit ? 'Entra en boxes' : 'Que pare y me subo'), UI('button', { type: 'button', 'data-f': 'c', onclick: () => { J.camM = (J.camM + 1) % CAMS.length; J.corte = true; } }, 'Cámara'), pau()));
  if (f) el.querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true });
}
const pau = () => UI('button', { type: 'button', 'data-f': 'p', onclick: () => $('bPau').click() }, 'Pausa'); const subRes = p => { const R = J.res, a = faltaRes(0), b = faltaRes(1), t = a > 5 ? `Te faltan ${minuT(a)} al volante para el mínimo` : b > 5 ? `A ${R.com} le faltan ${minuT(b)} para el mínimo` : 'Los dos habéis cumplido el mínimo'; return p ? t : `Vas ${J.pos.indexOf(J.yo) + 1}.º · ${t}`; };
function enlazaResis() {
  $('hud').append(UI('div', { id: 'resP', role: 'group', 'aria-label': 'Relevos', hidden: true })); $('hPos').insertBefore(UI('p', { id: 'hRes', hidden: true }), $('hOjo')); const s = $('resM'), a = $('resA'), c = $('resC'); for (const m of Object.keys(RESM)) s.append(new Option({ 10: '10 minutos', 20: '20 minutos', 40: '40 minutos', 60: 'Una hora', 120: 'Dos horas' }[m], m)); for (const k of ['anochecer', 'ciclo', 'amanecer', 'dia', 'noche', 'cambiante']) a.append(new Option(AMBIENTES[k].nombre, k));
  s.value = CFG.resM; a.value = CFG.resA; c.value = CFG.resC; c.placeholder = nomComp(); const nota = () => { const n = RESM[CFG.resM]; $('resN').textContent = n === 1 ? 'Una parada como poco. Cada piloto tiene que conducir al menos el 20 % de la carrera.' : `${n} paradas como poco. Cada piloto tiene que conducir al menos el 20 % de la carrera.`; pintaCartel(); }; nota(); s.onchange = () => { CFG.resM = +s.value; guarda(); nota(); }; a.onchange = () => { CFG.resA = a.value; guarda(); pintaCartel(); }; c.oninput = () => { CFG.resC = limpiaT(c.value, 14); guarda(); };
}
