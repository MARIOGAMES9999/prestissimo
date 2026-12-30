// Salas para la edición abierta. Dos caminos a la vez:
// 1) Conexión directa entre navegadores (WebRTC) con Trystero (MIT, Dan Motzenbecker). Es la más rápida, pero hay redes que no la permiten.
// 2) Reserva: si con alguien no hay conexión directa, sus datos viajan cifrados por repetidores públicos (nostr, mensajes efímeros que no se guardan).
import { joinRoom } from 'trystero';
import { schnorr } from '@noble/secp256k1';
const ID = 'carreras-vl-1', TIPO = 24817;
// Medidos uno a uno: aguantan el ritmo de una carrera sin perder mensajes. Todos los navegadores usan la misma lista para encontrarse
const REPES = ['relay.primal.net', 'relay.snort.social', 'relay.nostrhub.fr', 'soloco.nl', 'relay.mostro.network', 'relay.fundstr.me', 'bucket.coracle.social', 'nostrelay.circum.space'].map(h => 'wss://' + h);
const repes = () => globalThis.CONEXION_REPETIDORES || REPES;
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), txt = new TextEncoder(), sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? txt.encode(s) : s));
const a64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const flujo = async (b, F) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(F)).arrayBuffer());
const puedeComp = (() => { try { new CompressionStream('deflate-raw'); return true; } catch { return false; } })();
// Hora corregida con la del servidor de la página: los repetidores rechazan mensajes de un reloj desajustado
let dif = 0; const hora = () => Math.floor((Date.now() + dif) / 1000);
const ajustaHora = async () => { try { const a = Date.now(), r = await fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' }), d = Date.parse(r.headers.get('date') || ''); if (d && Math.abs(d + 500 - (a + Date.now()) / 2) > 4000) dif = d + 500 - (a + Date.now()) / 2; } catch { } };

// ── Reserva: un enchufe por repetidor, compartido por todas las salas ──
const Z = new Map(), TEMAS = new Map(), avisosZ = new Set(); let llave = null, publica = '', nsub = 0;
const abiertos = () => [...Z.values()].filter(z => z.ws?.readyState === 1);
function enchufa(url) {
  const z = Z.get(url) || { url, lat: 400, esp: 1000, pen: 0, env: new Map() }; Z.set(url, z); clearTimeout(z.tim); if (z.ws && z.ws.readyState < 2) return; let ws; try { ws = z.ws = new WebSocket(url); } catch { return; }
  const mudo = setTimeout(() => ws.readyState === 0 && ws.close(), 9000);
  ws.onopen = () => { clearTimeout(mudo); z.esp = 1000; for (const [t, T] of TEMAS) pideTema(z, t, T); avisosZ.forEach(f => f()); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m[0] === 'EVENT') { const v = m[2], t = v?.tags?.find?.(q => q[0] === 'x')?.[1], T = TEMAS.get(t); if (T && v.kind === TIPO && v.pubkey !== publica && !T.vistos.has(v.id)) { T.vistos.add(v.id); if (T.vistos.size > 900) T.vistos = new Set([...T.vistos].slice(-300)); T.f(v.pubkey, v.content); } }
    else if (m[0] === 'OK') { const t = z.env.get(m[1]); z.env.delete(m[1]); if (m[2] === false) z.pen = performance.now() + 60000; else if (t) z.lat = z.lat * .8 + (performance.now() - t) * .2; } else if (m[0] === 'CLOSED') z.pen = performance.now() + 60000; };
  ws.onclose = () => { clearTimeout(mudo); z.ws = null; avisosZ.forEach(f => f()); if (TEMAS.size) z.tim = setTimeout(() => enchufa(url), z.esp = Math.min(z.esp * 2, 60000)); };
}
const pideTema = (z, t, T) => { try { z.ws.send(JSON.stringify(['REQ', T.id, { kinds: [TIPO], '#x': [t], since: hora() - 20 }])); } catch { } };
async function abreTema(nombre, f) {
  if (!llave) { llave = crypto.getRandomValues(new Uint8Array(32)); publica = hex(schnorr.getPublicKey(llave)); } const t = hex((await sha(`${ID}|tema|${nombre}`)).slice(0, 16)), k = await crypto.subtle.importKey('raw', await sha(`${ID}|clave|${nombre}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const T = { id: 'v' + ++nsub, vistos: new Set(), f: async (de, s) => { try { const b = de64(s), c = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(1, 13) }, k, b.subarray(13))); const m = JSON.parse(new TextDecoder().decode(b[0] ? await flujo(c, new DecompressionStream('deflate-raw')) : c)); if (m && typeof m === 'object') f(de, m); } catch { } } };
  TEMAS.set(t, T); for (const u of repes()) enchufa(u); for (const z of abiertos()) pideTema(z, t, T);
  return {
    async pon(m, todos) { // todos: por cada repetidor (saludos). Si no, por los dos más rápidos que no se quejen
      let L = abiertos(); if (!L.length) return false; const t0 = performance.now(), sanos = L.filter(z => z.pen < t0); if (sanos.length) L = sanos; L.sort((a, b) => a.lat - b.lat); if (!todos) L = L.slice(0, 2); let b = txt.encode(JSON.stringify(m)), comp = 0; if (puedeComp && b.length > 300) { b = await flujo(b, new CompressionStream('deflate-raw')); comp = 1; } const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b)), s = new Uint8Array(13 + c.length); s[0] = comp; s.set(iv, 1); s.set(c, 13);
      const e = { pubkey: publica, created_at: hora(), kind: TIPO, tags: [['x', t]], content: a64(s) }, id = await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])); e.id = hex(id); e.sig = hex(await schnorr.signAsync(id, llave)); const q = JSON.stringify(['EVENT', e]);
      for (const z of L) if (z.ws?.readyState === 1 && z.ws.bufferedAmount < 60000) { z.env.set(e.id, performance.now()); if (z.env.size > 60) z.env.delete(z.env.keys().next().value); try { z.ws.send(q); } catch { } } return true;
    },
    cierra() { TEMAS.delete(t); for (const z of abiertos()) try { z.ws.send(JSON.stringify(['CLOSE', T.id])); } catch { } },
  };
}

// ── Una sala: la misma lista de personas, vengan por donde vengan ──
async function canal(nombre, clave) {
  const cfg = { appId: ID, identity: 'none', relayConfig: { urls: repes() } }; if (clave) cfg.password = clave; const vest = !clave;
  const r = joinRoom(cfg, nombre), act = r.makeAction('p'), P = new Map(), F = new Set(), C = new Set(), D = new Set(), V = new Map(), Dl = new Map(), sordo = k => !vest && D.has(k) && performance.now() - (Dl.get(k) || 0) > 2500; const yo = (await r.getSelf()).peerId; let mio = {}, env = {}, foto = [], pend = 0, rep = 0, ok = false, vivo = true, sec = 0, ult = -1e9, enPon = 0, tPon = 0;
  const ficha = (peer, presence) => Object.freeze({ peer, by: null, isMe: peer === yo, sameTab: peer === yo, kind: 'viewer', guest: false, via: peer === yo || D.has(peer) && !sordo(peer) ? 'directa' : 'reserva', presence, updatedAt: Date.now() });
  const avisa = () => { if (rep) return; const hace = () => { rep = 0; foto = Object.freeze([...P.values()]); for (const f of [...F]) f({ peers: foto, joined: [], left: [], updated: [] }); }; rep = 1; if (document.hidden) setTimeout(hace, 0); else queueMicrotask(hace); };
  const estado = () => { const n = D.size > 0 || abiertos().length > 0; if (n !== ok) { ok = n; C.forEach(f => f(ok)); } }; avisosZ.add(estado); P.set(yo, ficha(yo, {})); foto = Object.freeze([...P.values()]);
  const limpia = (d, n) => { for (const k of Object.keys(d).slice(0, 40)) if (!/^[a-z]{1,8}$/.test(k)) continue; else if (d[k] === null) delete n[k]; else n[k] = d[k]; return n; };
  act.onMessage((m, { peerId }) => { if (!m || typeof m !== 'object' || !vivo) return; Dl.set(peerId, performance.now()); const a = P.get(peerId)?.presence || {}, d = m.d; if (!d || typeof d !== 'object') return; P.set(peerId, ficha(peerId, limpia(d, m.todo ? {} : { ...a }))); avisa(); });
  // Canal rápido para las posiciones: sin orden y sin repetir lo que se pierde. Por el normal, un paquete perdido hace esperar a todos los que vienen detrás
  const Vz = new Map(), VF = new Set(), abreVeloz = (k, n = 0) => { if (vest || !vivo || !D.has(k)) return; try { const pc = r.getPeers()[k]?.connection; if (!pc) { if (n < 20) setTimeout(() => abreVeloz(k, n + 1), 250); return; } let c = VELOZ.get(pc); if (!c || c.readyState === 'closing' || c.readyState === 'closed') { c = pc.createDataChannel('v', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); c.binaryType = 'arraybuffer'; VELOZ.set(pc, c); } c.onmessage = e => { if (!vivo || !(e.data instanceof ArrayBuffer) || e.data.byteLength > 1400) return; Dl.set(k, performance.now()); for (const f of VF) f(k, e.data); }; Vz.set(k, c); } catch { } };
  r.onPeerJoin(({ peerId }) => { D.add(peerId); Dl.set(peerId, performance.now()); abreVeloz(peerId); estado(); saluda(500); P.set(peerId, ficha(peerId, P.get(peerId)?.presence || {})); act.send({ todo: 1, d: mio }, { target: peerId }).catch(() => { }); avisa(); });
  // si se corta la conexión directa pero esa persona sigue ahí, continúa por la reserva
  r.onPeerLeave(({ peerId }) => { D.delete(peerId); Vz.delete(peerId); const v = V.get(peerId); if (v && !v.adios && performance.now() - v.t < 14000) { P.set(peerId, ficha(peerId, P.get(peerId)?.presence || {})); saluda(1); } else { P.delete(peerId); V.delete(peerId); } estado(); avisa(); });
  const tema = await abreTema(nombre, (pk, m) => {
    if (!vivo || typeof m.de !== 'string' || m.de === yo || m.de.length > 80 || typeof m.s !== 'number') return; let v = V.get(m.de); if (!v) { if (V.size > 60) return; V.set(m.de, v = { pk, s: -1, t: 0 }); } if (v.pk !== pk || m.s <= v.s) return; // nadie puede hacerse pasar por quien ya está en la sala
    const nueva = !v.t; v.s = m.s; v.t = performance.now(); v.pide = Array.isArray(m.nd) && m.nd.includes(yo) ? v.t : 0; if (m.fin) { v.adios = 1; if (!D.has(m.de)) { P.delete(m.de); avisa(); } return; } v.adios = 0; if ((nueva || m.q) && (!vest || mio.sala || P.size < 12)) document.hidden ? porReserva(true) : saluda(vest ? 100 + Math.random() * 900 : 20 + Math.random() * 120); /* en segundo plano los temporizadores se duermen: se contesta al momento */
    if (D.has(m.de) && !sordo(m.de) || !m.d || typeof m.d !== 'object') return; P.set(m.de, ficha(m.de, limpia(m.d, {}))); avisa();
  });
  const mudas = () => { const L = []; for (const [k, v] of V) if (!v.adios && (!D.has(k) || sordo(k))) L.push(k); return L.slice(0, 12); }, solos = () => { const t = performance.now(); for (const [k, v] of V) if (!v.adios && P.has(k) && (!D.has(k) || sordo(k) || v.pide && t - v.pide < 9000)) return true; return false; };
  const porReserva = async (todos, extra) => { if (enPon) return; enPon = 1; ult = performance.now(); try { await tema.pon({ de: yo, s: Date.now() * 8 + (sec++ & 7), d: mio, ...(vest ? null : { nd: mudas() }), ...extra }, todos); } catch { } enPon = 0; };
  let tSal = 0; const saluda = (ms, q) => { if (tSal || !vivo) return; tSal = setTimeout(() => { tSal = 0; if (vivo) porReserva(true, q ? { q: 1 } : null); }, ms); };
  // en carrera, entre 4 y 7 envíos por segundo según cuánta gente haya; el juego predice lo que pasa entre uno y otro
  const cada = () => P.size > 5 ? 250 : P.size > 3 ? 190 : 145; const ponReserva = () => { if (vest || tPon || !solos()) return; tPon = setTimeout(() => { tPon = 0; if (vivo && solos()) porReserva(false); }, Math.max(0, cada() - (performance.now() - ult))); };
  const reloj = setInterval(() => { if (!vivo) return; const t = performance.now(), cad = vest ? 65000 : 30000; for (const [k, v] of V) if (t - v.t > cad) { V.delete(k); if (!D.has(k) && P.delete(k)) avisa(); } if (t - ult > (vest ? mio.sala ? 12000 : 25000 : 7000)) saluda(Math.random() * 400); }, 1000);
  const primera = () => { if (!vivo) return; if (abiertos().length) saluda(1, 1); }; avisosZ.add(primera); primera();
  const manda = () => { pend = 0; if (!vivo) return; const d = {}; let n = 0; for (const k of new Set([...Object.keys(mio), ...Object.keys(env)])) { const t = k in mio ? JSON.stringify(mio[k]) : null; if (env[k] !== t) { d[k] = t === null ? null : mio[k]; if (t === null) delete env[k]; else env[k] = t; n++; } } if (n && D.size) act.send({ d }).catch(() => { }); if (n) { if (vest) saluda(150); else ponReserva(); } };
  estado();
  return { name: nombre, peers: () => foto, async presence(p) { const n = { ...mio }; for (const k in p) if (p[k] === null) delete n[k]; else n[k] = p[k]; mio = n; P.set(yo, ficha(yo, Object.freeze({ ...n }))); foto = Object.freeze([...P.values()]); if (!pend) pend = setTimeout(manda, P.size > 5 ? 40 : 15); }, onPeers(f) { F.add(f); setTimeout(() => F.has(f) && f({ peers: foto, joined: foto, left: [], updated: [] }), 0); return () => F.delete(f); }, onConnection(f) { C.add(f); setTimeout(() => f(ok), 0); return () => C.delete(f); }, connected: () => ok, veloz: vest ? null : { listo: k => Vz.get(k)?.readyState === 'open', manda(k, b) { const c = Vz.get(k); if (!c || c.readyState !== 'open' || c.bufferedAmount > 5000) return 0; try { c.send(b); return 1; } catch { return 0; } }, oye(f) { VF.add(f); return () => VF.delete(f); } }, async leave() { vivo = false; F.clear(); VF.clear(); Vz.clear(); clearInterval(reloj); clearTimeout(tSal); clearTimeout(tPon); avisosZ.delete(estado); avisosZ.delete(primera); tema.pon({ de: yo, s: Date.now() * 8 + 7, fin: 1 }, true).catch(() => { }).finally(() => tema.cierra()); await r.leave(); } };
}
const VELOZ = new WeakMap(); let base = null; const salas = new Map();
globalThis.CONEXION = {
  async sala() {
    if (!base) { ajustaHora(); const b = await canal('vestibulo'); b.join = async nom => { if (salas.has(nom)) return salas.get(nom); const s = await canal(nom, nom), l = s.leave; s.leave = () => { salas.delete(nom); return l(); }; salas.set(nom, s); return s; }; base = b; }
    const t = performance.now(); while (!base.connected()) { if (performance.now() - t > 14000) throw { code: 'bloqueo' }; await new Promise(q => setTimeout(q, 120)); } return base;
  },
  // para saber qué pasa cuando alguien no consigue entrar
  informe: () => ({ repetidores: [...Z.values()].map(z => [z.url.slice(6), z.ws?.readyState === 1 ? Math.round(z.lat) : -1]) }),
};
// Al volver al juego (por ejemplo, tras mandar el código por WhatsApp) las conexiones pueden parecer abiertas y estar muertas: se rehacen
const rehaz = z => { const w = z.ws; z.ws = null; z.env.clear(); z.esp = 1000; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch { } } enchufa(z.url); };
let oculto = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { oculto = performance.now(); return; } if (!TEMAS.size) return; const mucho = oculto && performance.now() - oculto > 20000; oculto = 0; for (const u of repes()) mucho && Z.has(u) ? rehaz(Z.get(u)) : enchufa(u); });
for (const e of ['online', 'pageshow']) addEventListener(e, () => { if (TEMAS.size) for (const u of repes()) enchufa(u); });
setInterval(() => { const t = performance.now(); for (const z of abiertos()) { const v = z.env.values().next().value; if (v && t - v > 12000 && z.env.size > 3) rehaz(z); } }, 4000);
