// ───────────────────────── Clasificación durante la carrera ─────────────────────────
// En pantallas grandes, ocho filas con el nombre completo. En el móvil, una versión reducida: puesto, tres letras y diferencia en segundos
// con los que tienes alrededor. Un toque la despliega entera unos segundos.
const TAB = { hasta: 0, filas: 5, alto: 22 };
const siglaP = q => { if (q._sig) return q._sig; const h = q.peer || q.yo || q.jug, s = String(q.nombre || '').trim(); return q._sig = h ? s.slice(0, 7) : (s.split(/\s+/).pop() || s).normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || s.slice(0, 3); };
const tablaMin = () => document.body.classList.contains('tactil') || matchMedia('(max-width:900px),(max-height:480px)').matches;
function tablaMarcha(c, ses) {
  const ol = $('hTabla'), L = J.pos, m = tablaMin(), toda = m && TAB.hasta > J.ult, i = L.indexOf(c), n = toda ? L.length : Math.min(L.length, m ? TAB.filas : 8), a = toda ? 0 : clamp(i - (m ? Math.floor(n / 2) : 3), 0, Math.max(0, L.length - n)), lis = ol._L = L.slice(a, a + n);
  const q0 = `${m ? 'min' : ''}${toda ? ' toda' : ''}`; if (ol._c !== q0 + n) { ol._c = q0 + n; ol.className = q0; const f = Math.max(3, TAB.filas), col = Math.ceil(n / Math.max(f, Math.ceil(n / 3))); ol.style.setProperty('--fil', toda ? Math.ceil(n / col) : n); ol.style.setProperty('--col', toda ? col : 1); }
  while (ol.children.length < lis.length) { const li = document.createElement('li'); li.append(...['span', 'i', 'span', 'span'].map(t => document.createElement(t))); ol.append(li); } while (ol.children.length > lis.length) ol.lastChild.remove();
  lis.forEach((q, k) => {
    const li = ol.children[k], [n, b, o, g] = li.children, w = (ESP.on ? q === c : q.yo) ? 'yo' : '', p = a + k + 1, cb = J.mult ? COMP[q.comp].col : q.color; if (li._w !== w) li.className = li._w = w; if (n._p !== p) n.textContent = n._p = p; if (b._c !== cb) b.style.background = b._c = cb;
    const caja = q.parada || q.enPit, t = (m ? siglaP(q) : q.nombre) + (caja && !m ? ' · box' : ''), e = q.pen ? `+${q.pen}` : ''; if (o._t !== t + e) { o._t = t + e; o.textContent = t; if (e) { const x = document.createElement('em'); x.textContent = e; o.append(x); } }
    const tx = m && caja ? 'box' : ses ? gapSes(q) : q.fuera ? (m ? 'fuera' : q.aband ? 'abandona' : 'fuera') : q === c || q.yo && !ESP.on ? '' : filaDif(c, q); if (g._t !== tx) g.textContent = g._t = tx;
  });
}
// Hueco de la lista en el móvil: debajo del puesto y por encima de lo que haya en ese lado
function sitioTabla(out, vert, W, H) {
  const a = out.tab, w = 114, K = Object.keys(out).filter(k => k !== 'tab' && k !== 'map' && out[k].vis && (k in INDIC || ofrecido(k))), tope = (x0, y0) => Math.min(H - 6, ...K.filter(k => out[k].x - out[k].w / 2 < x0 + w && out[k].x + out[k].w / 2 > x0 && out[k].y + out[k].h / 2 > y0 + 8).map(k => out[k].y - out[k].h / 2)) - 5;
  let x0 = 10, y0 = vert ? 98 : 90, al = tope(x0, y0) - y0;
  if (al < 54) { const m = out.map, x = Math.max(m.vis ? m.x - m.w / 2 : 125, ...K.filter(k => out[k].x - out[k].w / 2 < 124 && out[k].y - out[k].h / 2 < y0 + 60 && out[k].y + out[k].h / 2 > y0).map(k => out[k].x + out[k].w / 2 + 6)), t = out.met, y = m.vis ? Math.max(m.y - m.h / 2 + m.w * 424 / 360, t.vis && Math.abs(t.x - m.x) < t.w ? t.y + t.h / 2 : 0) + 5 : 50, b = tope(x, y) - y; if (b > al) { x0 = x; y0 = y; al = b; } }
  const f = clamp(Math.floor(al / 21), 3, vert ? 7 : 6); a.w = w; a.h = Math.min(al, f * 23); a.x = x0 + w / 2; a.y = y0 + a.h / 2; a.f = f;
}
function colocaTabla(p) { const e = $('hTabla'); TAB.filas = p.f || clamp(Math.round(p.h / (p.w * .195)), 2, 12); TAB.alto = p.h / TAB.filas; e.style.cssText = `left:${(p.x - p.w / 2).toFixed(1)}px;top:${(p.y - p.h / 2).toFixed(1)}px;--an:${p.w.toFixed(1)}px;--al:${TAB.alto.toFixed(2)}px;--fil:${Math.min(TAB.filas, J.pos?.length || 9)}${p.vis ? '' : ';display:none'}`; e._c = ''; document.documentElement.style.setProperty('--tabB', (p.y + p.h / 2).toFixed(0) + 'px'); }
$('hTabla').addEventListener('click', () => { if (ESP.on || !tablaMin() || J.pos.length <= TAB.filas) return; TAB.hasta = TAB.hasta > J.ult ? 0 : J.ult + 8000; });
