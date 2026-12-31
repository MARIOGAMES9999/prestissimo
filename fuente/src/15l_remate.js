// ───────────────────────── Terminar la carrera ─────────────────────────
// Quien acaba y no se queda mirando no deja a los demás a medias: la carrera sigue de verdad, con la misma física y la misma IA, tan deprisa como pueda el equipo,
// hasta que todos cruzan la meta. Solo entonces salen los resultados, el podio y la telemetría, con los tiempos reales. La cámara espera en la línea de meta
const REM = { on: 0, f: null, T: null, r0: 0, t0: 0, k: 20, n: 0, tot: 1, p: 0, tP: 0 };
const faltanM = () => J.elim ? (L => L.length > 1 ? L : [])(J.coches.filter(c => !c.fuera && !c.averia)) : J.coches.filter(c => c.ia && !c.remoto && enPista(c));
const puedeRematar = () => !!J.T && !J.red && !J.momento && !J.leccion && !(J.elim && J.ms) && !J.q && !MURO.on && !sesM() && J.estado === 'carrera' && (J.elim ? !!J.yo?.fuera : J.vTot > 0) && faltanM().length > 0;
// Segundos de carrera que quedan, a ojo, para saber cuánto apretar y para la barra
const restaM = () => { const v = J.T.L / Math.max(20, J.perfilYo.tiempo) * .93; return J.elim ? Math.max(0, J.elim.t) + (faltanM().length - 2) * 26 : Math.max(0, ...faltanM().map(c => (J.vTot * J.T.L - c.prog) / v + (c.parada || c.enPit ? 12 : 0))); };
function conRemate(f) {
  if (REM.on) return; if (!puedeRematar()) return f(); Object.assign(REM, { on: 1, f, T: J.T, r0: performance.now(), t0: J.tCar, n: 0, tot: Math.max(4, restaM()), p: 0, tP: 0, no: 0, tx: '' });
  J.foco = null; J.corte = true; J.trasera = false; radio(null); try { speechSynthesis?.cancel(); } catch { } $('hMsg').classList.remove('ver'); document.documentElement.classList.remove('ofrece', 'viendo'); document.documentElement.classList.add('rematando'); document.documentElement.classList.toggle('varios', nJug() > 1); REM.hu = $('hud').hidden; $('hud').hidden = false; if (J.W.linea) J.W.linea.visible = false; callaMotores(1);
  const e = $('esp'); e.hidden = false; e.className = 'rem'; e.textContent = ''; mete(e, UI('div.reP', { role: 'status' }, UI('b', 'Terminando la carrera…'), UI('span', { id: 'reN' }), UI('div.reB', UI('i')))); pintaRemate(1);
}
function quitaRemate() { if (!REM.on) return; REM.on = 0; REM.f = null; document.documentElement.classList.remove('rematando', 'varios'); $('hud').hidden = REM.hu; const e = $('esp'); e.hidden = true; e.className = ''; e.textContent = ''; J.corte = true; callaMotores(0); }
function callaMotores(si) { const x = SON.ctx; if (x && SON.master) SON.master.gain.setTargetAtTime(si || !SON.on ? 0 : SON.vol, x.currentTime, si ? .25 : .4); }
function pintaRemate(ya) {
  const n = faltanM().length, tx = J.elim ? `Quedan ${n} en pista` : n === 1 ? 'Falta uno por llegar' : `Faltan ${n} por llegar`, s = $('reN'); if (!s) return; if (REM.tx !== tx) s.textContent = REM.tx = tx; const q = restaM(); REM.p = Math.max(REM.p, 1 - q / Math.max(REM.tot, q)); $('esp').querySelector('.reB i').style.width = (REM.p * 100).toFixed(1) + '%';
  if (!REM.no && !ya && performance.now() - REM.r0 > 9000 && q / REM.k > 6) { REM.no = 1; $('esp').append(UI('button.sec', { type: 'button', onclick: () => { REM.no = 2; } }, 'No esperar')); MU.tc = 0; } // una carrera muy larga que dejaste al principio
}
// Un fotograma: se simula lo que quepa y se pinta. Si queda mucho, se pinta menos y se simula más. Dice si hay que pintar
function pasoRemate(dt) {
  if (J.T !== REM.T) { quitaRemate(); return true; } const a = performance.now(), s0 = J.tCar, eta = restaM() / REM.k, tope = eta < 3 ? 18 : eta < 8 ? 32 : 60, paso = 1 / 20; let hay = faltanM().length;
  while (hay && performance.now() - a < tope) { for (let k = 0; k < 4; k++) simula(paso); hay = faltanM().length; } const ms = performance.now() - a; if (ms > 4) REM.k += (clamp((J.tCar - s0) / (ms / 1000) * .7, 2, 400) - REM.k) * .15; REM.n++;
  if ((REM.tP -= dt) < 0) { REM.tP = .1; pintaRemate(); } const real = a - REM.r0; if (!hay) { if (!REM.fin) { REM.fin = a; pintaMetaR(); } if (a - REM.fin > 900) finRemate(); return true; } REM.fin = 0;
  if (REM.no === 2 || real > 90000 || J.tCar - REM.t0 > REM.tot * 2.5 + 240) { cierraCuentas(); return true; } return eta < 8 || REM.n % 3 === 0;
}
function pintaMetaR() { const s = $('reN'); if (!s) return; s.textContent = REM.tx = J.elim ? 'Solo queda uno' : 'Todos han cruzado la meta'; $('esp').querySelector('.reB i').style.width = '100%'; $('esp').querySelector('button')?.remove(); }
function finRemate() { const f = REM.f; for (const c of J.coches) if (!c.fin && !c.fuera && c.averia) { c.fuera = 1; c.aband = 1; c.tElim = J.tCar; } quitaRemate(); f?.(); }
// Si quien juega no quiere esperar, o alguien se ha quedado atascado, el resto se cierra con el ritmo que llevaba cada uno
function cierraCuentas() {
  if (J.elim) { const L = J.pos.filter(c => !c.fuera); L.slice(1).reverse().forEach((c, i) => { c.fuera = 1; c.tElim = J.tCar + i * .01; }); } else { const v = J.T.L / Math.max(20, J.perfilYo.tiempo); for (const c of J.pos.filter(c => faltanM().includes(c))) { const t = isFinite(c.mejor) && c.mejor > 5 ? c.mejor * 1.012 : J.T.L / (v * .93); c.fin = J.tCar + c.pen + Math.max(0, J.vTot * J.T.L - c.prog) / J.T.L * t; c.penCum = (c.penCum || 0) + c.pen; } const L = J.coches.filter(c => c.fin).sort((a, b) => a.fin - b.fin); for (const c of L) { while (c.vuelta < J.vTot) { c.vuelta++; c.hist.push(L.indexOf(c) + 1); } if (!J.finOrden.includes(c)) J.finOrden.push(c); } }
  simula(1 / 240); finRemate();
}
