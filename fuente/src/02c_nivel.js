// ───────────────────────── Dificultad de la IA, del 1 al 120 ─────────────────────────
// Las cuatro de siempre caen en 25, 50, 75 y 100. De 100 a 120 el coche es el mismo y corre lo mismo en recta: lo que cambia es el piloto, que frena más tarde,
// sale antes de las curvas, apenas falla y no da un respiro. Por debajo de 25 tampoco va a fondo en las rectas.
const NIVPER = 4, NOMN = ['Fácil', 'Media', 'Difícil', 'Leyenda'], ESCN = { mg: [[1, .52], [25, .72], [50, .82], [75, .91], [100, .985]], xp: [[1, .5], [25, .8], [50, 1], [75, 1.25], [100, 1.5], [120, 2]], ref: [[1, 1.2], [25, 1.14], [50, 1.1], [75, 1.065], [100, 1.035], [120, 1.015]] };
const deEscala = (k, n) => { const L = ESCN[k]; let i = 1; while (i < L.length - 1 && n > L[i][0]) i++; const [a, x] = L[i - 1], [b, y] = L[i]; return x + (y - x) * clamp((n - a) / (b - a), 0, 1); };
// Hasta dónde aguanta cada vehículo en manos de la IA (medido): adherencia que puede usar y cuánto admite apurar frenadas y salidas
const TECHO = { f1h: [1.05, 1], f1v10: [1.05, 1], f2: [1.045, 1], fe: [1.035, 1], lmh: [1.03, 1], gt3: [1.01, 1], hyper: [1.02, 1], super: [1.015, 1], ev: [1.01, 1], tcr: [1.015, 1], f67: [1.02, 1], kart: [1.03, 1], jdm: [1, 1], muscle: [1, .5], rally: [1.01, .3], clasico: [.995, 0], suv: [1, 0], camion: [.99, 0], motogp: [.99, 0] };
const margenIA = (n, id) => n <= 100 ? deEscala('mg', n) : lerp(.985, (TECHO[id] || TECHO.super)[0], (n - 100) / 20);
const sanoN = n => clamp(Math.round(+n) || 85, 1, 120), nivelIA = (k = CFG.nivel, n = CFG.nivN) => k === NIVPER ? sanoN(n) : 25 + 25 * clamp(+k || 0, 0, 3);
// El que toca en esta carrera: el del evento, el que se adapta o el elegido
const nivelCarrera = () => J.ev ? J.ev.niv ?? 75 : CFG.nivAuto && !J.red && !J.humanos && !J.reto && !J.momento ? 25 + 25 * clamp(CFG.nivA ?? CFG.nivel, 0, 3) : nivelIA();
const proDe = n => clamp((n - 100) / 20, 0, 1), vivezaN = n => n < 25 ? .86 + .14 * (n - 1) / 24 : 1, gradoDe = n => clamp((n - 25) / 25, -1, 3.8);
const opcNivel = () => [...NOMN.map((n, i) => [i, n]), [NIVPER, 'Personalizada']];
const dichoN = n => { const i = Math.floor(n / 25) - 1; return n > 115 ? 'Al límite: vueltas casi perfectas, sin fallos ni respiro' : n > 100 ? 'Más difícil que Leyenda' : n < 25 ? 'Más fácil que Fácil' : n % 25 === 0 ? [`Como Fácil`, 'Como Media', 'Como Difícil', 'Como Leyenda'][i] : ['Entre Fácil y Media', 'Entre Media y Difícil', 'Entre Difícil y Leyenda'][i]; };
// Barra con las cuatro dificultades marcadas. «al» recibe el número al soltar
function barraNivel(v, al, atr = {}) {
  const o = UI('output'), d = UI('small'), i = UI('input', { type: 'range', min: '1', max: '120', step: '1', value: String(sanoN(v)), 'aria-label': 'Dificultad de la IA, del 1 al 120', ...atr }), pinta = () => { const n = +i.value; o.textContent = n; d.textContent = dichoN(n); i.setAttribute('aria-valuetext', `${n}. ${dichoN(n)}`); e.dataset.pro = n > 100 ? 1 : 0; }, da = s => () => { if (i.disabled) return; const n = clamp(+i.value + s, 1, 120); if (n === +i.value) return; i.value = n; pinta(); i.dispatchEvent(new Event('change', { bubbles: true })); };
  const e = UI('div.nvP', UI('div.nvC', UI('span', 'Del 1 al 120'), UI('button.sec', { type: 'button', 'aria-label': 'Un punto menos', onclick: da(-1) }, '−'), o, UI('button.sec', { type: 'button', 'aria-label': 'Un punto más', onclick: da(1) }, '+')), i, UI('div.nvE', { 'aria-hidden': 'true' }, NOMN.map((t, k) => UI('span', { style: { left: `${(24 + 25 * k) / 119 * 100}%` } }, t))), d);
  i.addEventListener('input', pinta); if (al) i.addEventListener('change', () => al(+i.value)); e.pon = n => { i.value = sanoN(n); pinta(); }; e.barra = i; pinta(); return e;
}
const verNivP = () => { $('nivP').hidden = CFG.nivAuto || CFG.nivel !== NIVPER; };
