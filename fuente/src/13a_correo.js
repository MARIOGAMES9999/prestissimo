// ───────────────────────── Correo de los amigos ─────────────────────────
// El juego no tiene servidor propio. Los avisos van firmados y cifrados de extremo a extremo y se dejan en varios sitios a la vez hasta que
// la otra persona abre el juego: en la web, en repetidores públicos de Nostr; en claude.ai, en la base de datos de la página.
// Quien los guarda solo ve ruido: ni el contenido ni quién lo manda. Encima de esto, el resto del código no sabe por dónde viaja cada cosa.
const REPEC = ['bucket.coracle.social', 'relay.primal.net', 'relay.snort.social', 'soloco.nl', 'relay.mostro.network', 'relay.nostrhub.fr', 'nostr.mom', 'offchain.pub'].map(h => 'wss://' + h), T_FICHA = 30078, T_CARTA = 1059, T_VIVO = 24817;
const COR = { on: 0, est: 'no', z: new Map(), subs: new Map(), temas: new Map(), env: new Map(), n: 0, dif: 0, db: null, room: null, oy: new Set() };
const txtC = new TextEncoder(), deTxtC = new TextDecoder(), shaC = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? txtC.encode(s) : s)), huellaC = async (s, n = 16) => LLAVES.hex((await shaC('prestissimo|' + s)).slice(0, n)), azarC = n => LLAVES.hex(crypto.getRandomValues(new Uint8Array(n)));
const b64C = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, deB64C = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), horaC = () => Math.floor((Date.now() + COR.dif) / 1000), urlsC = () => globalThis.CORREO_REPETIDORES || REPEC;
const hayCorreo = () => !!globalThis.LLAVES && typeof CompressionStream === 'function' && !!globalThis.crypto?.subtle && (ABIERTA || !!globalThis.claude?.use);
async function hechoC(kind, tags, content, k) { const e = { pubkey: LLAVES.publica(k), created_at: horaC(), kind, tags, content }; e.id = LLAVES.hex(await shaC(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))); e.sig = await LLAVES.firma(e.id, k); return e; }
const buenoC = async e => { try { return typeof e.content === 'string' && e.id === LLAVES.hex(await shaC(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))) && await LLAVES.verifica(e.sig, e.id, e.pubkey); } catch { return false; } };
const etiC = (e, k) => e.tags?.find?.(q => q[0] === k)?.[1] || '';
function estadoC() { const n = COR.db ? 1 : [...COR.z.values()].filter(z => z.ws?.readyState === 1).length, e = !COR.on ? 'no' : n ? 'si' : 'va'; if (e !== COR.est) { COR.est = e; COR.oy.forEach(f => f(e)); } }

