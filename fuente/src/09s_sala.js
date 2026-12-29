// ───────────────────────── La sala antes de la carrera: moderación, mensajes, votos y marcador ─────────────────────────
// Todo viaja en la presencia de cada persona (estado absoluto), así que quien llega tarde recibe también los últimos mensajes.
// Lo que dicen los demás no es de fiar: se limpia, se limita y se pinta siempre como texto. Solo se obedece a quien lleva la sala.
const VRED = () => NOVEDADES[0].v, REAC = ['👍', '👏', '😂', '😮', '🔥', '🏁'], PTS_SALA = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], MAXTX = 140;
// Identificador al azar de este navegador: sirve para reconocer a quien se ha bloqueado aunque cambie de nombre
if (!/^[a-z0-9]{16}$/.test(CFG.red.id || '')) { CFG.red.id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join(''); guarda(); }
if (!Array.isArray(CFG.red.bloq)) CFG.red.bloq = [];
const idOk = v => typeof v === 'string' && /^[a-z0-9]{16}$/.test(v) ? v : '', bloqueado = I => CFG.red.bloq.some(b => b.id && b.id === idOk(I.p?.u) || b.by && b.by === I.by);
const apto = I => I.p?.vr === VRED(), nomI = I => limpiaT(I?.p?.n) || 'Piloto', claveI = I => idOk(I.p?.u) || I.peer;
// ── Expulsar y bloquear ──
const saneaExp = L => Array.isArray(L) ? L.slice(-12).filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'number').map(e => [e[0].slice(0, 80), e[1], numF(e[2], 0, 2) | 0]) : [];
const echado = (S, peer, j) => (S.h ? S.exp : S.expR).some(e => e[0] === peer && e[1] === j);
function echa(I, cod) { const S = RED.sala; if (!S?.h || !I?.p) return; S.exp.push([I.peer, I.p.j, cod]); S.exp = S.exp.slice(-12); quitaPar(S, I.peer, cod === 2 ? 0 : 1); enviaRed(); S.firma = ''; pintaRed(); }
function bloquea(id, by, n) { if (!id && !by) return; const L = CFG.red.bloq.filter(b => !(id && b.id === id || by && b.by === by)); L.push({ id, by: by || '', n: limpiaT(n) || 'Piloto', d: Date.now() }); CFG.red.bloq = L.slice(-200); guarda(); pintaBloq(); }
function desbloquea(i) { CFG.red.bloq.splice(i, 1); guarda(); pintaBloq(); }
function quitaPar(S, peer, echado) { const I = S.P.get(peer); if (!I) return; S.P.delete(peer); if (J.red) seVa(peer); if (I.av) { sistema(echado ? `${nomI(I)} ha sido expulsado de la sala` : `${nomI(I)} ha salido`); if (!echado) { S.idos = [{ id: idOk(I.p?.u), by: I.by, n: nomI(I), t: ahora() }, ...S.idos.filter(q => q.id !== idOk(I.p?.u))].slice(0, 3); } } if (S.abre === peer) S.abre = ''; }
// Quien lleva la sala decide si alguien que acaba de llegar puede quedarse
function admite(S, I) { const k = I.peer + ':' + I.p.j; if (bloqueado(I)) { echa(I, 1); return false; } if (S.cfg.cerr && !S.vistos.has(k)) { echa(I, 2); return false; } return true; }
const MOTIVO = ['Quien lleva la sala te ha expulsado.', 'No puedes entrar en esta sala: quien la lleva te ha bloqueado.', 'Esa sala está cerrada: quien la lleva no deja entrar a nadie más.'];
function meEchan(cod) { const S = RED.sala; RED.veto = { cod: S.cod, t: performance.now() + (cod ? 5000 : 30000), m: MOTIVO[cod] }; saleSala(); RED.aviso = MOTIVO[cod]; if (J.red) mensaje('Fuera de la sala', 'Sigues en pista sin los demás', 4); pintaRed(); }
function cede(I) { const S = RED.sala; if (!S?.h || J.red || !apto(I)) return; S.da = [I.peer, S.h.e + 1]; S.tDa = performance.now(); S.abre = ''; enviaRed(); }
function tomaSala(S, e) { S.h = { e }; S.cfg = S.cfgR || cfgSala(); S.nom = S.nomR; S.pub = S.pubR; S.exp = S.expR.slice(); S.da = null; }
// ── Mensajes ──
const sistema = t => { const S = RED.sala; if (S) apuntaMsg(S, { s: 1, t, h: ahora() }); };
function apuntaMsg(S, e, avisa) { S.chat.push(e); S.chat.sort((a, b) => a.h - b.h); if (S.chat.length > 90) S.chat = S.chat.slice(-90); S.nCh = (S.nCh || 0) + 1; if (avisa && !e.yo) { pitido(880, .05, .05); if (!salaVisible()) { S.sinLeer = (S.sinLeer || 0) + 1; if (!(J.red && J.estado === 'carrera')) avisaMensaje(e); } if (J.red && J.colaDir && J.fase !== 'intro') dirCarrera(e.q, e.t, 'azul', 3.5); } pintaRed(); pintaChatParrilla(); insignia(); }
function dice(q, t) { sistema(q === 'Sala' ? t : `${q}: ${t}`); if (J.red && J.colaDir) dirCarrera(q, t, 'azul', 3); pitido(880, .05, .05); }
const libre = S => (S.h ? S.cfg : S.cfgR)?.chat !== 'frases', permitido = (S, t) => libre(S) || FRASES.includes(t) || REAC.includes(t);
function enviaChat(t) {
  const S = RED.sala; t = limpiaT(t, MAXTX); if (!S || !t || !permitido(S, t) || S.tx && performance.now() - S.tx < 600) return false; S.tx = performance.now(); S.wT = 0; const h = Math.round(ahora()); S.mios.push([++S.nm, t, h]); S.mios = S.mios.slice(-5);
  while (S.mios.length > 1 && new TextEncoder().encode(JSON.stringify(S.mios)).length > 1500) S.mios.shift(); apuntaMsg(S, { q: nomRed(), k: colOk(CFG.red.k || pintDe(coRed()).color), t, h, yo: 1 }); enviaRed(); return true;
}
function leeChat(S, I) {
  const M = I.p.m; if (!Array.isArray(M)) return; const t = ahora(), alLlegar = I.mi === undefined, v = I.mi || 0; I.mi = v; if (!M.length) return; const of = offDe(I), mudo = S.mudos.has(claveI(I)); for (const m of M.slice(-5)) {
    if (!Array.isArray(m) || typeof m[0] !== 'number' || m[0] <= v) continue; I.mi = Math.max(I.mi, m[0]); const x = limpiaT(m[1], MAXTX); if (!x || mudo || !permitido(S, x)) continue; I.fl = (I.fl || []).filter(q => t - q < 10000); if (I.fl.length > 9) continue; I.fl.push(t); const h = clamp(numF(m[2], 0, 1e15, t) - of, t - 36e5, t);
    apuntaMsg(S, { q: nomI(I), k: colOk(I.p.k), t: x, h, p: I.peer }, !(alLlegar && t - h > 5000));
  }
}
const mensajesQueVan = S => J.red ? S.mios.filter(m => ahora() - m[2] < 12000).slice(-2) : S.mios;
const salaVisible = () => (RED.sala?.tor ? ES.tab === 'torneo' : ES.tab === 'multi' && J.multiV === 'red') && J.estado === 'menu' && !document.hidden;
function insignia() { const b = $('tab-multi'), n = RED.sala?.sinLeer || 0; if (n) b.dataset.pend = n > 9 ? '9+' : n; else delete b.dataset.pend; pintaEnSala(); }
// ── Puntos de la noche: cada uno lleva los suyos mientras siga en la sala ──
function anotaSala(p, aband) { const S = RED.sala; if (!S || !J.red || S.ptId === J.red.id || (J.humanos?.length || 0) < 2) return; S.ptId = J.red.id; S.pt[2]++; if (!aband) { S.pt[0] += PTS_SALA[p - 1] || 0; if (p === 1) S.pt[1]++; } }
const saneaPt = q => Array.isArray(q) ? [numF(q[0], 0, 99999) | 0, numF(q[1], 0, 999) | 0, numF(q[2], 0, 999) | 0] : [0, 0, 0];
// ── Salida automática ──
function cuentaSala(S, t) {
  if (!S.h || J.red) return; const L = [...S.P.values()].filter(I => apto(I) && !I.p.a), si = S.cfg.sola && L.length && !S.enCarrera && !document.hidden && L.every(I => I.p.l); if (!si) { if (S.cd) { S.cd = 0; enviaRed(); } return; } if (!S.cd) { S.cd = Math.round(t + 10000); enviaRed(); } else if (t >= S.cd) { S.cd = 0; S.l = 1; empiezaRed(); }
}
function faltaSala(S, h) { if (S.enCarrera) return 0; const T = h === 'yo' ? S.cd : h && h.p?.h?.cd ? numF(h.p.h.cd, 0, 1e15) - offDe(h) : 0, s = T ? Math.ceil((T - ahora()) / 1000) : 0; return s > 0 && s <= 12 ? s : 0; }
// ── Pintado de la sala ──
const nodo = (e, c, t) => { const q = document.createElement(e); if (c) q.className = c; if (t !== undefined) q.textContent = t; return q; };
const botonS = (t, f, c = 'min') => { const b = nodo('button', c, t); b.type = 'button'; b.onclick = f; return b; };
function accionesDe(S, I, soy) {
  const d = nodo('div', 'acc'), k = claveI(I), cierra = f => () => { f(); S.abre = ''; S.firma = ''; pintaRed(); pintaPausaRed(true); };
  d.append(botonS(S.mudos.has(k) ? 'Volver a leer sus mensajes' : 'Silenciar mensajes', cierra(() => S.mudos.has(k) ? S.mudos.delete(k) : S.mudos.add(k))));
  if (soy) { if (!J.red && apto(I)) d.append(botonS('Darle el mando de la sala', () => cede(I))); d.append(botonS('Expulsar', cierra(() => echa(I, 0)), 'min mal'), botonS('Bloquear', cierra(() => { bloquea(idOk(I.p?.u), I.by, nomI(I)); echa(I, 1); }), 'min mal')); } return d;
}
function pintaSala(S) {
  const h = hostDe(S), soy = h === 'yo', cfg = soy ? S.cfg : S.cfgR || cfgSala(); S.sinLeer = 0; insignia(); $('salaT').textContent = (soy ? S.nom : S.nomR) || 'Sala'; $('salaC').textContent = S.cod; $('salaP').textContent = cfg.cerr ? 'Cerrada: no entra nadie más' : (soy ? S.pub : S.pubR) ? 'Pública: aparece en la lista' : 'Privada: solo se entra con el código';
  const L = [...S.P.values()].sort((a, b) => numF(a.p?.j, 0, 1e15) - numF(b.p?.j, 0, 1e15)), P = [{ n: nomRed(), c: coRed(), k: colOk(CFG.red.k || pintDe(coRed()).color), l: S.l, h: soy, yo: 1, pt: S.pt, ok: 1 }, ...L.map(I => ({ i: I.peer, n: nomI(I), c: COCHES.some(f => f.id === I.p?.c) ? I.p.c : 'gt3', k: colOk(I.p?.k), l: I.p?.l ? 1 : 0, h: h === I, ms: Math.round((I.rtt || 0) / 20) * 10, rv: I.via === 'reserva' ? 1 : 0, r: I.p?.r ? 1 : 0, a: I.p?.a ? 1 : 0, lu: LUGARES[I.p?.lu] || '', pt: saneaPt(I.p?.pt), ok: apto(I) ? 1 : 0, mu: S.mudos.has(claveI(I)) ? 1 : 0 }))], idos = soy ? S.idos.filter(q => ahora() - q.t < 180000 && (q.id || q.by) && !CFG.red.bloq.some(b => b.id && b.id === q.id)) : [];
  const f = JSON.stringify([P, S.abre, soy, idos.map(q => q.n)]); if (f !== S.firma) {
    S.firma = f; const g = $('salaJ'), foco = document.activeElement?.dataset?.op; g.textContent = ''; for (const p of P) {
      const d = nodo('div', 'pil' + (S.abre && S.abre === p.i ? ' abre' : '')), i = nodo('i'), e = nodo('em', p.h || p.l ? 'si' : '', !p.ok ? 'Otra versión: que recargue la página' : p.r ? 'En carrera' : p.a ? 'Ausente' : p.lu ? p.lu : p.h ? 'Lleva la sala' : p.l ? 'Preparado' : 'Aún no'); i.style.background = p.k;
      if (p.lu && p.ok && !p.r && !p.a) e.className = 'fue'; const x = [(p.lu || p.a) && (p.h ? 'lleva la sala' : p.l ? 'preparado' : ''), fichaDe(p.c).nombre]; if (p.ms) x.push(`${p.ms} ms`); if (p.rv) x.push('conexión de reserva'); if (p.pt[2]) x.push(`${p.pt[0]} pts`, p.pt[1] ? `${p.pt[1]} ${p.pt[1] === 1 ? 'victoria' : 'victorias'}` : ''); if (p.mu) x.push('silenciado'); d.append(i, nodo('b', '', p.n + (p.yo ? ' (tú)' : '')), e, nodo('span', '', x.filter(Boolean).join(' · ')));
      if (!p.yo) { const o = botonS('Opciones', () => { S.abre = S.abre === p.i ? '' : p.i; pintaRed(); }, 'min op'); o.dataset.op = p.i; o.setAttribute('aria-expanded', S.abre === p.i); o.setAttribute('aria-label', `Opciones de ${p.n}`); d.append(o); if (S.abre === p.i) { const I = S.P.get(p.i); if (I) d.append(accionesDe(S, I, soy)); } } g.append(d); if (foco && foco === p.i) d.querySelector('.op')?.focus();
    }
    const q = $('salaIdos'); q.textContent = ''; q.hidden = !idos.length; for (const z of idos) { const d = nodo('p', 'nota', `${z.n} ha salido. `); d.append(botonS('Bloquear', () => { bloquea(z.id, z.by, z.n); S.idos = S.idos.filter(k => k !== z); pintaRed(); }, 'enl')); q.append(d); }
  }
  pintaMensajes(S, $('salaCh')); const w = L.filter(I => I.p?.w && !S.mudos.has(claveI(I))).map(nomI); $('salaW').textContent = w.length ? w.length > 2 ? 'Varias personas están escribiendo…' : `${w.join(' y ')} ${w.length > 1 ? 'están' : 'está'} escribiendo…` : ''; $('salaF').hidden = !libre(S); $('salaAv').textContent = !libre(S) ? 'Quien lleva la sala solo permite frases hechas.' : (soy ? S.pub : S.pubR) ? 'En una sala pública puede entrar cualquiera: no compartas datos personales.' : '';
  // votos
  { const V = new Map(), mete = c => { if (cat.some(q => q.id === c && !q.propio)) V.set(c, (V.get(c) || 0) + 1); }; mete(S.v); L.forEach(I => mete(I.p?.v)); const O = [...V].sort((a, b) => b[1] - a[1]), k = JSON.stringify([O, cfg.circuito, soy, cfg.modo]); if (k !== S.fVo) { S.fVo = k; const g = $('salaVo'); g.textContent = ''; for (const [c, n] of O.slice(0, 4)) { const d = nodo('div'), nm = cat.find(q => q.id === c).name; d.append(nodo('b', '', nm), nodo('em', '', `${n} ${n === 1 ? 'voto' : 'votos'}`)); if (c === cfg.circuito) d.append(nodo('span', '', 'Elegido')); else if (soy && cfg.modo !== 'campeonato') d.append(botonS('Poner este', () => { S.cfg = sanea({ ...S.cfg, circuito: c }); latido(); })); else d.append(nodo('span')); g.append(d); } if (!O.length) g.append(nodo('p', 'nota', 'Aún no ha votado nadie.')); } if (document.activeElement !== $('salaV')) $('salaV').value = S.v || ''; }
  fichasModo($('salaMo'), cfg.modo, soy, q => { S.cfg = sanea({ ...S.cfg, modo: q }); latido(); }); $('salaMd').textContent = MODM[cfg.modo][1]; muestraCamposM($('salaCa'), cfg.modo); pintaCp(S, cfg, soy);
  for (const el of document.querySelectorAll('[data-sala]')) { const k = el.dataset.sala; el.disabled = !soy; if (document.activeElement !== el) { if (el.type === 'checkbox') el.checked = !!cfg[k]; else if (el.value !== String(cfg[k])) el.value = cfg[k]; } }
  $('salaR').textContent = soy ? '' : 'Las reglas las decide quien lleva la sala.'; const l = L.filter(I => I.p?.l && !I.p.a && apto(I)).length, s = faltaSala(S, h); if (s && s <= 3 && s !== S.pi) pitido(520, .08, .06); S.pi = s; $('salaIr').textContent = soy ? s ? `Empezar ya (${s})` : l ? `Empezar con ${l + 1}` : 'Empezar' : S.l ? 'Preparado: esperando' : 'Estoy preparado'; $('salaIr').disabled = !!S.enCarrera && soy;
  $('salaN').textContent = S.enCarrera ? 'Hay una carrera en marcha. Entrarás en la siguiente.' : s ? `Todos preparados: la carrera empieza en ${s} s.` : soy ? cfg.sola ? 'La carrera empezará sola cuando todos estén preparados. También puedes empezar tú.' : 'Salen quienes estén preparados. Si no hay nadie más, corres contra la IA.' : S.l ? cfg.sola ? 'La carrera empezará cuando todos estén preparados.' : 'La carrera empezará cuando lo decida quien lleva la sala.' : '';
}
const resumenM = c => [MODM[c.modo][0], cat.find(q => q.id === c.circuito)?.name || 'Circuito', c.modo === 'carrera' || c.modo === 'campeonato' ? `${c.vueltas} ${c.vueltas === 1 ? 'vuelta' : 'vueltas'}` : SINCHOQUE.includes(c.modo) ? `${c.min} minutos` : ''].filter(Boolean).join(', ');
function pintaCp(S, cfg, soy) { const el = $('salaCp'), c = cfg.modo === 'campeonato' && cpDe(S); el.hidden = !c; if (!c) { S.fCp = ''; return; } const T = tablaCp(S), fin = c.r >= c.cal.length, k = JSON.stringify([c.r, c.cal, T.map(q => [q.n, q.p, q.v]), soy]); if (k === S.fCp) return; S.fCp = k; el.textContent = ''; const nm = i => cat.find(q => q.id === c.cal[i])?.name || c.cal[i]; el.append(nodo('b', '', fin ? T[0]?.p ? `Campeonato para ${T[0].n}` : 'Campeonato terminado' : `Carrera ${c.r + 1} de ${c.cal.length}: ${nm(c.r)}`)); const ol = nodo('ol'); c.cal.forEach((q, i) => ol.append(nodo('li', i < c.r ? 'ya' : i === c.r ? 'hoy' : '', nm(i)))); el.append(ol); if (c.r) { const g = nodo('div', 'cpT'); T.forEach((q, i) => { const d = nodo('p', q.yo ? 'yo' : '', ''); d.append(nodo('span', '', `${i + 1}. ${q.n}`), nodo('b', '', `${q.p} pts`)); g.append(d); }); el.append(g); } if (soy && c.r) el.append(botonS('Empezar otro campeonato', () => { nuevoCp(S); latido(); }, 'enl')); }
function pintaMensajes(S, el, n = 90) {
  if (el._n === S.nCh && el._s === S) return; const abajo = el.scrollHeight - el.scrollTop - el.clientHeight < 40 || el._s !== S; el._n = S.nCh; el._s = S; el.textContent = ''; for (const e of S.chat.slice(-n)) { const d = nodo('p', e.s ? 'sis' : e.yo ? 'mio' : ''); if (e.s) d.textContent = e.t; else { const b = nodo('b', '', e.q); b.style.setProperty('--k', e.k); d.append(b, nodo('time', '', new Date(e.h).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })), nodo('span', REAC.includes(e.t) ? 'gr' : '', e.t)); } el.append(d); } if (abajo) el.scrollTop = el.scrollHeight;
}
function pintaBloq() { const L = CFG.red.bloq, el = $('redBloq'); el.hidden = !L.length; $('redBloqN').textContent = `Personas bloqueadas (${L.length})`; const g = $('redBloqL'); g.textContent = ''; L.forEach((b, i) => { const d = nodo('div'); d.append(nodo('b', '', b.n), nodo('span', '', `desde el ${new Date(b.d).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}`), botonS('Desbloquear', () => desbloquea(i))); g.append(d); }); }
// ── En la parrilla, mientras los demás cargan ──
function pintaChatParrilla() { const el = $('hChat'), S = RED.sala, ve = !!(S && J.red && J.fase === 'intro' && J.estado === 'carrera'); if (el.hidden === ve) { el.hidden = !ve; if (!ve && document.activeElement === $('hChI')) $('hChI').blur(); } if (!ve) return; pintaMensajes(S, $('hChL'), 5); $('hChF').hidden = !libre(S); }
// ── En la pausa de una carrera en línea ──
function pintaPausaRed(solo) { const el = $('pRed'), S = RED.sala; $('pFinT').hidden = !(J.red && S?.h); if (solo && el.hidden) return; el.hidden = !(J.red && S); if (el.hidden) return; const soy = hostDe(S) === 'yo', g = $('pRedL'); g.textContent = ''; for (const I of [...S.P.values()].sort((a, b) => numF(a.p?.j, 0, 1e15) - numF(b.p?.j, 0, 1e15))) { const d = nodo('div', 'pil abre'), i = nodo('i'); i.style.background = colOk(I.p?.k); d.append(i, nodo('b', '', nomI(I)), nodo('em', '', I.p?.r === J.red.id ? 'En carrera' : 'En la sala'), accionesDe(S, I, soy)); g.append(d); } if (!S.P.size) g.append(nodo('p', 'nota', 'No queda nadie más en la sala.')); }
function enlazaSala() {
  const chips = (el, L, f) => { for (const t of L) el.append(botonS(t, () => f(t), '')); }; chips($('salaRe'), REAC, enviaChat); chips($('salaFr'), FRASES, enviaChat); chips($('pRedF'), [...REAC, ...FRASES], t => { if (enviaChat(t)) $('pSeguir').click(); });
  for (const [f, i] of [['salaF', 'salaTx'], ['hChF', 'hChI']]) { $(f).onsubmit = e => { e.preventDefault(); if (enviaChat($(i).value)) $(i).value = ''; }; $(i).oninput = () => { const S = RED.sala; if (S) { const v = !!$(i).value.trim(); if (v && !(S.wT && performance.now() - S.wT < 1500)) { S.wT = performance.now(); if (!J.red) enviaRed(); } if (!v) S.wT = 0; } }; }
  $('pFinT').onclick = terminaTodos; const v = $('salaV'); v.append(new Option('Sin votar', '')); for (const c of cat.filter(c => !c.propio)) v.append(new Option(c.name, c.id)); v.onchange = () => { const S = RED.sala; if (S) { S.v = v.value; v.blur(); latido(); } }; pintaBloq();
}
