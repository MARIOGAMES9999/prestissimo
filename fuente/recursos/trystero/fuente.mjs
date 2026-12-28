// Salas por conexión directa entre navegadores (WebRTC) para la edición abierta. Usa Trystero (MIT, Dan Motzenbecker):
// unos repetidores públicos presentan a los navegadores entre sí, con los datos cifrados, y desde ahí la carrera va de equipo a equipo.
import { joinRoom } from 'trystero';
const ID = 'carreras-vl-1';
async function canal(nombre, clave) {
  const cfg = { appId: ID, identity: 'none' }; if (clave) cfg.password = clave; if (globalThis.CONEXION_REPETIDORES) cfg.relayConfig = { urls: globalThis.CONEXION_REPETIDORES };
  const r = joinRoom(cfg, nombre), act = r.makeAction('p'), P = new Map(), F = new Set(), C = new Set(); const yo = (await r.getSelf()).peerId; let mio = {}, env = {}, foto = [], pend = 0, rep = 0, ok = false, vivo = true;
  const ficha = (peer, presence) => Object.freeze({ peer, by: null, isMe: peer === yo, sameTab: peer === yo, kind: 'viewer', guest: false, presence, updatedAt: Date.now() });
  const avisa = () => { if (rep) return; const hace = () => { rep = 0; foto = Object.freeze([...P.values()]); for (const f of [...F]) f({ peers: foto, joined: [], left: [], updated: [] }); }; rep = 1; if (document.hidden) setTimeout(hace, 0); else queueMicrotask(hace); };
  const lista = () => { if (!ok) { ok = true; C.forEach(f => f(true)); } }; P.set(yo, ficha(yo, {})); foto = Object.freeze([...P.values()]);
  act.onMessage((m, { peerId }) => { if (!m || typeof m !== 'object' || !vivo) return; const a = P.get(peerId)?.presence || {}, n = m.todo ? {} : { ...a }; const d = m.d; if (!d || typeof d !== 'object') return; for (const k of Object.keys(d).slice(0, 40)) if (!/^[a-z]{1,8}$/.test(k)) continue; else if (d[k] === null) delete n[k]; else n[k] = d[k]; P.set(peerId, ficha(peerId, n)); avisa(); });
  r.onPeerJoin(({ peerId }) => { lista(); if (!P.has(peerId)) P.set(peerId, ficha(peerId, {})); act.send({ todo: 1, d: mio }, { target: peerId }).catch(() => { }); avisa(); }); r.onPeerLeave(({ peerId }) => { P.delete(peerId); avisa(); });
  Promise.resolve(r.ready).then(lista, () => { }); setTimeout(lista, 6000);
  const manda = () => { pend = 0; if (!vivo) return; const d = {}; let n = 0; for (const k of new Set([...Object.keys(mio), ...Object.keys(env)])) { const t = k in mio ? JSON.stringify(mio[k]) : null; if (env[k] !== t) { d[k] = t === null ? null : mio[k]; if (t === null) delete env[k]; else env[k] = t; n++; } } if (n && P.size > 1) act.send({ d }).catch(() => { }); };
  return { name: nombre, peers: () => foto, async presence(p) { const n = { ...mio }; for (const k in p) if (p[k] === null) delete n[k]; else n[k] = p[k]; mio = n; P.set(yo, ficha(yo, Object.freeze({ ...n }))); foto = Object.freeze([...P.values()]); if (!pend) pend = setTimeout(manda, P.size > 5 ? 40 : 15); }, onPeers(f) { F.add(f); setTimeout(() => F.has(f) && f({ peers: foto, joined: foto, left: [], updated: [] }), 0); return () => F.delete(f); }, onConnection(f) { C.add(f); setTimeout(() => f(ok), 0); return () => C.delete(f); }, connected: () => ok, async leave() { vivo = false; F.clear(); await r.leave(); } };
}
let base = null; const salas = new Map();
globalThis.CONEXION = { async sala() { if (!base) { base = await canal('vestibulo'); base.join = async nom => { if (salas.has(nom)) return salas.get(nom); const s = await canal(nom, nom), l = s.leave; s.leave = () => { salas.delete(nom); return l(); }; salas.set(nom, s); return s; }; } return base; } };
