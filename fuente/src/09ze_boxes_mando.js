// ───────────────────────── Boxes con el mando: pedir la parada y elegir neumáticos, combustible y reparación con la cruceta ─────────────────────────
// Mientras el panel está abierto se queda con la cruceta, el botón de marcar y el de volver; todo lo demás (dirección, pedales, marchas) sigue siendo para conducir.
const PITG = { n: 0 }; // cambia al pasar por la pausa o un menú: lo que ya venías pulsando no cuenta
const PITD = { 12: 'u', 13: 'd', 14: 'l', 15: 'r' }, pitM = () => J.pm ??= { on: 0, i: 0, b: [], t: 0, tapa: new Set(), tipo: 'xbox', ia: 0, cerca: 0, rep: 0 };
const pitVe = c => !!(c && J.T?.pit && !J.q && (J.pidePit || J.iaPit && c.ia?.pit < 3 || J.guia) && !c.parada);
// Los botones de marcar y volver son A y B, salvo que los uses para acelerar, frenar o cambiar de marcha
function pitBot() { const B = CFG.ctl.botones, u = new Set([B.gas, B.fre, ...(ayu().auto ? [] : [B.sube, B.baja])]), S = [0, 1, 2, 3].filter(n => !u.has('b' + n)), ok = S[0] ?? 0; return { ok, no: S.includes(1) && ok !== 1 ? 1 : S.find(n => n !== ok) ?? 1, dir: [12, 13, 14, 15].filter(n => !u.has('b' + n)) }; }
function opcPit(c) {
  const o = J.orden, act = o.comp === 'auto' ? ordenJugador(c).comp : o.comp, L = [...'BMDIL'].map(k => ({ f: 0, k, t: COMP[k].n, si: k === act, go: () => { o.comp = k; } }));
  if (J.mult) L.push({ f: 1, id: 'pitComb', t: `${c.e.par === 'electrico' ? 'Batería' : 'Combustible'}: ${['no§', 'justo§', 'lleno§'][o.comb]}`, go: () => { o.comb = (o.comb + 1) % 3; } }); L.push({ f: 1, id: 'pitRep', t: `Reparar: ${o.rep ? 'sí' : 'no'}`, go: () => { o.rep ^= 1; } });
  L.push({ f: 2, id: 'pitOk', t: 'Listo', go: cierraPit }); if (J.pidePit && !J.iaPit) L.push({ f: 2, id: 'pitNo', t: 'No parar', go: () => { cierraPit(); pidePit(); } }); return L;
}
function abrePit() { const m = pitM(), L = opcPit(J.yo); m.on = 1; m.i = Math.max(0, L.findIndex(x => x.si)); m.rep = 0; actPitUI(); }
function cierraPit() { pitM().on = 0; actPitUI(); }
// El botón de boxes del mando: pide la parada y abre el panel; si ya está pedida, abre o cierra el panel
function boxMando() { const m = pitM(); if (J.q) return pidePit(); if (m.on) return cierraPit(); if (pitVe(J.yo)) return abrePit(); pidePit(); if (J.pidePit) abrePit(); }
function muevePit(d) {
  const m = pitM(), L = opcPit(J.yo), a = L[m.i] || L[0]; if (d === 'l' || d === 'r') m.i = mod(m.i + (d === 'r' ? 1 : -1), L.length); else { const f = a.f + (d === 'd' ? 1 : -1), O = L.filter(x => x.f === a.f), D = L.filter(x => x.f === f); if (!D.length) return; m.i = f === 0 ? Math.max(0, L.findIndex(x => x.si)) : L.indexOf(D[Math.round(O.indexOf(a) / Math.max(1, O.length - 1) * (D.length - 1))]); } pitido?.(760, .018, .03); actPitUI();
}
function marcaPit() { const m = pitM(), L = opcPit(J.yo), x = L[m.i] || L[0]; pitido?.(980, .03, .04); x.go(); m.i = Math.min(m.i, opcPit(J.yo).length - 1); actPitUI(); }
function mandoPit(p) { // en cada lectura del mando, antes que nada
  const m = pitM(), c = J.yo, t = performance.now(), v = p.buttons.map(b => b.pressed), an = m.g !== PITG.n ? v : m.b, dt = Math.min(.1, (t - m.t) / 1000), ed = n => v[n] && !an[n]; m.t = t; m.b = v; m.g = PITG.n; if (MU.on && MU.capa || J.estado !== 'carrera' || POD.on) return; m.tipo = tipoMando(p);
  if (m.on && !pitVe(c)) { m.on = 0; actPitUI(); }
  // el coche entra solo: es el momento de elegir, así que el panel se abre
  if (J.iaPit && c.ia?.pit < 3 && c.ia.box >= 0 && !J.q) { if (!m.ia) { m.ia = 1; if (!m.on && (MU.on || nJug() > 1)) abrePit(); } } else if (!J.iaPit) m.ia = 0;
  // sin ayuda de boxes, al llegar a la entrada se cierra y la cruceta vuelve a ser el limitador
  if (!ayu().box && !J.iaPit && pitVe(c)) { const z = !!J.guia || Math.abs(distEntrada(c)) < 170; if (z && !m.cerca && m.on) cierraPit(); m.cerca = z; }
  if (!m.on && !m.tapa.size) return; const k = pitBot(); if (m.on) { const d = k.dir.find(n => v[n]); if (d === undefined) m.rep = 0; else if (ed(d)) { m.rep = .38; muevePit(PITD[d]); } else if (m.rep > 0 && (m.rep -= dt) <= 0) { m.rep = .14; muevePit(PITD[d]); } if (ed(k.ok)) marcaPit(); else if (ed(k.no)) cierraPit(); }
  m.tapa = new Set([...(m.on ? [...k.dir, k.ok, k.no] : []), ...[...m.tapa].filter(n => v[n])]); // un botón no vuelve a conducir hasta que lo sueltas
}
// Cuando no conduces tú (entrada a boxes, parada, IA al volante) el mando sigue sirviendo para la pausa, la cámara y el panel
function mandoPasivo() {
  if (MURO.on || POD.on || J.q?.gar || J.estado !== 'carrera') return; const v = nJug() > 1, d = v && J.jug[J.jk].d, p = v ? d?.[0] === 'm' ? listaMandos().find(([i]) => i === +d[1])?.[1] : null : mandoActivo(); if (!p) return; mandoPit(p); const B = CFG.ctl.botones, S = v ? ['pausa', 'cam', 'box'] : ['pausa', 'cam', 'box', 'reb', 'linea', 'retro', 'hud', 'son', 'mapa'], capa = MU.on && MU.capa; J.pb ??= {};
  for (const a in B) { if (!B[a]) continue; const q = leeEnlace(p, B[a]) > .5, ya = J.pb[a]; J.pb[a] = q; if (q && !ya && !capa && S.includes(a)) { a === 'box' ? boxMando() : accion[a](); if (J.estado !== 'carrera') return; } }
}
// ── Qué botón es cada cosa, con los dibujos de tu mando ──
const GLI2 = { xbox: ['LB', 'RB', 'LT', 'RT', '⧉', '☰', 'LS', 'RS'], ps: ['L1', 'R1', 'L2', 'R2', 'Share', '☰', 'L3', 'R3'], nin: ['L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS'] };
const glifoB = (n, t = MU.tipo) => n < 4 ? GLI[t][n] : n < 12 ? GLI2[t][n - 4] : '↑↓←→'[n - 12] || '', glifoA = (a, t) => { const q = CFG.ctl.botones[a]; return q?.[0] === 'b' ? glifoB(+q.slice(1), t) : ''; };
function pintaBotM() { const si = MU.on && nJug() < 2; for (const [id, a] of [['bCam', 'cam'], ['bRep', 'rep'], ['bBox', 'box'], ['bReb', 'reb'], ['bPau', 'pausa']]) { const g = si ? glifoA(a) : '', e = $(id); if ((e.dataset.b || '') !== g) { if (g) e.dataset.b = g; else delete e.dataset.b; } } }
function pintaPitM(el, c) { // la parte del panel que solo existe con mando
  const m = pitM(), con = !!MU.on && nJug() < 2, L = m.on ? opcPit(c) : [], f = L[m.i], k = pitBot(), g = (n, t) => `<i>${n}</i>${t}`; el.classList.toggle('man', con); el.classList.toggle('pleg', !!J.q || con && !m.on); $('pitMan').hidden = !m.on; $('pitNo').hidden = !L.some(x => x.id === 'pitNo'); [...$('pitComp').children].forEach((q, i) => q.classList.toggle('pf', !!f && f.k === 'BMDIL'[i])); for (const id of ['pitComb', 'pitRep', 'pitOk', 'pitNo']) $(id).classList.toggle('pf', f?.id === id); $('pitComb').disabled = !J.mult;
  const o = J.orden, h = !con || J.q ? '' : m.on ? g(k.dir.length > 3 ? '✥' : k.dir.map(n => glifoB(n)).join(''), 'Moverte') + g(glifoB(k.ok), f?.f === 2 ? 'Pulsar' : 'Marcar') + g(glifoB(k.no), 'Listo') : `<b>${COMP[ordenJugador(c).comp]?.n || 'Sin cambio'}${J.mult ? ` · ${c.e.par === 'electrico' ? 'batería' : 'combustible'} ${['no§', 'justo§', 'lleno§'][o.comb]}` : ''} · reparar ${o.rep ? 'sí' : 'no'}</b>${glifoA('box') ? g(glifoA('box'), 'Cambiar') : ''}${!ayu().box && !J.iaPit && glifoA('lim') ? g(glifoA('lim'), 'Limitador') : ''}`, a = $('pitAyu'); if (a._h !== h) { a._h = h; a.innerHTML = h; a.hidden = !h; }
}
// En el móvil el panel es una tira fina: dice lo que vas a montar y a cuánto queda la entrada. Al tocarla salen las opciones en una sola fila,
// y se recogen solas a los pocos segundos, al elegir neumático o al llegar a la calle de boxes, para que se vea la pista
const PITT = { hasta: 0, vio: 0, k: '' };
const pitCorto = (k, o, c) => `<i style="border-color:${COMP[k].col}"></i>${COMP[k].c || COMP[k].n}${J.mult ? `<em>${c.e.par === 'electrico' ? 'Batería' : 'Comb.'} ${['no§', 'justo§', 'lleno§'][o.comb]}</em>` : ''}${o.rep ? '<em>Reparar</em>' : ''}`;
function pintaPitTac(el, c) {
  const con = !!MU.on && nJug() < 2, t = tablaMin(), r = $('pitRes'); el.classList.toggle('fina', t); if (!t) { r.hidden = true; el.classList.remove('abre'); PITT.vio = 0; return; } const ya = performance.now(), nueva = !PITT.vio || ya - PITT.vio > 1500; PITT.vio = ya; if (nueva) PITT.hasta = J.pidePit && !J.iaPit ? ya + 6000 : 0; if (J.guia && !J.iaPit) PITT.hasta = 0;
  const a = con ? !!pitM().on : ya < PITT.hasta, gl = con ? glifoA('box') : '', o = J.orden, act = o.comp === 'auto' ? ordenJugador(c).comp : o.comp, h = pitCorto(COMP[act] ? act : 'M', o, c) + (a ? '' : `<b>${gl || '▾'}</b>`); el.classList.toggle('abre', a); r.hidden = a; if (r._h !== h) { r._h = h; r.innerHTML = h; r.setAttribute('aria-label', 'Cambiar neumáticos, combustible o reparación'); }
  if (!J.guia) $('pitTit').textContent = 'Boxes'; if (J.mult) $('pitComb').textContent = `${c.e.par === 'electrico' ? 'Batería' : 'Comb.'}: ${['no§', 'justo§', 'lleno§'][o.comb]}`;
}
function enlazaPitTac() { $('pitRes').onclick = e => { e.stopPropagation(); PITT.hasta = performance.now() + 7000; actPitUI(); }; $('hPit').addEventListener('click', e => { if (!$('hPit').classList.contains('abre') || e.target.id === 'pitRes') return; const b = e.target.closest('button'); PITT.hasta = performance.now() + (b?.parentElement.id === 'pitComp' ? 1100 : b ? 4000 : 0); setTimeout(actPitUI, 0); }); }
// En pantalla partida, el mismo panel dibujado en la ventana de cada jugador
function panelPitV(g, w, y, s) {
  const c = J.yo, m = pitM(), L = opcPit(c), k = pitBot(), W = 330 * s, x0 = w / 2 - W / 2, F = [0, 1, 2].map(f => L.filter(x => x.f === f)), foco = (x, yy, a, h) => { g.strokeStyle = '#fff'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(x - 3 * s, yy - 3 * s, a + 6 * s, h + 6 * s, 6 * s); g.stroke(); }; g.fillStyle = 'rgba(20,22,25,.86)'; g.beginPath(); g.roundRect(x0 - 10 * s, y, W + 20 * s, 138 * s, 6 * s); g.fill();
  const H = [40, 26, 26]; let yy = y + 10 * s; F.forEach((R, f) => { const n = R.length, a = (W - (n - 1) * 6 * s) / n, h = H[f] * s; R.forEach((q, i) => { const x = x0 + i * (a + 6 * s); g.fillStyle = q.si ? '#f6f6f3' : '#33373d'; g.beginPath(); g.roundRect(x, yy, a, h, 4 * s); g.fill(); g.textAlign = 'center'; g.fillStyle = q.si ? '#16181b' : '#fff'; if (!f) { g.strokeStyle = COMP[q.k].col; g.lineWidth = 4 * s; g.beginPath(); g.arc(x + a / 2, yy + 13 * s, 7 * s, 0, TAU); g.fillStyle = '#111'; g.fill(); if (q.si) { g.save(); g.strokeStyle = '#16181b'; g.lineWidth = 7 * s; g.stroke(); g.restore(); } g.stroke(); g.fillStyle = q.si ? '#16181b' : '#fff'; g.font = `600 ${12.5 * s}px ${BC}`; g.fillText((COMP[q.k].c || q.t), x + a / 2, yy + 34 * s); } else { g.font = `600 ${15 * s}px ${BC}`; g.fillText(q.t, x + a / 2, yy + 18 * s); } if (q === L[m.i]) foco(x, yy, a, h); }); yy += h + 7 * s; }); g.textAlign = 'center'; g.font = `600 ${13 * s}px ${BC}`; g.fillStyle = '#d5d7d8'; g.fillText(`Cruceta: moverte · ${glifoB(k.ok, m.tipo)} marcar · ${glifoB(k.no, m.tipo)} listo`, w / 2, yy + 9 * s);
}
