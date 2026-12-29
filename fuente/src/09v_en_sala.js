// ───────────────────────── Estar en una sala mientras miras otra cosa: dónde anda cada uno, avisos de mensajes y una sola carrera a la vez ─────────────────────────
const LUGARES = { ini: 'En el menú principal', gar: 'En el garaje', cir: 'Mirando circuitos', car: 'Preparando otra cosa', pal: 'En el palmarés', ret: 'En los retos', aju: 'En los ajustes', loc: 'En pantalla partida', pil: 'En Carrera de piloto', man: 'En Mánager', esc: 'En la escuela', con: 'En los controles' };
function dondeEstoy() { // vacío si está mirando la sala o corriendo con ella
  if (J.red || !RED.sala || J.estado !== 'menu') return ''; if (CTL.on) return 'con'; if (!$('escuela').hidden) return 'esc'; if (HUB.on) return HUB.t === 'man' ? 'man' : 'pil'; if (ES.tab === 'multi') return J.multiV === 'red' ? '' : 'loc'; return { inicio: 'ini', coche: 'gar', circuito: 'cir', torneo: '', carrera: 'car', palmares: 'pal', hoy: 'ret', ajustes: 'aju' }[ES.tab] ?? 'ini';
}
const nomSala = S => limpiaT(S.h ? S.nom : S.nomR, 24) || 'Sala', cierraVelos = () => { if (CTL.on) cierraControles(); if (SON.demo) paraDemo(); document.querySelectorAll('.velo.dlg').forEach(e => e.remove()); for (const k of ['escuela', 'lecFin', 'retado', 'estreno', 'novedades', 'instala', 'momentos', 'momFin', 'musica']) $(k).hidden = true; };
function vuelveASala() { cierraVelos(); ES.solo = ''; if (RED.sala?.tor) { pestana('torneo'); return pintaEnSala(); } pestana('multi'); vistaMulti('red'); $('salaTx').focus({ preventScroll: true }); pintaEnSala(); }
// ── Aviso de mensaje y recordatorio de que sigues en la sala ──
let tAvS = 0, avSPend = null;
function avisaMensaje(e) { if (document.hidden) { avSPend = e; return; } avSPend = null; $('avSq').textContent = e.q; $('avSq').style.setProperty('--k', e.k); $('avSt').textContent = e.t; $('avSala').hidden = false; clearTimeout(tAvS); tAvS = setTimeout(() => { $('avSala').hidden = true; }, 7000); pintaEnSala(); }
function pintaEnSala() {
  const S = RED.sala, n = S?.sinLeer || 0, ve = !!S && !document.hidden && J.estado === 'menu' && !salaVisible(), b = $('enSalaB'), t = S ? `En «${nomSala(S)}» · ${S.P.size + 1} ${S.P.size ? 'personas' : 'persona'}` : ''; if (b.hidden === ve) b.hidden = !ve; if (ve && b._t !== t + n) { b._t = t + n; $('enSalaT').textContent = t; $('enSalaN').hidden = !n; $('enSalaN').textContent = n > 9 ? '9+' : n; b.setAttribute('aria-label', `${t}${n ? `, ${n} sin leer` : ''}. Volver a la sala`); }
  if ((!S || salaVisible()) && !$('avSala').hidden) $('avSala').hidden = true; const nT = n + sinLeerA(), ti = (nT ? `(${nT}) ` : '') + 'Prestissimo'; if (document.title !== ti) document.title = ti;
}
// ── En una sala no se puede empezar otra carrera: hay que volver o salir ──
function enOtraSala(sigue, deshace) {
  if (!RED.sala || J.red) return false; const S = RED.sala, n = S.P.size; RED.deshace = deshace || null;
  pregunta('Estás en una sala', `Sigues en «${nomSala(S)}»${n ? ` con ${n === 1 ? 'otra persona' : `otras ${n} personas`}` : ''}. Para correr por tu cuenta, antes tienes que abandonarla.${S.h && n ? ' La sala no se cierra: pasará a llevarla otra persona.' : ''}`, ['Volver a la sala', 'Abandonar la sala y correr', 'Cancelar']).then(i => { const d = RED.deshace; RED.deshace = null; if (i === 1) { saleSala(); return sigue(); } d?.(); if (i === 0 && RED.sala) vuelveASala(); }); return true;
}
function deshaceSalida() { finReto(); J.ev = J.vuelveA = J.humanos = J.sigue = J.mm = null; J.semR = undefined; J.justo = 0; }
// Quien lleva la sala da la salida: se cierra lo que hubiera abierto
function dejaTodo() { const d = RED.deshace; RED.deshace = null; d?.(); cierraVelos(); if (HUB.on || ES.tab !== 'multi' && !(RED.sala?.tor && ES.tab === 'torneo')) { ES.solo = ''; pestana('multi'); } }
function enlazaEnSala() { $('enSalaB').onclick = $('avSalaB').onclick = vuelveASala; $('avSalaX').onclick = () => { $('avSala').hidden = true; }; document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (avSPend && RED.sala && !salaVisible() && !(J.red && J.estado === 'carrera')) avisaMensaje(avSPend); avSPend = null; pintaEnSala(); } }); }
