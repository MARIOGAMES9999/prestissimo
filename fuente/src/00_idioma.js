// ───────────────────────── Idiomas ─────────────────────────
// El juego está escrito en español. El constructor envuelve cada texto con tr$ y aquí se busca su traducción; en español se devuelve tal cual.
// Un idioma nuevo es un archivo más en idiomas/ y una línea en IDIOMAS.
const IDIOMAS = { es: ['Español', 'es-ES', ','], en: ['English', 'en-GB', '.'], fr: ['Français', 'fr-FR', ','] };
const IDI = (() => { try { const c = JSON.parse(localStorage.getItem('vl_cfg') || '{}').idi; return IDIOMAS[c] ? c : 'es'; } catch { return 'es'; } })(), LOC = IDIOMAS[IDI][1], COMA = IDIOMAS[IDI][2], DIC = IDI === 'es' ? null : (typeof DATOS !== 'undefined' && DATOS.idiomas?.[IDI]) || {};
const _trC = new WeakMap(), ordinal = { en: n => { const v = +n; if (!(v > 0)) return String(n); const d = v % 100; return n + (d > 10 && d < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][v % 10] || 'th'); }, fr: n => +n > 0 ? n + (+n === 1 ? 'er' : 'e') : String(n) }[IDI] || (n => +n > 0 ? n + '.º' : String(n));
// Lo que va detrás de § solo aclara el sentido de una palabra repetida (Clasificación§tabla) y no se ve. tr$('texto') y tr$`texto con ${huecos}`. En el diccionario los huecos son {0}, {1}…, en el orden que pida cada idioma; {0|ord} escribe un ordinal
function tr$(s, ...v) {
  if (typeof s === 'string') { const t = DIC?.[s]; if (t !== undefined) return t; const j = s.indexOf('§'); return j < 0 ? s : s.slice(0, j); }
  if (!DIC) { let o = s[0]; for (let i = 0; i < v.length; i++) { let z = s[i + 1]; if (i === v.length - 1) { const j = z.indexOf('§'); if (j >= 0) z = z.slice(0, j); } o += v[i] + z; } return o; }
  let p = _trC.get(s); if (!p) { const k = s.map((x, i) => (i ? `{${i - 1}}` : '') + x).join(''), t = DIC[k] ?? k; p = t.split(/\{(\d+(?:\|ord)?)\}/); _trC.set(s, p); } let o = p[0]; for (let i = 1; i < p.length; i += 2) { const n = parseInt(p[i]), x = v[n]; o += (p[i].endsWith('ord') ? ordinal(x) : x) + p[i + 1]; } return o;
}
// La página ya viene escrita en español: se traduce una vez, antes de que nada la use
function traducePagina(raiz) {
  if (!DIC) return; document.documentElement.lang = IDI; const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode); for (const n of L) { if (/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) continue; const k = n.data.replace(/\s+/g, ' ').trim(), t = k && DIC[k]; if (t) n.data = n.data.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, a, b) => a + t + b); }
  for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'label']) for (const e of raiz.querySelectorAll(`[${a}]`)) { const t = DIC[e.getAttribute(a).replace(/\s+/g, ' ').trim()]; if (t) e.setAttribute(a, t); }
}
traducePagina(document.body); if (DIC) document.getElementById('btnPant').innerHTML = { en: 'Full<span> screen</span>', fr: 'Plein<span> écran</span>' }[IDI];
// Letra de cada neumático en el dibujo: B M D I L aquí, S M H I W en inglés, T M D I P en francés
const LETG = { en: { B: 'S', D: 'H', L: 'W' }, fr: { B: 'T', L: 'P' } }[IDI] || {}, letraG = k => LETG[k] || k;
const juntaY = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ({ en: ' and ', fr: ' et ' }[IDI] || ' y ') + L[L.length - 1];
function ponIdioma(k) { if (!IDIOMAS[k] || k === IDI) return; CFG.idi = k; guarda(); location.reload(); }
