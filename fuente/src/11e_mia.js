// ───────────────────────── Tu escudería del Mánager, también fuera del Mánager ─────────────────────────
// Corre con la pintura, el motor y el nivel que tenga hoy en tu partida: si mejoras el coche en la fábrica, aquí también mejora
let _mia; const olvidaMia = () => { _mia = undefined; };
function miaEscu() { if (HUB.W?.tipo === 'man') { const W = HUB.W, e = W.eq?.[W.yo?.eq]; return e ? { W, e } : null; } if (_mia === undefined) { const W = leeMundo('man'), e = W?.eq?.[W.yo.eq]; _mia = e ? { W, e } : null; } return _mia; }
const hayMia = () => !!miaEscu(), usaMia = (id = CFG.coche) => id === 'f1h' && CFG.escu?.f1h === '@mia' && hayMia(), nivelMia = () => { const m = miaEscu(); return m ? fuerza(m.e.st) : 0; };
function fichaMia() { const j = J.justo; J.justo = 1; try { return fichaEq('f1', miaEscu().e.st); } finally { J.justo = j; } }
const fichaBase = () => { const j = J.justo; J.justo = 1; try { return fichaEq('f1', null); } finally { J.justo = j; } };
function cfMia() { const { W, e } = miaEscu(), p = pintDe('f1h'), k = p.casco; return { ...cfEquipo(W, e, 0), numero: p.numero || 1, casco: k?.a ? k : { a: e.c[1], b: e.c[0], c: e.c[2] || '#101215', d: 'banda' } }; }
const fichaYo = id => usaMia(id) && !J.reto && !J.semana && !J.justo ? fichaMia() : fichaAjustada(id);
const jugMia = () => { const { e } = miaEscu(); return { f: fichaYo('f1h'), g: { eq: e.id, eqN: e.n, car: e.st, mia: 0 } }; };
// Tu compañero de equipo y el resto de la parrilla: sin quien ya corre para ti ni la escudería a la que sustituyes
function companeroMio() { const { W, e } = miaEscu(), p = pilotosDe(W, e.id).sort((a, b) => nivelP(b.st) - nivelP(a.st))[0]; return p ? { id: p.id, eq: e.id, eqN: e.n, n: apellido(p.n), cf: { ...cfDe(W, p), cam: '#f2c21a' }, st: p.st, car: e.st } : null; }
function fueraPorMia(L) { const { W, e } = miaEscu(), P = pilotosDe(W, e.id), nom = new Set(P.map(p => p.n)); return L.filter(q => q[4] !== e.id && !nom.has(q[1])); }
// Si no hay ninguna, se crea en el Mánager y se vuelve aquí
async function creaMia() { const i = await pregunta('Todavía no tienes escudería', 'Fúndala en el Mánager: nombre, colores, motor y pilotos. Tardas un minuto y después podrás correr con ella en cualquier modo, con el nivel que vaya teniendo.', ['Crear mi escudería', 'Ahora no']); if (i) return false; J.trasMia = CFG.modo; (CFG.escu ??= {}).f1h = '@mia'; CFG.coche = 'f1h'; guarda(); cierraVelos?.(); abreHub('man'); return true; }
async function vuelveConMia() { const m = J.trasMia; J.trasMia = null; if (await pregunta(`${miaEscu().e.n} ya existe`, 'Puedes correr ya con ella o quedarte en la fábrica.', ['Correr con ella', 'Quedarme en el Mánager'])) return; HUB.on = 0; $('hub').hidden = true; ES.vista = null; entraModo(MODOS2[m] ? m : 'carrera'); pestana('coche'); eligeMia(); }
async function eligeMia() { if (!hayMia()) return creaMia(); (CFG.escu ??= {}).f1h = '@mia'; eligeCoche('f1h'); pintaEscu(); return true; }
function pintaMia(c) { // tarjeta con el estado de tu escudería en el garaje
  const { W, e } = miaEscu(), L = ordenFuerza(W, 'f1'), pos = L.indexOf(e) + 1, d = UI('div.miaC', UI('b', e.n), UI('p', `Nivel ${nf(fuerza(e.st), 1)} · ${pos}.º coche de la parrilla`), UI('div.miaS', ZST.map(z => filaB(NST[z], e.st[z], colorE(e))))); d.style.setProperty('--eq', colorE(e)); mete(c, d, UI('p.nota', `Es el coche que tienes ahora mismo en el Mánager (temporada ${W.temp}). Para mejorarlo o cambiar la pintura, ve a la fábrica. Las demás escuderías corren con su nivel real.`), UI('button.sec', { type: 'button', onclick: () => abreHub('man') }, 'Ir al Mánager'));
}
