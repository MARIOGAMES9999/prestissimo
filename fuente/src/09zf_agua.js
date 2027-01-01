// ───────────────────────── Agua en la pista: cuánta hay, qué neumático pide y cuánto agarre queda ─────────────────────────
// m va de 0 (seca) a 1 (empapada). Cada lluvia tiene su nivel: una floja deja la pista a medias (intermedios) y una fuerte la llena (lluvia extrema).
const HUME = { hum: .06, seco: .2, inter: .64 };
const gomaAgua = m => m < HUME.seco ? 'S' : m < HUME.inter ? 'I' : 'L', eqAgua = r => clamp(r * 1.05, 0, 1), esFloja = q => q < .6;
const txPista = m => m < HUME.hum ? `${Math.round(100 * (1 - m / HUME.hum))} % seca` : `Mojada ${Math.round(m * 100)} %`, frasePista = m => m < HUME.hum ? `Pista seca al ${Math.round(100 * (1 - m / HUME.hum))} %` : `Pista mojada al ${Math.round(m * 100)} %`, NOMG = { S: 'de seco', I: 'intermedios', L: 'de lluvia extrema' };
// Sube deprisa al principio y se frena al llegar a su nivel; al parar de llover baja poco a poco, antes si hace calor
function pasoAgua(L, dt) { const eq = eqAgua(L.r); if (L.m < eq) L.m = Math.min(eq, L.m + L.r * dt / 62 * Math.min(1, .2 + (eq - L.m) / .14)); else L.m = Math.max(eq, L.m - dt / 130 * (.75 + (J.amb.temp ?? 22) / 60) * (1 - .6 * L.r)); }
// Agua que habrá dentro de s segundos si el cielo sigue como ahora: es lo que mira el equipo
function aguaEn(s) { const m = J.amb?.mojado || 0, L = J.cl; if (!L) return m; const eq = eqAgua(L.ob || 0); return m < eq ? Math.min(eq, m + (L.ob || 0) * s / 70) : Math.max(eq, m - s / 115); }
const mejorGoma = m => gomaAgua(m) === 'S' ? 'M' : gomaAgua(m);
// ¿Merece la pena cambiar de tipo de neumático? Compara el agarre de ahora mismo con el que habrá en medio minuto
const ganaGoma = (c, s = 30) => { const m = aguaEn(s), k = mejorGoma(m); return 'BMD'.includes(c.comp) && k === 'M' ? 0 : agarreComp(k, m) - agarreComp(c.comp, m); };
// ── Qué va a hacer el cielo ──
const lluFloja = r => .3 + .2 * r(), lluFuerte = r => .76 + .24 * r();
// Tiempo aleatorio: empieza seco o lloviendo y cambia ninguna, una, dos o tres veces. Los tramos van en partes de carrera
function planAzar(r) {
  const moja = r() < .4, x = r(), n = x < .32 ? 0 : x < .7 ? 1 : x < .92 ? 2 : 3, C = Array.from({ length: n }, () => .07 + r() * .8).sort((a, b) => a - b); for (let i = 1; i < n; i++) if (C[i] - C[i - 1] < .13) C[i] = C[i - 1] + .13; const B = [0, ...C, 9], seg = []; let ll = moja;
  for (let i = 0; i < B.length - 1; i++, ll = !ll) { if (!ll) continue; const a = B[i], z = B[i + 1], q = r() < .5 ? lluFloja(r) : lluFuerte(r); if (r() < .3) { const c = a + (Math.min(1.1, z) - a) * (.3 + .3 * r()); seg.push([a, c, q], [c, z, esFloja(q) ? lluFuerte(r) : lluFloja(r)]); } else seg.push([a, z, q]); }
  const r0 = moja ? seg[0][2] : 0; return { seg, r0, m0: moja ? eqAgua(r0) * (.8 + .2 * r()) : 0 };
}
function resuelveAzar(a, sem) { // antes de cargar: hora del día y con qué pista se sale
  const r = rng(sem * 7 + 13); for (let i = 0; i < 4; i++) r(); const h = r(), b = AMBIENTES[h < .62 ? 'dia' : h < .86 ? 'tarde' : 'niebla']; const n = a.nombre; Object.assign(a, b, { nombre: n, azar: 1, cambia: 1, base: b }); a.plan = planAzar(r); a.mojado = a.m0 = a.plan.m0; a.r = a.plan.r0;
}
const duraClima = () => J.vTot ? J.vTot * (J.red ? J.T.L / 48 : J.perfilYo.tiempo / (J.amb.m0 > .5 ? 1.3 : 1)) * 1.1 : 720;
function iniciaClima() {
  const a = J.amb; J.cl = null; a.mojado = a.plan ? a.m0 : a.mojado || 0; UNI.uMojado.value = smooth(0, .85, a.mojado); if (J.F.lluvia) J.F.lluvia.uI.value = a.r ?? (a.lluvia ? 1 : 0); if (!a.cambia) return; const dur = duraClima(), r = J.red ? rng(J.red.ini.sem + 5) : Math.random; let ev;
  if (a.plan) ev = a.plan.seg.map(([i, f, q]) => [i ? i * dur : -99, f * dur, q]); else { const q = () => r() < .5 ? lluFloja(r) : lluFuerte(r), t0 = dur * (.16 + r() * .24), d1 = dur * (.28 + r() * .2); ev = [[t0, t0 + d1, q()]]; if (dur > 900) ev.push([t0 + d1 + dur * .22, dur * 1.2, q()]); }
  const r0 = a.plan?.r0 || 0; J.cl = { r: r0, m: a.mojado, k: r0 ? 1 : 0, kE: -1, tE: 0, ob: r0, ev, aviso: 0, base: { ...(a.base || AMBIENTES.cambiante) }, lluvia: AMBIENTES.lluvia }; a.r = r0; aplicaClima(J.cl, 0);
}
function clima(dt, corre) {
  const L = J.cl; if (!L || !corre || J.fase === 'forma' || J.q?.tipo === 1) return; if (J.red?.gT) { /* en línea, a pasos iguales y con la hora de la salida: todos tienen la misma agua aunque un equipo vaya a tirones */ const t = (ahora() - J.red.gT) / 1000; let n = 0; L.tc ??= 0; while (L.tc + .1 <= t && n++ < 900) { L.tc += .1; pasoCielo(L, .1, L.tc); } } else pasoCielo(L, dt, J.tCar);
  if (L.m > .3) logroPend.lluvia = 1; aplicaClima(L, dt); if ((L.tG = (L.tG || 0) - dt) < 0) { L.tG = 1; cadaJ(avisaGoma); }
}
function pasoCielo(L, dt, t) {
  let ob = 0, nub = 0; const cae = s => L.ev.reduce((v, [i, f, q]) => s > i && s < f ? q : v, 0);
  for (const [i, f, q] of L.ev) { if (t > i && t < f) ob = q; if (t > i - 38 && t < f + 12) nub = 1; if (i > 0 && !L['v' + i]) { const an = cae(i - 1); if (!an && t > i - 40 || an && t > i) { L['v' + i] = 1; radio(an ? esFloja(q) ? 'La lluvia afloja. Pronto bastarán los intermedios.' : 'La lluvia aprieta. Harán falta los de lluvia extrema.' : esFloja(q) ? 'Se acerca una lluvia floja, en menos de un minuto. Con intermedios bastará.' : 'Se acerca una lluvia fuerte, en menos de un minuto. Hará falta lluvia extrema.'); } } if (!L['s' + i] && t > f && !cae(f + 1)) { L['s' + i] = 1; radio('Deja de llover. La pista se irá secando.'); } }
  L.ob = ob; L.r += clamp(ob - L.r, -dt / 16, dt / 18); L.k += clamp(nub - L.k, -dt / 26, dt / 26); pasoAgua(L, dt);
}
function aplicaClima(L, dt) { // del estado del cielo a lo que se ve y se pisa
  const a = J.amb; a.mojado = L.m; a.r = L.r; a.lluvia = L.r > .12 || L.m > .5 ? 1 : 0; UNI.uMojado.value = smooth(0, .85, L.m); J.luces = a.noche || L.r > .2 || L.k > .8 ? 1 : 0; if (J.faros?.[0]) J.faros[0].visible = !!J.luces; J.F.lluviaM.visible = L.r > .02; J.F.lluvia.uI.value = L.r;
  const b = L.base, w = L.lluvia, k = L.k, mz = (p, q) => p.map((v, i) => lerp(v, q[i], k)); a.exp = lerp(b.exp, w.exp, k); a.sat = lerp(b.sat, w.sat, k); a.niebla = lerp(b.niebla, w.niebla, k * (.4 + .6 * L.r)); const cn = mz(b.colorNiebla, w.colorNiebla); J.E.fog.density = a.niebla; J.E.fog.color.setRGB(...cn); const u = J.cielo.uni; u.uMez.value = k; u.uHor.value.setRGB(...cn); u.uDens.value = a.niebla; const s = mz(b.sol, w.sol), mx = Math.max(...s); M3.csm.lights.forEach(l => { l.color.setRGB(s[0] / mx, s[1] / mx, s[2] / mx); l.intensity = mx; }); UNI.uSolCol.value.setRGB(...s); UNI.uAmbCol.value.setRGB(...mz(J.cielo.amb, J.cielo.ambB)); J.F.lluvia.uCol.value.setRGB(...cn).multiplyScalar(2.1);
  L.tE -= dt; if (L.kE < 0 || Math.abs(k - L.kE) > (M3.ali ? .16 : .05) && L.tE < 0 || k !== L.kE && (k === 0 || k === 1) && L.tE < 0) { L.tE = M3.ali ? 3 : 1.1; L.kE = k; J.E.environment = J.cielo.regenera(); }
}
// El ingeniero avisa una vez por cada cambio de neumático que convenga
function avisaGoma(c) {
  if (!c.yo || J.iaYo || J.iaPit || c.parada || c.enPit || c.fin || !['carrera', 'libre'].includes(J.fase) || !J.T.pit) return; const m = J.amb.mojado || 0, s = 'BMD'.includes(c.comp) ? 'S' : c.comp, w = gomaAgua(m), v = J.avisos; if (w === s) { v.agua = ''; return; } if (v.agua === s + w || J.vTot && J.vTot - c.vuelta < 2 || agarreComp(mejorGoma(m), m) - agarreComp(c.comp, m) < .025) return; v.agua = s + w; const p = Math.round(m * 100);
  radio(w === 'S' ? 'La pista está casi seca. Ya puedes volver a los neumáticos de seco.' : w === 'I' ? s === 'S' ? `Pista mojada al ${p} por ciento. Los intermedios ya van mejor que los de seco: pide boxes.` : `La pista se seca y va por el ${p} por ciento. Los intermedios ya van mejor.` : `Pista mojada al ${p} por ciento. Es demasiada agua${s === 'S' ? ' para esos neumáticos' : ' para los intermedios'}: hacen falta los de lluvia extrema.`);
}
// ───────────────────────── Línea de frenada con el agarre que tienes de verdad ─────────────────────────
// Se guarda la vuelta ideal para varios niveles de agarre y se mezcla según agua, neumático, desgaste, temperatura y daños
const GLIN = [.26, .4, .56, .74, 1.06];
function agarreLinea(c) { const S = c.sim; return c.gw * (1 - .12 * (c.danos || 0)) * (c.alaRota ? .92 : 1) * (S ? (S.gt[0] + S.gt[1] + S.gt[2] + S.gt[3]) / 4 * .985 : 1); }
function actLinea(dt) {
  const c = J.yo, T = J.T; if (!c || !T || MURO.on || !(J.linV || J.W.linea?.visible || CFG.mapaF)) return; let X = J.lin; const g = agarreLinea(c), e = c.e;
  if (!X || X.e !== e) { const es = { ...e }; if (J.sim) es.m += realDe(e).kg * (J.mult ? .6 : .35); X = J.lin = { e, es, P: [], s: g, g: -9, t: 0, V: new Float32Array(T.N), z: [], n: (J.lin?.n || 0) }; }
  X.s += (g - X.s) * Math.min(1, dt / (Math.abs(g - X.s) > .07 ? .35 : 2.5)); X.t -= dt;
  if (Math.abs(X.s - X.g) > .005 && X.t <= 0) {
    X.t = .3; X.g = X.s; let i = 0; while (i < GLIN.length - 2 && X.g > GLIN[i + 1]) i++; const p = k => X.P[k] ??= perfilVelocidad(T, X.es, { agarre: GLIN[k] }).V, A = p(i), B = p(i + 1), f = clamp((X.g - GLIN[i]) / (GLIN[i + 1] - GLIN[i]), 0, 1.1), V = X.V; for (let q = 0; q < T.N; q++) V[q] = lerp(A[q], B[q], f);
    const L = J.linA; if (L) { for (let q = 0; q <= T.N; q++) L.array[q * 4 + 1] = L.array[q * 4 + 3] = V[q % T.N] * .965; L.needsUpdate = true; } X.z = zonasFreno(T, V); X.n++;
  }
  const u = Math.max(8, c.u), dec = Math.max(2, Math.min(e.freno / e.m, Math.min(e.muD, e.muT) * X.s * (G + e.kl / e.m * (.74 * u) ** 2)) * .82); if (J.linU) { J.linU[0] = dec; J.linU[2] = clamp(u * u / (2 * dec) * 1.35 + 55, 170, 460); const n = J.W.linea?.material.uniforms; if (n && nJug() < 2) { n.uDec.value = dec; n.uA.value = J.linU[2]; } }
}
// Tramos en los que hay que frenar: [nodo, longitud en nodos, cuánto se baja de velocidad]
function zonasFreno(T, V) {
  const N = T.N, ds = T.ds, F = i => { const a = V[mod(i, N)], b = V[mod(i + 1, N)]; return (a * a - b * b) / (2 * ds) > 2.2; }, Z = []; let a = 0; while (a < N && F(a)) a++; if (a >= N) return Z; const hueco = Math.round(26 / ds);
  for (let k = 0; k < N;) { if (!F(a + k)) { k++; continue; } let n = 1, h = 0, u = 0; while (k + n + h < N && h <= hueco) { if (F(a + k + n + h)) { n += h + 1; h = 0; } else h++; } u = V[mod(a + k, N)] - V[mod(a + k + n, N)]; if (n * ds > 14 && u > 3) Z.push([mod(a + k, N), n, u]); k += n + 1; } return Z;
}
