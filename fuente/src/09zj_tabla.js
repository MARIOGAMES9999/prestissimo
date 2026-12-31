// ───────────────────────── Clasificación durante la carrera ─────────────────────────
// En pantallas grandes, ocho filas con el nombre completo. En el móvil, una versión reducida: puesto, tres letras y diferencia en segundos
// con los que tienes alrededor. Un toque la despliega entera unos segundos.
const TAB = { hasta: 0, filas: 5, alto: 22 };
const siglaP = q => { if (q._sig) return q._sig; const h = q.peer || q.yo || q.jug, s = String(q.nombre || '').trim(); return q._sig = h ? s.slice(0, 7) : (s.split(/\s+/).pop() || s).normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || s.slice(0, 3); };
const tablaMin = () => document.body.classList.contains('tactil') || matchMedia('(max-width:900px),(max-height:480px)').matches;
const difFinal = (c, q) => { const d = q.fin - c.fin; return (d < -.05 ? '−' : '+') + nf(Math.abs(d), 1); };
function tablaMarcha(c, ses) {
  const ol = $('hTabla'), L = J.pos, m = tablaMin(), cab = REM.on && !m && innerHeight > L.length * 31 + 40, toda = m && (TAB.hasta > J.ult || REM.on), i = REM.on ? Math.max(0, L.findIndex(enPista)) : L.indexOf(c), n = toda || cab ? L.length : Math.min(L.length, m ? TAB.filas : 8), a = toda ? 0 : clamp(i - (m ? Math.floor(n / 2) : 3), 0, Math.max(0, L.length - n)), lis = ol._L = L.slice(a, a + n);
  const q0 = `${m ? 'min' : ''}${toda ? ' toda' : ''}`; if (ol._c !== q0 + n) { ol._c = q0 + n; ol.className = q0; const f = Math.max(3, TAB.filas), col = Math.ceil(n / Math.max(f, Math.ceil(n / 3))); ol.style.setProperty('--fil', toda ? Math.ceil(n / col) : n); ol.style.setProperty('--col', toda ? col : 1); }
  while (ol.children.length < lis.length) { const li = document.createElement('li'); li.append(...['span', 'i', 'span', 'span'].map(t => document.createElement(t))); ol.append(li); } while (ol.children.length > lis.length) ol.lastChild.remove();
  lis.forEach((q, k) => {
    const li = ol.children[k], [n, b, o, g] = li.children, w = (ESP.on ? q === c : q.yo) ? 'yo' : '', p = a + k + 1, cb = J.mult ? COMP[q.comp].col : q.color; if (li._w !== w) li.className = li._w = w; if (n._p !== p) n.textContent = n._p = p; if (b._c !== cb) b.style.background = b._c = cb;
    const caja = q.parada || q.enPit, t = (m ? siglaP(q) : q.nombre) + (caja && !m ? ' · box' : ''), e = q.pen ? `+${q.pen}` : ''; if (o._t !== t + e) { o._t = t + e; o.textContent = t; if (e) { const x = document.createElement('em'); x.textContent = e; o.append(x); } }
    const tx = m && caja ? 'box' : ses ? gapSes(q) : q.fuera ? (m ? 'fuera' : q.aband ? 'abandona' : 'fuera') : q === c || q.yo && !ESP.on ? '' : c.fin && q.fin ? difFinal(c, q) : REM.on && !q.fin ? '' : filaDif(c, q); if (g._t !== tx) g.textContent = g._t = tx;
  });
}
// Hueco de la lista en el móvil. De serie, debajo del puesto. Si la persona ha movido los controles y ahí no cabe, se busca el mejor sitio libre; las filas nunca se
// encogen: antes, en un hueco pequeño quedaban diminutas dentro de una caja más grande
const FILAT = 21;
function sitioTabla(out, vert, W, H) {
  const a = out.tab, w = 114, q = k => out[k], K = Object.keys(out).filter(k => k !== 'tab' && out[k].vis && (k in INDIC || ofrecido(k))).map(k => { const o = q(k), h = k === 'map' ? o.w * 424 / 360 : o.h; return [o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y - o.h / 2 + h]; });
  const F = [[0, 0, 124, vert ? 92 : 84], [W - (vert ? 146 : 142), 0, W, vert ? 116 : 104]], T = [...K, ...F], libre = (x, y) => { let y1 = H - 6; for (const [x0, a0, x1, b0] of T) if (x0 < x + w && x1 > x && b0 > y + 1) { if (a0 <= y + 1) return 0; y1 = Math.min(y1, a0 - 5); } return y1 - y; }; // puesto y tiempos ocupan sus esquinas
  const min = 3 * FILAT, y0 = vert ? 98 : 90; let me = [10, y0, libre(10, y0)]; if (me[2] < min) { const X = [10, ...T.flatMap(r => [r[0], r[2] + 5, r[0] - w - 5]), W - w - 10], Y = [y0, 50, ...T.map(r => r[3] + 5)]; let v = me[2] >= 2 * FILAT ? 30 : -1; for (const x of X) for (const y of Y) { if (x < 4 || x + w > W - 4 || y < 6) continue; const h = libre(x, y); if (h < 2 * FILAT) continue; const cen = x + w > W * .34 && x < W * .66 && y > H * .3 ? 60 : 0, p = Math.min(h, 5 * FILAT) - Math.hypot(x - 10, (y - y0) * .6) * .12 - cen; if (p > v) { v = p; me = [x, y, h]; } } }
  const f = clamp(Math.floor(me[2] / FILAT), 2, vert ? 7 : 6); a.w = w; a.h = f * clamp(me[2] / f, FILAT, 23); a.x = me[0] + w / 2; a.y = Math.min(me[1], H - a.h - 4) + a.h / 2; a.f = f;
}
function colocaTabla(p) { const e = $('hTabla'); TAB.filas = p.f || clamp(Math.round(p.h / (p.w * .195)), 2, 12); TAB.alto = Math.max(15, p.h / TAB.filas); e.style.cssText = `left:${(p.x - p.w / 2).toFixed(1)}px;top:${(p.y - p.h / 2).toFixed(1)}px;--an:${p.w.toFixed(1)}px;--al:${TAB.alto.toFixed(2)}px;--fil:${Math.min(TAB.filas, J.pos?.length || 9)}${p.vis ? '' : ';display:none'}`; e._c = ''; document.documentElement.style.setProperty('--tabB', (p.y + p.h / 2).toFixed(0) + 'px'); }
$('hTabla').addEventListener('click', () => { if (ESP.on || !tablaMin() || J.pos.length <= TAB.filas) return; TAB.hasta = TAB.hasta > J.ult ? 0 : J.ult + 8000; });
