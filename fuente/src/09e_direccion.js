// ───────────────────────── Dirección de carrera: límites de pista, ventajas, sanciones, banderas, sectores ─────────────────────────
// Basado en el Reglamento Deportivo de la FIA para la Fórmula 1 de 2026 (arts. B1.8.6 y B1.9.5) y en sus guías de sanciones:
// salirse = ninguna parte del coche en contacto con la pista (la línea blanca es pista, el piano no) · 1.ª y 2.ª: vuelta anulada y aviso ·
// 3.ª: bandera blanca y negra · 4.ª y cada una de las siguientes: 5 s · ventaja duradera no devuelta: 10 s de base, 5 s con atenuantes.
const LIMITES = {
  libres: ['Libres', 'Nadie vigila: puedes usar toda la escapatoria. En contrarreloj y clasificación, atajar sigue anulando la vuelta.'],
  flex: ['Permisivos', 'El piano cuenta como pista y solo hay aviso si te sales del todo sin perder tiempo. Al cuarto, 5 segundos. Si ganas ventaja, tienes 15 segundos para devolverla.'],
  fia: ['Reglamento FIA', 'Manda la línea blanca: con las cuatro ruedas fuera, vuelta anulada y aviso. Al tercero, bandera blanca y negra; del cuarto en adelante, 5 segundos cada uno. Una ventaja no devuelta son 10 segundos o más.'],
};
const vigilado = () => CFG.limites !== 'libres'; const progDe = c => c.vuelta * c.T.L + (c.idx + c.f) * c.T.ds;
function iniciaDireccion() {
  globalThis.J_VSC_K = 0; J.vsc = null; J.amarilla = null; J.colaDir = []; J.tDir = 0; J.secB = [Infinity, Infinity, Infinity]; J.azulYo = 0; $('hDir').classList.remove('ver'); const yo = J.yo;
  for (const c of J.coches) limpiaFicha(c); iniciaDifs(); for (const c of J.coches) if (c.ia) { c.ia.inst = null; pasoInstinto(c.ia, 0, J.coches, false); } J.averias = []; if (CFG.averias && J.vTot >= 3 && ['carrera', 'campeonato'].includes(CFG.modo) && J.total > 3) { const n = (Math.random() < .55 ? 1 : 0) + (J.vTot >= 10 && Math.random() < .5 ? 1 : 0); for (let i = 0; i < n; i++) J.averias.push(.2 + Math.random() * .55); J.averias.sort(); }
  J.reb = { q: [], t: 0, quedan: CFG.rebob === 'si' ? Infinity : CFG.rebob === '3' ? 3 : 0 }; J.rampa = 1;
}
function limpiaFicha(c) { c.av = 0; c.pen = 0; c.penCum = 0; c.sanc = []; c.lim = null; c.dev = null; c.tToque = 99; c.tRep = 0; c.rV = 7.6; c.rR = 8; c.averia = null; c.aband = 0; c.sA = undefined; c.tS = 0; c.secB = [Infinity, Infinity, Infinity]; c.secC = ['', '', '']; const n = Math.ceil(c.T.L / 10) + 1; c.tel = { v: new Float32Array(n), g: new Float32Array(n), f: new Float32Array(n) }; c.telB = null; c.kTel = 0; }
const vRef = (c, i) => vObj(c.ref || c.ia || J.yo.ref, i);
const ritmoDe = c => clamp(c.rV / c.rR, .6, 1.05);
// Lado (+1/−1) por el que el coche está entero fuera, o 0
function ladoFuera(c, nivel) {
  const T = c.T, i = c.idx, e = c.e; if (Math.abs(c.d) < T.hw || c.enPit) return 0; const l = c.d >= 0 ? 0 : 1, sg = l ? -1 : 1, P = T.pit; if (P && P.l === l && (P.of[i] >= 0 || P.of[(i + 12) % T.N] >= 0 || P.of[mod(i - 12, T.N)] >= 0)) return 0;
  const s = Math.sin(c.psi), k = Math.cos(c.psi); let m = 1e9; for (let q = 0; q < 4; q++) { const zf = q < 2 ? e.a : -e.b, xl = (q & 1 ? -1 : 1) * e.via / 2, rx = s * zf + k * xl, rz = k * zf - s * xl; m = Math.min(m, (c.d + rx * T.nx[i] + rz * T.nz[i]) * sg); }
  const mg = nivel === 'fia' ? .1 : (T.piano[l][i] > .15 ? T.anchoPiano * T.piano[l][i] : .35) + .5; return m - .13 > T.hw + mg ? sg : 0;
}
const nomCurva = c => { const T = c.T; let m = null, x = 1e9; for (const q of T.curvas) { const d = Math.min(mod(q.a - c.idx, T.N), mod(c.idx - q.a, T.N)); if (d < x) { x = d; m = q; } } return m && x * T.ds < 260 ? `curva ${m.num}` : ''; };
function vigila(dt, corre) {
  if (!corre || !J.yo.ref) return; const T = J.T, L = J.coches, yo = J.yo, carr = J.carr && J.fase !== 'quali', viva = J.fase === 'carrera' || J.fase === 'libre' || J.fase === 'quali';
  for (const c of L) {
    if (c.remoto) { c.tToque += dt; continue; } if (c.fuera || c.fin || c.averia) { c.lim = c.dev = null; continue; } conC(c); c.tToque += dt; c.tRep = Math.max(0, c.tRep - dt); const V = Math.max(4, vRef(c, c.idx)), pit = c.enPit || c.parada || c.yo && J.iaPit || c.ia?.pit > 1;
    if (c.vuelta >= 0) { const k = Math.floor((c.idx + c.f) * T.ds / 10), t = c.tel; if (k >= 0 && k < t.v.length) { if (k > c.kTel && k - c.kTel < 12) for (let q = c.kTel + 1; q < k; q++) { t.v[q] = c.u; t.g[q] = c.gas; t.f[q] = c.freno; } t.v[k] = c.u; t.g[k] = c.gas; t.f[k] = c.freno; c.kTel = k; } }
    if (!viva || pit) { c.lim = null; if (c.dev && pit) c.dev = null; continue; }
    if (!c.lim && !c.dev && c.u > 8 && !J.vsc && Math.abs(c.d) < T.hw + 1) { const q = Math.exp(-dt / 45); c.rV = c.rV * q + c.u / V * dt; c.rR = c.rR * q + dt; }
    if (!vigilado()) continue; const f = c.tRep > 0 ? 0 : ladoFuera(c, CFG.limites), be = Math.abs(Math.atan2(c.v, Math.max(3, c.u)));
    if (f && !c.lim && c.u > 5 && c.vuelta >= 0) {
      const junto = L.some(o => o !== c && !o.fuera && Math.abs(progDe(o) - progDe(c)) % T.L < 7 && (c.d - o.d) * f > 0 && Math.abs(c.d - o.d) < 4.2); c.lim = { t: 0, tf: 0, den: 0, i0: c.idx, p0: progDe(c), u0: c.u, dist: 0, forz: c.tToque < 1.5 || junto, des: be > .3, d0: Math.abs(c.d), prim: carr && J.tCar < 25, cu: nomCurva(c), del: L.filter(o => o !== c && !o.fuera && !o.enPit && !o.averia && progDe(o) > progDe(c) && progDe(o) - progDe(c) < 75) }; if (c.yo) { J.invalida = true; J.salidas = (J.salidas || 0) + 1; }
    }
    const M = c.lim; if (M) { M.t += dt; M.dist += Math.hypot(c.u, c.v) * dt; if (f) { M.tf += dt; M.den = 0; } else M.den += dt; if (be > .3) M.des = true; if (c.tToque < .1 && M.t < .6) M.forz = true; if (M.den > .4 || M.t > 14) { c.lim = null; if (M.den > .4) juzga(c, M, carr); } }
    if (c.dev) devuelve2(c, dt);
  }
  cadaJ(yo => { if (!carr || !viva) { J.azulYo = 0; } else { let az = null; for (const o of L) if (o !== yo && !o.fuera && !o.enPit && !yo.enPit && o.prog - yo.prog > T.L * .5) { let x = (yo.idx - o.idx) * T.ds; if (x < -T.L / 2) x += T.L; if (x > 2 && x < 45) az = o; } if (az && !J.azulYo) dirCarrera('Bandera azul', `Deja pasar a ${az.nombre}`, 'azul'); J.azulYo = az ? 1 : 0; } }); if (J.humanos) return;
  incidencias(dt, carr && J.fase === 'carrera'); guardaInstante(dt);
}
// ── Veredicto cuando el coche vuelve a la pista ──
function juzga(c, M, carr) {
  const T = c.T, dp = progDe(c) - M.p0; let ref = 0; const n = clamp(Math.round(dp / T.ds), 0, T.N); for (let q = 0; q < n; q++) ref += T.ds / Math.max(4, vRef(c, (M.i0 + q) % T.N)); ref /= ritmoDe(c); const corte = dp / Math.max(1, M.dist), gan = ref - M.t, ven = corte > 1.06 && gan > .2 || gan > .9 ? gan : 0;
  const pas = carr ? M.del.filter(o => !o.fuera && !o.enPit && !o.averia && !o.lim && progDe(o) < progDe(c) - 1 && o.u > vRef(o, o.idx) * .5) : []; const flex = CFG.limites === 'flex';
  if (!carr) { if (c.yo) dirCarrera('Vuelta anulada', `Límites de pista${M.cu ? ' · ' + M.cu : ''}`, 'blanca'); else if (J.q) c.q.inval = 1; return; }
  if (pas.length || ven >= (flex ? .6 : .3)) {
    if (ven >= 4 || pas.length > 3) { const s = M.forz ? 5 : castigo(ven); sanciona(c, s, `Ventaja al salirse${M.cu ? ' · ' + M.cu : ''}`); return; }
    c.dev = { L: pas, gan: pas.length ? 0 : ven, g0: ven, pos: pas.length, t: flex ? 15 : 10, att: M.forz, cu: M.cu }; if (c.ia && !c.yo) c.ia.cede = 6; if (c.yo) { radio(pas.length ? `Has ganado el puesto por fuera. Devuélveselo a ${pas[0].nombre} o nos sancionan.` : 'Has ganado tiempo por fuera de la pista. Levanta y devuélvelo.'); pitido(480, .16, .16); } return;
  }
  if (M.forz || M.des || M.prim && c.tToque < 4) { if (c.yo) dirCarrera('Sin sanción', M.forz ? 'Te han echado de la pista' : 'Pérdida de control', 'verde'); return; }
  if (flex && (gan < -.3 || M.tf < .3)) return; avisa(c, M.cu);
}
function avisa(c, cu) {
  c.av++; const d = 'Límites de pista' + (cu ? ' · ' + cu : ''); if (c.av > 3) return sanciona(c, 5, d, `${c.av}.ª infracción`);
  if (c.yo) { if (c.av === 3) { dirCarrera('Bandera blanca y negra', 'Tercer aviso: el siguiente son 5 segundos', 'byn', 6); radio('Bandera blanca y negra. Un aviso más y son cinco segundos.'); } else { dirCarrera(`Vuelta anulada · aviso ${c.av} de 3`, d, 'blanca'); if (c.av === 2) radio('Segundo aviso por límites de pista. Cuidado.'); } } else if (c.av === 3) dirCarrera('Bandera blanca y negra', c.nombre, 'byn');
}
function sanciona(c, s, por, extra) {
  c.pen += s; c.sanc.push({ s, por, v: c.vuelta + 1 }); c.dev = null; if (c.yo) { mensaje(`+${s} s`, extra ? `${por} · ${extra}` : por, 2.6); dirCarrera(`Sanción de ${s} segundos`, por, 'roja', 6); radio(`Sanción de ${s} segundos. ${J.mult && J.T.pit ? 'La cumplimos en la próxima parada, o se suma al final.' : 'Se suma al final.'}`); pitido(360, .3, .2); } else dirCarrera(`${c.nombre}: +${s} s`, por, 'roja');
}
// Devolver la ventaja: dejar pasar al adelantado o, si no se adelantó a nadie, perder el tiempo ganado. Quien la devuelve no se lleva ni aviso ni sanción,
// y mientras levanta el pie el reloj casi se para: que no se acabe el tiempo a mitad
const castigo = g => Math.max(10, 5 * Math.ceil(((g || 0) + 5) / 5));
function devuelve2(c, dt) {
  const D = c.dev, T = c.T, r = Math.max(0, c.u) / Math.max(4, (D.vsc && J_VSC() ? refVsc(c.idx) : vRef(c, c.idx) * ritmoDe(c))); D.ced = r < .85; D.t -= D.ced ? dt * .25 : dt; D.L = D.L.filter(o => !o.fuera && !o.enPit && !o.fin && !o.averia && progDe(o) < progDe(c) + 1.5 && progDe(c) - progDe(o) < 220); if (D.gan > 0) D.gan = Math.max(0, D.gan + (r - 1) * dt); if (D.gan < .06) D.gan = 0; if (c.ia && !c.yo && D.L.length) c.ia.cede = .4;
  if (D.L.length && r < .8 && D.L.every(o => progDe(c) - progDe(o) < 14)) { D.of = (D.of || 0) + dt; if (D.of > 3.5) D.L = []; } // lo tiene pegado y no quiere pasar: ya se le ha ofrecido
  if (!D.L.length && !D.gan) { c.dev = null; if (c.yo) { dirCarrera(D.vsc || D.pos ? 'Posición devuelta' : 'Ventaja devuelta', 'Sin sanción', 'verde'); pitido(880, .08, .09); } return; } if (D.t <= 0) { c.dev = null; sanciona(c, D.att ? 5 : castigo(D.g0), D.vsc ? 'Adelantar con coche de seguridad virtual' : 'Ventaja no devuelta'); }
}
// ── Averías, bandera amarilla y coche de seguridad virtual ──
function incidencias(dt, carr) {
  const T = J.T, yo = J.yo, lid = J.pos[0]; if (carr && J.averias.length && lid && !J.vsc && (lid.vuelta + lid.idx / T.N) / J.vTot > J.averias[0]) { const Q = J.coches.filter(c => !c.yo && !c.fuera && !c.averia && c.ia?.pit === 0 && !c.enPit && Math.abs(progDe(c) - progDe(yo)) > 60 && (!T.pit || T.pit.of[c.idx] < 0 && T.pit.of[(c.idx + Math.round(280 / T.ds)) % T.N] < 0) && Math.abs(T.klinea[(c.idx + Math.round(90 / T.ds)) % T.N]) < 1 / 260); if (Q.length) { J.averias.shift(); rompe(Q[Math.floor(Math.random() * Q.length)]); } }
  for (const c of J.coches) { const A = c.averia; if (!A || c.fuera) continue; A.t += dt; if (Math.abs(c.u) < .6) A.q += dt; if (A.q > 2.5 && !A.ok) { A.ok = 1; const lejos = Math.abs(c.d) > T.hw + 1.2; J.amarilla = { i: c.idx, t: 16 }; if (J.q) amarillaQ(c, lejos); else if (!lejos || Math.random() < .65) iniciaVSC(c); else dirCarrera('Bandera amarilla', `${c.nombre}, parado fuera de la trazada`, 'amarilla', 5); } if (A.ok && !J.vsc && A.q > 14) { c.fuera = 1; if (!J.q) { c.aband = 1; c.tElim = J.tCar; } } }
  if (J.amarilla) { J.amarilla.t -= dt; if (J.amarilla.t <= 0 && !J.vsc) J.amarilla = null; }
  const V = J.vsc; if (!V) return; V.t += dt; for (const c of J.coches) if (!c.fuera && !c.averia && !c.enPit && !c.parada && !c.fin && !(c.yo && J.iaPit)) c.dV = Math.min(3, (c.dV || 0) + (1 - Math.max(0, c.u) / refVsc(c.idx)) * dt); V.del = yo.dV || 0;
  if (vigilado() && !V.fin && V.t > 6) for (const o of V.det) if (!o.dev && !o.fuera && !o.enPit && !o.averia && !yo.enPit && !yo.parada && !J.iaPit && !yo.dev && yo.u > refVsc(yo.idx) * .5 && Math.abs(yo.d) < T.hw + 1 && progDe(o) > progDe(yo) + 2) { o.dev = { L: [yo], gan: 0, t: 14, vsc: 1 }; V.det = V.det.filter(q => q !== o); } // a la IA, la misma regla
  if (vigilado() && !V.fin && V.t > 6 && !yo.dev && !yo.enPit && !J.iaPit) { const q = V.ant.filter(o => !o.fuera && !o.enPit && !o.averia && o.ia?.pit !== 1 && progDe(o) < progDe(yo) - 2); if (q.length) { yo.dev = { L: q, gan: 0, t: 14, vsc: 1 }; V.ant = V.ant.filter(o => !q.includes(o)); radio(`No se puede adelantar ahora. Devuelve la posición a ${q[0].nombre}.`); } }
  if (!V.fin && V.t > V.dur) { V.fin = 10 + Math.random() * 5; V.t = 0; dirCarrera('Termina el coche de seguridad virtual', 'Prepárate: verde en unos segundos', 'vsc', 5); radio('El coche de seguridad virtual termina. Atento a la verde.'); }
  else if (V.fin && V.t > V.fin) { J.vsc = null; globalThis.J_VSC_K = 0; J.amarilla = null; dirCarrera('Bandera verde', 'Carrera relanzada', 'verde', 3.5); pitido(1040, .35, .16); let mal = 0; for (const c of J.coches) { if (c.ia) c.tVer = .2 + (c.ia.reac || .2) * 1.2; /* nadie reacciona a la verde en el mismo instante */ if (!vigilado() || c.fuera || c.averia || c.fin || !(c.dV < -.3) || c.yo && J.iaYo) continue; if (c.yo) mal = 1; sanciona(c, c.dV < -2 ? 10 : 5, 'Demasiado rápido con coche de seguridad virtual'); } if (!mal) radio('¡Verde, verde!'); }
}
// La misma velocidad de referencia para todos en cada punto de la pista: la que se te pide a ti es la que cumple la IA, con su propia diferencia siempre en positivo
const refVsc = i => Math.max(4, vObj(J.yo.ref, i) * (J_VSC() || .62));
function topeVsc(ia, i, dt, coches) {
  const c = ia.c, T = c.T; if (c.tVer > 0) c.tVer -= dt; let v = refVsc(i) * (1 + clamp(((c.dV || 0) - .12) * .3, -.32, .012)); if (c.dev?.vsc) v *= .72; v = Math.min(v, vObj(ia, i) * .92);
  for (const o of coches) { if (o === c || o.fuera || o.averia || o.enPit || o.parada || o.dev?.L?.includes(c)) continue; let x = (o.idx + o.f - c.idx - c.f) * T.ds; if (x < -T.L / 2) x += T.L; if (x > T.L / 2) x -= T.L; if (x < 1 || x > 45 || o.u < refVsc(o.idx) * .45 || Math.abs(o.d) > T.hw + 1.5) continue; v = Math.min(v, Math.max(3, o.u + (x - 6 - c.u * .12) * .5)); } // no se adelanta, ni por un lado; solo a quien va parado o fuera de la pista
  return v;
}
function rompe(c) { c.averia = { t: 0, q: 0, ok: 0, l: 0 }; if (c.ia) c.ia.pit = 0; const T = c.T, j = (c.idx + Math.round(70 / T.ds)) % T.N; c.averia.l = T.muro[0][j] > T.muro[1][j] ? 1 : -1; dirCarrera(`${c.nombre}, con problemas`, 'Pierde potencia y se aparta', 'amarilla', 4); }
function iniciaVSC(c) { const yo = J.yo; if (J.vsc || J.vTot - J.pos[0].vuelta < 2) return; J.vsc = { t: 0, dur: 16 + Math.random() * 14, fin: 0, del: 0, ant: J.coches.filter(o => o !== yo && !o.fuera && progDe(o) > progDe(yo) && progDe(o) - progDe(yo) < 400), det: J.coches.filter(o => o !== yo && !o.fuera && progDe(o) < progDe(yo)) }; globalThis.J_VSC_K = .62; for (const o of J.coches) { o.dV = 0; o.tVer = 0; } dirCarrera('Coche de seguridad virtual', `${c.nombre}, parado en pista`, 'vsc', 5); radio(`Coche de seguridad virtual. Baja el ritmo, mantén la diferencia en positivo y no adelantes.${J.mult && J.T.pit ? ' Buen momento para parar.' : ''}`); pitido(620, .2, .16); setTimeout(() => pitido(620, .2, .16), 280); }
// Coche averiado: se aparta al arcén más ancho y se detiene
function pasoAveria(ia, dt) {
  const c = ia.c, T = c.T, A = c.averia, l = A.l > 0 ? 0 : 1, v = Math.max(0, c.u), j = (c.idx + Math.round((6 + v * .7) / T.ds)) % T.N, ob = A.l * Math.max(T.hw - c.e.ancho / 2 - .1, Math.min(T.muro[l][j] - c.e.ancho / 2 - .7, T.hw + 2.6)); c.gas = 0; const ya = Math.abs(c.d - ob) < 1.3 || A.t > 12; c.freno = ya ? .5 : v > 22 ? .12 : 0; if (v < 1) { c.freno = 1; if (c.marcha > 0) c.marcha = 0; c.dir *= .9; return; }
  const ox = T.px[j] + T.nx[j] * ob - c.x, oz = T.pz[j] + T.nz[j] * ob - c.z, ld = Math.hypot(ox, oz); let al = Math.atan2(ox, oz) - c.psi; al -= Math.round(al / TAU) * TAU; const o = clamp(Math.atan(c.e.bat * 2 * Math.sin(clamp(al, -1, 1)) / Math.max(5, ld)), -.12, .12); c.dir += clamp(o - c.dir, -.8 * dt, .8 * dt);
}
const humoAveria = dt => { for (const c of J.coches) if (c.averia && !c.fuera && Math.random() < dt * 26) { const s = Math.sin(c.psi), k = Math.cos(c.psi), z = c.e.forma === 'f1' ? -1.4 : 1.2; J.F.humo(c.x + s * z, c.y + .7, c.z + k * z, s * c.u * .3, 1.2 + Math.random(), k * c.u * .3, .7, 3.4, 1.8 + Math.random(), .42, .43, .45, .34); } };
// ── Tarjeta de dirección de carrera ──
function dirCarrera(t, sub, tipo, seg = 4) { if (!J.colaDir || REM.on || J.fase === 'meta' && !ESP.on && !J.humanos && !J.red) return; if (nJug() > 1 && J.colaDir.length > 2) J.colaDir.shift(); J.colaDir.push({ t, sub, tipo, seg }); if (J.colaDir.length > 5) J.colaDir.splice(1, 1); }
function pintaDir(dt) { const el = $('hDir'); J.tDir -= dt; if (J.tDir > 0) return; const q = J.colaDir.shift(); if (!q) { if (el.classList.contains('ver')) el.classList.remove('ver'); return; } el.children[0].className = 'b-' + q.tipo; el.children[1].textContent = q.t; el.children[2].textContent = q.sub || ''; el.classList.add('ver'); J.tDir = J.colaDir.length ? Math.min(q.seg, 2.6) : q.seg; }
// ── Tiempos por sector ──
function sector(c) {
  const N = c.T.N, s = Math.min(2, Math.floor(c.idx * 3 / N)); if (s === c.sA) return; const a = c.sA; c.sA = s; if (a === undefined || s !== (a + 1) % 3 || c.vuelta < 0) { c.tS = s === 0 ? 0 : c.tV; c.tSok = s === 0; return; }
  const t = c.tV - (c.tS || 0), ok = c.tSok && !(c.yo && J.invalida) && t > 2; c.tS = s === 0 ? 0 : c.tV; c.tSok = true; if (a === 0) c.secC = ['', '', '']; if (!ok) { c.secC[a] = 'x'; return; } const abs = t < J.secB[a], mio = t < c.secB[a]; c.secC[a] = abs ? 'm' : mio ? 'v' : 'a'; if (c.yo) { const d = t - (isFinite(J.secB[a]) ? J.secB[a] : t); J.secMsg = { t: `S${a + 1}  ${t.toFixed(3).replace('.', COMA)}${abs || !d ? '' : `  +${d.toFixed(3).replace('.', COMA)}`}`, c: c.secC[a], v: 3.2 }; } if (abs) J.secB[a] = t; if (mio) c.secB[a] = t;
}
// ───────────────────────── Rebobinado: vuelve atrás hasta 20 segundos ─────────────────────────
// El tiempo que pasas en boxes no gasta de esos 20 segundos: desde la parada, o al salir, se puede volver a antes de entrar
const RBH = 10, RBS = 20, RBMAX = 65, SINC = new Set(['mod', 'e', 'T', 'ia', 'ficha', 'prox', 'sk', 'color', 'nombre', 'yo', 'tel', 'telB', 'perf', 'q', 'q0', 'dif']), SINIA = new Set(['c', 'V', 'Vm', 'W', 'Wm', 'r']), GLOB = ['tCar', 'tFase', 'fase', 'invalida', 'delta', 'kT', 'contra', 'posA', 'mejorAbs', 'mejorQ', 'pidePit', 'ultVal', 'salidas', 'iaYo', 'iaPit', 'guia', 'boxHecho', 'amarilla', 'azulYo'];
const clona = v => { const r = { ...v }; for (const k in r) if (Array.isArray(r[k])) r[k] = r[k].slice(); else if (k === 'sim' && r[k]) r[k] = clona(r[k]); /* lo que guarda el coche mientras lo lleva la IA en boxes */ return r; };
const copia = (o, sin) => { const r = {}; for (const k in o) { if (sin.has(k)) continue; const v = o[k]; if (v === null || typeof v !== 'object') { if (typeof v !== 'function') r[k] = v; } else if (Array.isArray(v)) r[k] = v.slice(); else r[k] = clona(v); } return r; };
const repone = (o, r, sin) => { for (const k in o) if (!sin.has(k) && !(k in r) && typeof o[k] !== 'function') o[k] = undefined; for (const k in r) { const v = r[k]; o[k] = Array.isArray(v) ? v.slice() : v && typeof v === 'object' && !v.c && !(k === 'mejorQ') ? clona(v) : v; } };
function instante() { const g = {}; for (const k of GLOB) g[k] = J[k]; for (const k of ['elim', 'der', 'cl', 'vsc']) g[k] = J[k] ? { ...J[k] } : null; g.moj = J.amb.mojado; g.r = J.amb.r; g.ll = J.amb.lluvia; g.kv = globalThis.J_VSC_K; g.fo = J.finOrden.slice(); g.sb = J.secB.slice(); g.av = J.averias.slice(); g.vel = J.avisos?.vel; return { g, pit: enBoxYo() ? 1 : 0, C: J.coches.map(c => ({ c, s: copia(c, SINC), ia: c.ia, i: c.ia ? copia(c.ia, SINIA) : null })), Q: J.q ? fotoQ() : null }; }
const enBoxYo = () => !!(J.yo.parada || J.yo.enPit || J.iaPit);
function guardaInstante(dt) { const R = J.reb; if (!R || !R.quedan || J.q?.gar || J.fase === 'meta') return; R.t += dt; if (R.t < 1 / RBH) return; R.t %= 1 / RBH; const F = instante(); R.q.push(F); if (!F.pit) R.np = (R.np || 0) + 1; while (R.np > RBH * RBS || R.q.length > RBH * RBMAX) if (!R.q.shift().pit) R.np--; }
function restaura(F) { for (const { c, s, ia, i } of F.C) { const co = c.comp; repone(c, s, SINC); c.ia = ia; if (ia) repone(ia, i, SINIA); c.sk = null; if (co !== c.comp) ponCompuesto(c, c.comp); if (!c.parada) for (const o of [c.mod, c.mod.hi]) if (o) for (const r of o.ruedas) r.piv.visible = true; /* por si se corta un cambio de ruedas a medias */ } const g = F.g; for (const k of GLOB) J[k] = g[k]; for (const k of ['elim', 'der', 'cl', 'vsc']) J[k] = g[k] ? { ...g[k] } : g[k]; J.amb.mojado = g.moj; J.amb.r = g.r; J.amb.lluvia = g.ll; globalThis.J_VSC_K = g.kv; J.finOrden = g.fo.slice(); J.secB = g.sb.slice(); J.averias = g.av.slice(); if (J.avisos && 'vel' in g) J.avisos.vel = g.vel; if (F.Q && J.q) ponFotoQ(F.Q); aplicaAyudas(); }
const puedeRebobinar = () => J.reb && J.reb.quedan > 0 && J.reb.q.length > 5 && J.estado === 'carrera' && (['carrera', 'libre'].includes(J.fase) || J.fase === 'quali' && !J.q?.gar && J.q?.est !== 'roja');
function rebobina() { if (J.estado !== 'carrera') return; if (!puedeRebobinar()) { if (J.reb && !J.reb.quedan) mensaje('', CFG.rebob === 'no' ? 'El rebobinado está desactivado' : 'No te quedan rebobinados', 1.4); return; } if (J.estela) { J.estela.limpia(); J.estela.m.visible = false; } J.estado = 'rebobina'; J.reb.k = J.reb.q.length - 1; J.reb.v = 1.5; $('hReb').hidden = false; $('hMsg').classList.remove('ver'); if (J.F) J.reb.n0 = J.rep?.n; }
function sueltaRebobina() { if (J.estado !== 'rebobina') return; const R = J.reb, k = Math.max(0, Math.floor(R.k)), quita = R.q.length - 1 - k; restaura(R.q[k]); R.q.length = k + 1; R.np = R.q.reduce((n, F) => n + (F.pit ? 0 : 1), 0); { const C = J.crew, P = J.T.pit, yo = J.yo; if (C) { C.hecha = C.c?.parada?.nuevo ? 1 : 0; C.kn = ''; if (!C.hecha) C.kv = ''; } if (!yo.parada) P?.sem?.[yo.box]?.color.setRGB(.1, .01, .01); } const Qr = J.q; if (quita > 1) { R.quedan--; if (Qr) { J.yo.q.reb = 1; if (CFG.clReb) { J.invalida = true; J.yo.q.inval = 1; } } else J.invalida = true; } const P = J.rep, m = Math.min(P?.n || 0, Math.round(quita / RBH * RH)); if (P) { P.n -= m; P.i = mod(P.i - m, P.max); P.abs -= m; limpiaHitos(); } $('hReb').hidden = true; J.colaDir = []; J.tDir = 0; J.dirV = null; $('hDir').classList.remove('ver'); /* lo que se anunció después ya no ha pasado */ J.estado = 'carrera'; J.ult = performance.now(); J.corte = true; J.rampa = .15; J.volante = J.pg = J.pf = 0; for (const q in TEC) if (q !== 'gas') TEC[q] = 0; actPitUI(); if (quita > 1) mensaje('', Qr && CFG.clReb && J.yo.q.lanz ? 'Rebobinar anula esta vuelta' : Qr && R.quedan === Infinity ? 'Sigue: la vuelta cuenta' : R.quedan === Infinity ? 'Esta vuelta no contará para récords' : R.quedan ? `Te ${R.quedan === 1 ? 'queda 1 rebobinado' : `quedan ${R.quedan} rebobinados`}` : 'Era el último rebobinado', 1.8); }
function pasoRebobina(dt) {
  const R = J.reb; R.v = Math.min(5, R.v + dt * 2.2); R.k = Math.max(0, R.k - dt * RBH * R.v); const k = Math.floor(R.k), u = R.k - k, A = R.q[k], B = R.q[Math.min(R.q.length - 1, k + 1)]; restaura(A);
  A.C.forEach((z, n) => { const s = z.s, t = B.C[n].s, c = z.c; if ((s.x - t.x) ** 2 + (s.z - t.z) ** 2 < 900) { c.x = lerp(s.x, t.x, u); c.z = lerp(s.z, t.z, u); let d = t.psi - s.psi; d -= Math.round(d / TAU) * TAU; c.psi = s.psi + d * u; const p = proyecta(J.T, c.x, c.z, c.idx, c.prox); c.idx = p.i; c.f = p.f; c.d = p.d; } c.w = c.w.map(w => -w * R.v); if (c.fuera) { c.mod.raiz.visible = false; if (c.mod.hi) c.mod.hi.raiz.visible = false; return; } sincroniza(c, dt); visibilidad(c, (c.x - M3.cam.position.x) ** 2 + (c.z - M3.cam.position.z) ** 2); });
  for (const c of J.coches) c.prog = progDe(c); const yo = J.yo; if (J.q) { J.pos = posQ(); pintaFanQ(dt); } J.vel3.set(-Math.sin(yo.psi) * yo.u, 0, -Math.cos(yo.psi) * yo.u); camara(dt); J.crew?.act(dt); J.F.act(dt, M3.cam, J.vel3); pintaCarrera(dt, .5); hud(dt); $('hReb').children[1].textContent = `−${((R.q.length - 1 - R.k) / RBH).toFixed(1).replace('.', COMA)} s`; const pad = mandoActivo(); if (!TEC.reb && !(pad && leeEnlace(pad, CFG.ctl.botones.reb) > .5) && !J.rebT) sueltaRebobina();
}
