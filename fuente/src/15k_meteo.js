// ───────────────────────── Meteorología de lo que queda de carrera, siempre a la vista debajo del mapa ─────────────────────────
// Es la misma previsión de la charla con el equipo, puesta al día: lo que está cerca se sabe y lo lejano es una probabilidad que puede fallar
CFG.met ??= 1; const ALTT = 140, MET = {}; // ancho 360, como el mapa
const NUBE = 'M7 14a5 5 0 0 1-.500-10A6.500 6.500 0 0 1 19 5.600 4.300 4.300 0 0 1 18 14z', _pMet = {}; const pMet = d => _pMet[d] ??= new Path2D(d);
const claseCielo = (L, t) => { const q = L.ev.reduce((v, [i, f, x]) => t > i && t < f ? x : v, 0); return q ? esFloja(q) ? 1 : 2 : 0; };
// Probabilidad de lluvia entre los segundos a y b. Lo de la próxima quinta parte de carrera se sabe; de ahí en adelante el equipo falla
// tantas veces como dice el número: un 70 % acierta siete de cada diez, y la previsión se corrige sola al acercarse el momento
const CERCA = d => Math.max(75, d * .2);
function cieloEntre(L, a, b, t0, d) {
  const cl = (J.red?.ini.sem ?? J.semilla ?? 1) + '|' + J.idC; if (MET.r0 !== cl) { MET.r0 = cl; const r = rng((J.red?.ini.sem ?? J.semilla ?? 1) * 3 + 5); MET.r = [0, 1, 2, 3].map(() => [r(), r(), r()]); }
  let q = 0, cu = b; for (const [i, f, v] of L.ev) if (Math.min(b, f) - Math.max(a, i) > Math.min(30, (b - a) * .25)) { q = Math.max(q, v); cu = Math.min(cu, Math.max(a, i)); }
  const lejos = ((q ? cu : a) - t0 - CERCA(d)) / (d / 4), [u, x, y] = MET.r[clamp(Math.floor((a + b) / 2 / d * 4.4), 0, 3)], c = lejos <= 0 ? 1 : .93 - .07 * Math.min(3, lejos) - .12 * x, bien = lejos <= 0 || u < c, llu = bien ? !!q : !q;
  return { p: Math.round((llu ? c : 1 - c) * 20) * 5, q: q ? lejos <= 0 || y < .85 ? q : esFloja(q) ? .85 : .4 : y < .5 ? .4 : .85 };
}
// Cuánto queda y a qué ritmo se va: por vueltas en carrera y por minutos en lo demás
function datosMeteo(cols) {
  const a = J.amb, L = J.cl, V = J.vTot, H = nJug() > 1 ? J.jug.map(j => j.c).reduce((p, q) => progDe(q) > progDe(p) ? q : p) : J.foco || J.yo; if (J.hora) { const h = textoHora(); return { fijo: h.k === 'noche' ? 'noche' : 'dia', tx: h.tx, co: h.tx }; } if (!L) { const w = a.lluvia || (a.r || 0) > .05; return { fijo: w ? a.r && esFloja(a.r) ? 'floja' : 'fuerte' : a.noche ? 'noche' : 'dia', tx: w ? V ? 'Lluvia hasta el final' : 'Va a seguir lloviendo' : V ? 'Sin lluvia hasta el final' : 'No va a llover', co: w ? 'Con lluvia' : 'Sin lluvia' }; }
  const d = duraClima(), t0 = J.red?.gT ? L.tc || 0 : J.tCar || 0, C = [], cl = claseCielo(L, t0 + 1), llueve = cl > 0; let donde, fin;
  if (V) {
    const n = clamp(progDe(H) / J.T.L, 0, V), t1 = d / 1.1 / V, tv = n > .5 ? lerp(t1, (J.tCar || 0) / n, clamp((n - .5) * 1.5, 0, 1)) : t1, cur = clamp(Math.floor(n) + 1, 1, V), R = V - cur + 1, k = Math.min(cols, R), en = v => t0 + (v - n) * tv; fin = en(V); let v = cur;
    for (let i = 0; i < k; i++) { const z = v + Math.floor(R / k) + (i >= k - R % k ? 1 : 0) - 1; C.push({ n: v === z ? `V${v}` : `V${v}-${z}`, v, z, ...cieloEntre(L, Math.max(t0, en(v - 1)), en(z), t0, d) }); v = z + 1; }
    donde = t => { const q = clamp(Math.floor(n + (t - t0) / tv) + 1, cur, V); return q === cur ? 'en esta vuelta' : `en la vuelta ${q}`; };
  } else {
    const vivos = J.elim ? J.coches.filter(c => !c.fuera).length : 0, W = clamp(J.elim ? J.elim.t + 25 * Math.max(0, vivos - 2) : J.der ? J.der.t : J.q ? J.q.F.reduce((s, f) => s + f.seg, 0) - t0 : sesM() ? J.mm.seg - J.tCar : 720, 60, 5400), pa = Math.max(1, Math.ceil(W / 60 / cols)), k = clamp(Math.ceil(W / 60 / pa), 1, cols); fin = t0 + W;
    for (let i = 0; i < k; i++) C.push({ n: i ? `+${i * pa} min` : 'Ahora', v: i * pa, ...cieloEntre(L, t0 + i * pa * 60, t0 + (i + 1) * pa * 60, t0, d) }); donde = t => { const m = Math.round((t - t0) / 60); return m < 1 ? 'en menos de un minuto' : `en ${m} min`; };
  }
  // El titular: lo cercano, con todas las letras; lo lejano, según lo que dicen las columnas
  let tx = '', prox = null; for (const t of L.ev.flatMap(e => [e[0], e[1]]).filter(t => t > t0 && t < fin).sort((p, q) => p - q)) if (claseCielo(L, t + 1) !== cl) { prox = t; break; }
  if (prox !== null && prox - t0 < CERCA(d)) { const z = claseCielo(L, prox + 1), w = donde(prox); tx = !z ? `Deja de llover ${w}` : cl ? z > cl ? `La lluvia aprieta ${w}` : `La lluvia afloja ${w}` : z > 1 ? `Lluvia fuerte ${w}` : `Lluvia floja ${w}`; }
  else { const k = C.findIndex((c, i) => i && (llueve ? c.p < 50 : c.p >= 50)); if (k < 0) tx = llueve ? 'Lluvia hasta el final' : 'Sin lluvia prevista'; else { const w = V ? `en la vuelta ${C[k].v}` : `en ${C[k].v} min`; tx = llueve ? `Podría parar ${w}` : `Posible lluvia ${w}`; } }
  return { C, tx };
}
const txMeteo = () => { try { return datosMeteo(4).tx; } catch { return ''; } };
function iconoMeteo(g, x, y, t, tipo) { // tipo: dia, noche, nubes, floja o fuerte
  const e = t / 24, noche = !!J.amb.noche; g.save(); g.translate(x - t / 2, y - t / 2); g.scale(e, e); if (tipo === 'dia' || tipo === 'noche') { g.fillStyle = noche ? '#cfd8ea' : '#ffd15a'; g.fill(pMet(noche ? 'M20.500 14.500A9.500 9.500 0 0 1 9.500 3.500 9.500 9.500 0 1 0 20.500 14.500z' : 'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM11 0h2v4h-2zm0 20h2v4h-2zM0 11h4v2H0zm20 0h4v2h-4z')); }
  else { if (tipo === 'nubes') { g.translate(0, 4); g.fillStyle = noche ? '#cfd8ea' : '#ffd15a'; g.beginPath(); g.arc(18, 3.5, 4.6, 0, TAU); g.fill(); } g.fillStyle = tipo === 'fuerte' ? '#b9c2cc' : '#eef1f3'; g.fill(pMet(NUBE)); g.fillStyle = '#5db4ff'; if (tipo === 'floja') g.fill(pMet('M8.500 16h2.200l-1.200 4.500H7.300zm5.500 0h2.200L15 20.500h-2.200z')); if (tipo === 'fuerte') g.fill(pMet('M6.500 16h2.400l-1.700 7H4.800zm5 0h2.400l-1.700 7H9.800zm5 0h2.400l-1.700 7h-2.400z')); }
  g.restore();
}
function pintaMeteo(dt, ancho, cv = $('hMet')) {
  if (!CFG.met || !J.T || !J.amb) { if (!cv.hidden) cv.hidden = true; return; } if ((cv._t = (cv._t || 0) - dt) > 0) return; cv._t = 1; if (cv.hidden) cv.hidden = false; const w = ancho || cv.clientWidth || 190, an = w >= 150, D = datosMeteo(an ? 4 : 3), s = JSON.stringify(D) + Math.round(w); if (s === cv._s) return; cv._s = s;
  const g = cv.getContext('2d'), F = z => `600 ${Math.round(z)}px "Barlow Condensed",Arial`, tx = (t, x, y, z, col, mx) => { g.font = F(z); const q = g.measureText(t).width; if (mx && q > mx) g.font = F(z * mx / q); g.fillStyle = col; g.fillText(t, x, y); }, pnl = h => { g.fillStyle = 'rgba(16,18,21,.8)'; g.beginPath(); g.roundRect(2, 2, 356, h, 12); g.fill(); }; g.clearRect(0, 0, 360, ALTT); g.textBaseline = 'middle'; const u = 360 / w;
  if (D.fijo) { const h = an ? 50 : 60; pnl(h); iconoMeteo(g, 32, 2 + h / 2, an ? 34 : 42, D.fijo); g.textAlign = 'left'; tx(an ? D.tx : D.co, 60, 4 + h / 2, clamp(15 * u, 28, 42), '#fff', 288); cv.setAttribute('aria-label', D.tx); return; }
  pnl(ALTT - 4); g.textAlign = 'center'; const n = D.C.length, c = 356 / n; if (an) { tx(D.tx, 180, 22, clamp(15 * u, 26, 32), '#fff', 336); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(14, 39, 332, 2); }
  D.C.forEach((q, i) => { const x = 2 + c * (i + .5), ll = q.p >= 50, ico = ll ? esFloja(q.q) ? 'floja' : 'fuerte' : q.p >= 30 ? 'nubes' : 'dia'; if (i) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(2 + c * i - 1, an ? 48 : 14, 2, an ? 80 : 110); } tx(q.n, x, an ? 56 : 23, an ? 25 : 35, i ? '#c9ccce' : '#fff', c - 10); iconoMeteo(g, x, an ? 86 : 66, an ? 34 : 44, ico); tx(`${q.p} %`, x, an ? 119 : 113, an ? 28 : 38, ll ? '#8fcbff' : '#fff', c - 10); }); cv.setAttribute('aria-label', D.tx);
}
function pintaAjMet() { for (const k of ['z', 'z2']) { const f = $(k + '-met'); if (f) f.checked = !!CFG.met; } }
function enlazaMeteo() { for (const k of ['z', 'z2']) $(k + '-met').onchange = e => { CFG.met = e.target.checked ? 1 : 0; guarda(); pintaAjMet(); $('hMet')._t = 0; $('hMet')._s = ''; if (J.T && J.mapa) { if (J.tactil) colocaTactil(); pintaMeteo(1); } }; pintaAjMet(); }
