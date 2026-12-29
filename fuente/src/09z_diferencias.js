// ───────────────────────── Diferencias en segundos, como en un circuito de verdad ─────────────────────────
// La distancia dividida por tu velocidad engaña: en una horquilla, el de delante parece irse aunque esté igual de cerca. Aquí se mide
// lo que miden los sensores del asfalto: cuánto tiempo pasa desde que un coche cruza un punto hasta que el siguiente cruza ese mismo punto.
const PDIF = 10; // metros entre puntos de paso
function iniciaDifs() { const n = Math.ceil(J.T.L * 1.15 / PDIF) + 16; for (const c of J.coches) c.dif = { n, m: new Int32Array(n).fill(-1e9), t: new Float64Array(n), p: null, tp: 0 }; J.difT = -9; }
function grabaDifs() { // una vez por paso de simulación, después de calcular el avance de cada coche
  const t = J.tCar; for (const c of J.coches) {
    const D = c.dif; if (!D || c.fuera) continue; const p = c.prog; if (D.p === null || p < D.p - 60 || p > D.p + 260 || t < D.tp) { D.p = p; D.tp = t; continue; } if (p <= D.p) { D.tp = t; continue; }
    const a = Math.floor(D.p / PDIF) + 1, b = Math.floor(p / PDIF); for (let k = a; k <= b; k++) { const i = mod(k, D.n); D.m[i] = k; D.t[i] = lerp(D.tp, t, (k * PDIF - D.p) / (p - D.p)); } D.p = p; D.tp = t;
  }
}
const pasoPor = (c, k) => { const D = c.dif, i = mod(k, D.n); return D.m[i] === k ? D.t[i] : NaN; };
// Segundos que lleva a por delante de b. Si uno de los dos aún no ha pasado por ahí (la parrilla), se estima con el ritmo normal de ese tramo
function difSeg(a, b) {
  if (a === b) return 0; const d = a.prog - b.prog; if (d < 0) return -difSeg(b, a); if (a.fin && b.fin) return Math.max(0, b.fin - a.fin); if (a.dif) { const x = b.prog / PDIF, k = Math.floor(x), t0 = pasoPor(a, k), t1 = pasoPor(a, k + 1), t = isNaN(t1) ? t0 : isNaN(t0) ? t1 : lerp(t0, t1, x - k); if (!isNaN(t)) return Math.max(0, J.tCar - t); }
  const T = J.T, V = J.perfilYo?.V; let s = 0; for (let x = 0; x < Math.min(d, 900); x += 12) s += 12 / Math.max(14, V ? V[(b.idx + Math.round(x / T.ds)) % T.N] * .9 : 40); return d > 900 ? s * d / 900 : s;
}
// Texto para una fila de la tabla, visto desde el coche c. Se refresca unas tres veces por segundo para que se pueda leer
const difTx = (c, q) => { const dp = c.prog - q.prog, L = J.T.L; if (Math.abs(dp) > L * 1.02) return `${dp < 0 ? '−' : '+'}${Math.floor(Math.abs(dp) / L)} v`; const s = Math.abs(difSeg(q, c)); return `${dp > 0 ? '+' : '−'}${s < 100 ? s.toFixed(1).replace('.', COMA) : tiempo(s).slice(0, -4)}`; };
function filaDif(c, q) { const h = Math.floor(J.t * 3), k = c.rid + '|' + h; if (q.dK !== k) { q.dK = k; q.dTx = difTx(c, q); } return q.dTx; }
// Hace cuánto pasó un coche por el punto que ha dejado d metros atrás, aunque vaya con vueltas de más o de menos
const haceDe = (o, d) => { if (!o.dif) return null; const t = pasoPor(o, Math.round((o.prog - d) / PDIF)); return isNaN(t) ? null : J.tCar - t; };