// ── Vía 1: repetidores ──
const abiertosC = () => [...COR.z.values()].filter(z => z.ws?.readyState === 1), diceC = (z, m) => { try { z.ws.send(JSON.stringify(m)); return true; } catch { return false; } };
function enchufaC(url) {
  const z = COR.z.get(url) || { url, esp: 1500, ws: null }; COR.z.set(url, z); clearTimeout(z.tim); if (!COR.on || z.ws && z.ws.readyState < 2) return; let ws; try { ws = z.ws = new WebSocket(url); } catch { return; } const mudo = setTimeout(() => ws.readyState === 0 && ws.close(), 9000);
  ws.onopen = () => { clearTimeout(mudo); z.esp = 1500; for (const [id, s] of COR.subs) diceC(z, ['REQ', id, ...s.filtros()]); for (const [x, T] of COR.temas) pideTemaC(z, x, T); estadoC(); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m[0] === 'EVENT') { const v = m[2], T = v?.kind === T_VIVO && COR.temas.get(etiC(v, 'x')); if (T) { if (!T.vis.has(v.id)) { T.vis.add(v.id); if (T.vis.size > 300) T.vis = new Set([...T.vis].slice(-100)); T.f(v.content); } return; } const s = COR.subs.get(m[1]); if (!s || !v || s.vis.has(v.id)) return; s.vis.add(v.id); s.f(v, z); } else if (m[0] === 'EOSE' || m[0] === 'CLOSED') COR.subs.get(m[1])?.fin?.(z, m[0] === 'EOSE'); else if (m[0] === 'OK') COR.env.get(m[1])?.(z, m[2] !== false, m[3]); };
  ws.onclose = () => { clearTimeout(mudo); if (z.ws === ws) z.ws = null; estadoC(); if (COR.on) z.tim = setTimeout(() => enchufaC(url), z.esp = Math.min(z.esp * 2, 90000) * (.8 + Math.random() * .4)); };
}
const pideTemaC = (z, x, T) => diceC(z, ['REQ', T.id, { kinds: [T_VIVO], '#x': [x], since: horaC() - 70 }]);
// La hora del equipo puede estar mal y los repetidores no aceptan avisos del futuro: se corrige con la del servidor de la página
async function ponHoraC() { try { const a = Date.now(), r = await fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' }), d = Date.parse(r.headers.get('date') || ''); if (d && Math.abs(d + 500 - (a + Date.now()) / 2) > 4000) COR.dif = d + 500 - (a + Date.now()) / 2; } catch { } }

// ── Vía 2: la base de datos de la página en claude.ai ──
const claveDb = e => e.kind === T_FICHA ? `fichas/${e.pubkey.slice(0, 24)}.${etiC(e, 'd').replace(/[^\w.-]/g, '-').slice(0, 60)}` : `cartas/${e.id.slice(0, 32)}`;
function consultaDb(q) { let c = COR.db.collection(q.kinds[0] === T_FICHA ? 'fichas' : 'cartas'); if (q.authors) c = q.authors.length > 1 ? c.where('a', 'in', q.authors.slice(0, 30)) : c.where('a', '==', q.authors[0]); if (q['#d']) c = c.where('d', '==', q['#d'][0]); if (q['#t']) c = c.where('t', '==', q['#t'][0]); if (q['#p']) c = c.where('p', '==', q['#p'][0]); if (q.since) c = c.where('c', '>=', q.since); return c.orderBy('c', 'desc').limit(q.limit || 300); }
const deDb = d => { try { return JSON.parse(d.data().e); } catch { return null; } };

// ── Lo que usa el resto ──
async function abreCorreo() {
  if (COR.on) return COR.est !== 'no'; if (!hayCorreo()) return false; COR.on = 1; COR.est = 'va'; COR.oy.forEach(f => f('va')); if (ABIERTA) { ponHoraC(); for (const u of urlsC()) enchufaC(u); return true; }
  const lim = p => Promise.race([p, new Promise(q => setTimeout(() => q(null), 70000))]); COR.db = await lim(claude.use('db')).catch(() => null); if (!COR.db) { COR.on = 0; COR.est = 'no'; COR.oy.forEach(f => f('no')); return false; } estadoC(); lim(claude.use('room')).then(r => { COR.room = r; if (!r) return; r.onPeers(() => miraRoomC(), () => { COR.room = null; }); if (COR.am) r.presence({ am: COR.am }).catch(() => { }); }).catch(() => { }); return true;
}
function cierraCorreo() { COR.on = 0; for (const z of COR.z.values()) { clearTimeout(z.tim); try { z.ws?.close(); } catch { } } COR.z.clear(); COR.subs.clear(); COR.temas.clear(); estadoC(); }
const esperaC = async (ms = 9000) => { const t = performance.now(); while (COR.est !== 'si' && COR.on && performance.now() - t < ms) await new Promise(r => setTimeout(r, 120)); return COR.est === 'si'; };
// Deja un aviso en todos los sitios. Devuelve en cuántos ha quedado
async function publicaC(e) {
  if (!await esperaC()) return 0; if (COR.db) { try { await COR.db.doc(claveDb(e)).set({ e: JSON.stringify(e), k: e.kind, a: e.pubkey, d: etiC(e, 'd'), t: etiC(e, 't'), p: etiC(e, 'p'), c: e.created_at }); return 1; } catch (x) { COR.fallo = x?.code || 'error'; return 0; } }
  return new Promise(r => { const L = abiertosC(); let ok = 0, n = 0; const fin = () => { clearTimeout(t); COR.env.delete(e.id); r(ok); }, t = setTimeout(fin, 6000); COR.env.set(e.id, (z, si) => { n++; if (si) ok++; if (ok >= 4 || n >= L.length) fin(); }); for (const z of L) diceC(z, ['EVENT', e]); if (!L.length) fin(); });
}
// Pregunta una vez y se queda con todo lo que contesten; las fichas, con la firma comprobada. null si no hay conexión
async function buscaC(filtros, ms = 5000) {
  if (!await esperaC()) return null; let L = new Map(); if (COR.db) { try { for (const q of filtros) for (const d of (await consultaDb(q).get()).docs) { const e = deDb(d); if (e) L.set(e.id, e); } } catch (x) { COR.fallo = x?.code || 'error'; return null; } }
  else { let vivos = 0; await new Promise(r => { const id = 'b' + ++COR.n, Z = abiertosC(), ya = new Set(); let t2; const fin = () => { clearTimeout(t1); clearTimeout(t2); COR.subs.delete(id); for (const z of Z) diceC(z, ['CLOSE', id]); r(); }, t1 = setTimeout(fin, ms); COR.subs.set(id, { filtros: () => filtros, vis: new Set(), f: e => L.set(e.id, e), fin: (z, bien) => { ya.add(z.url); if (bien) vivos++; if (ya.size >= Z.length) fin(); else if (vivos >= 3 && !t2) t2 = setTimeout(fin, 900); } }); for (const z of Z) diceC(z, ['REQ', id, ...filtros]); }); if (!vivos && !L.size) return null; }
  const o = []; for (const e of L.values()) if (e.kind !== T_FICHA || await buenoC(e)) o.push(e); return o;
}
// Se queda escuchando. filtros es una función: al volver a conectar se pide solo lo nuevo
function oyeC(filtros, f) { const id = 's' + ++COR.n; if (COR.db) { const par = filtros().map(q => consultaDb(q).onSnapshot(s => { for (const c of s.docChanges()) if (c.type === 'added') { const e = deDb(c.doc); if (e) f(e); } }, () => { })); return () => par.forEach(p => p()); } COR.subs.set(id, { filtros, f, vis: new Set() }); for (const z of abiertosC()) diceC(z, ['REQ', id, ...filtros()]); return () => { COR.subs.delete(id); for (const z of abiertosC()) diceC(z, ['CLOSE', id]); }; }
// Avisos del momento, que nadie guarda (quién está conectado): cada tema tiene su clave, y sin ella no se sabe ni de quién es
const claveAes = async b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt']), cifraC = async (k, b) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; }, descifraC = async (k, b) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)));
async function temaC(clave, f) { const x = await huellaC('tema|' + clave), k = await claveAes(await shaC('prestissimo|clave|' + clave)), T = { id: 't' + ++COR.n, k, x, vis: new Set(), f: async s => { try { f(JSON.parse(deTxtC.decode(await descifraC(k, deB64C(s))))); } catch { } } }; COR.temas.set(x, T); for (const z of abiertosC()) pideTemaC(z, x, T); if (COR.room) miraRoomC(); return () => { COR.temas.delete(x); for (const z of abiertosC()) diceC(z, ['CLOSE', T.id]); }; }
const _llV = {}; async function vivoC(clave, m) { const x = await huellaC('tema|' + clave), k = _llV[clave] ??= await claveAes(await shaC('prestissimo|clave|' + clave)), c = b64C(await cifraC(k, txtC.encode(JSON.stringify(m)))); if (COR.db) { COR.am = [x, c]; COR.room?.presence({ am: COR.am }).catch(() => { }); return; } COR.lv ??= azarC(32); const e = await hechoC(T_VIVO, [['x', x]], c, COR.lv); for (const z of abiertosC()) diceC(z, ['EVENT', e]); }
function miraRoomC() { for (const p of COR.room?.peers?.() || []) { const a = p.presence?.am; if (p.sameTab || !Array.isArray(a) || typeof a[1] !== 'string') continue; const T = COR.temas.get(a[0]); if (T && T.ul !== a[1]) { T.ul = a[1]; T.f(a[1]); } } }

// ── Cartas: dos sobres. El de fuera lo firma una clave de usar y tirar; dentro, el remitente y un segundo sobre que solo pueden abrir los dos ──
const _comC = new Map(); async function claveCon(k, p) { const q = k.slice(0, 8) + p; if (!_comC.has(q)) { if (_comC.size > 300) _comC.clear(); _comC.set(q, claveAes(await shaC(new Uint8Array([...txtC.encode('prestissimo|carta|'), ...LLAVES.comun(k, p)])))); } return _comC.get(q); }
const flujoC = async (b, F) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(F)).arrayBuffer());
// Al abrir algo de fuera no se infla más de lo razonable
async function inflaC(b, max) { const l = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), L = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; n += value.length; if (n > max) { l.cancel().catch(() => { }); throw 0; } L.push(value); } const o = new Uint8Array(n); n = 0; for (const x of L) { o.set(x, n); n += x.length; } return o; }
async function sellaC(yo, para, m, dias = 45) { const d = await flujoC(txtC.encode(JSON.stringify(m)), new CompressionStream('deflate-raw')), c = await cifraC(await claveCon(yo.k, para), d), o = new Uint8Array(32 + c.length); o.set(LLAVES.deHex(yo.p)); o.set(c, 32); const e = azarC(32), k2 = await claveAes(await shaC(LLAVES.comun(e, para))); return hechoC(T_CARTA, [['p', para], ['expiration', String(horaC() + Math.round(dias * 86400))]], b64C(await cifraC(k2, o)), e); }
async function abreC(yo, e) { try { if (e.content.length > 90000) return null; const o = await descifraC(await claveAes(await shaC(LLAVES.comun(yo.k, e.pubkey))), deB64C(e.content)), de = LLAVES.hex(o.subarray(0, 32)), z = await inflaC(await descifraC(await claveCon(yo.k, de), o.subarray(32)), 200000), m = JSON.parse(deTxtC.decode(z)); return m && typeof m === 'object' ? { de, m, t: e.created_at } : null; } catch { return null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden || !COR.on || !ABIERTA) return; for (const u of urlsC()) { const z = COR.z.get(u); if (z) z.esp = 1500; enchufaC(u); } }); addEventListener('online', () => { if (COR.on && ABIERTA) for (const u of urlsC()) enchufaC(u); });
