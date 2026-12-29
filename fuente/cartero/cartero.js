// Cartero de Prestissimo: reenvía avisos ya cifrados al teléfono o al ordenador de un amigo cuando tiene el juego cerrado.
//
// Los servicios de avisos de Google, Apple y Microsoft no aceptan envíos desde una página web, solo desde un servidor. Este es ese servidor, y
// hace lo mínimo: abre el sobre con la dirección del dispositivo, firma el envío y lo reenvía. No guarda nada, no sabe quién escribe a quién
// y no puede leer el contenido, que va cifrado de un amigo a otro.
//
// Se puede poner en Cloudflare Workers o en Deno Deploy: es un solo archivo, sin instalar nada. Las claves se crean con genera.mjs.
const CLAVES = '__CLAVES__';
const ORIGEN = 'https://mariogames9999.github.io', WEB = ORIGEN + '/prestissimo/';
const DESTINOS = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

const T = new TextEncoder(), S = crypto.subtle, une = (...L) => { const o = new Uint8Array(L.reduce((a, b) => a + b.length, 0)); let i = 0; for (const b of L) { o.set(b, i); i += b.length; } return o; };
const a64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const bruta = async j => new Uint8Array(await S.exportKey('raw', await S.importKey('jwk', { kty: 'EC', crv: 'P-256', x: j.x, y: j.y, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, true, [])));
const hkdf = async (sal, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await S.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const comun = async (priv, pub) => new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, priv, 256));

let K = null; // {f: firma, p: su clave pública, s: clave que abre los sobres}
async function claves() { if (K) return K; const { firma, sobre } = JSON.parse(new TextDecoder().decode(de64(CLAVES))); return K = { f: await S.importKey('jwk', firma, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), p: a64(await bruta(firma)), s: await S.importKey('jwk', sobre, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']) }; }
// Sobre: clave de usar y tirar (65) + iv (12) + dirección del dispositivo cifrada. Solo lo abre el cartero
async function abreSobre(s) { const b = de64(s), k = await claves(), a = await S.importKey('raw', await hkdf(new Uint8Array(0), await comun(k.s, b.subarray(0, 65)), T.encode('prestissimo|sobre'), 32), 'AES-GCM', false, ['decrypt']); return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: b.subarray(65, 77) }, a, b.subarray(77)))); }
const pases = new Map();
async function pase(destino) { // identificación ante el servicio de avisos (RFC 8292), válida unas horas
  const aud = new URL(destino).origin, ya = pases.get(aud), t = Math.floor(Date.now() / 1000), k = await claves(); if (ya && ya.x > t + 600) return ya.v; const x = t + 6 * 3600, c = a64(T.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + a64(T.encode(JSON.stringify({ aud, exp: x, sub: WEB }))), v = `vapid t=${c}.${a64(new Uint8Array(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.f, T.encode(c))))}, k=${k.p}`; pases.set(aud, { v, x }); return v;
}
async function cifra(txt, p256dh, auth) { // RFC 8291: solo lo abre ese dispositivo
  const ua = de64(p256dh), sal = crypto.getRandomValues(new Uint8Array(16)), e = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await S.exportKey('raw', e.publicKey)), ikm = await hkdf(de64(auth), await comun(e.privateKey, ua), une(T.encode('WebPush: info\0'), ua, pub), 32), cek = await hkdf(sal, ikm, T.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sal, ikm, T.encode('Content-Encoding: nonce\0'), 12);
  return une(sal, new Uint8Array([0, 0, 16, 0, 65]), pub, new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), une(T.encode(txt), new Uint8Array([2])))));
}
async function entrega(s, txt, ttl, urg) {
  let d; try { d = await abreSobre(s); } catch { return 400; } if (typeof d?.e !== 'string' || !DESTINOS.test(d.e)) return 403; if (frena('d' + s.slice(-24), 30)) return 429;
  try { const r = await fetch(d.e, { method: 'POST', headers: { Authorization: await pase(d.e), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: urg }, body: await cifra(txt, d.p, d.a) }); return r.status; } catch { return 502; }
}
// Freno sencillo por minuto, para que nadie lo use para molestar
const cuenta = new Map(); let minuto = 0; function frena(k, max) { const m = Math.floor(Date.now() / 60000); if (m !== minuto) { minuto = m; cuenta.clear(); } const n = (cuenta.get(k) || 0) + 1; cuenta.set(k, n); return n > max; }

async function atiende(req) {
  const o = req.headers.get('Origin') || '', C = { 'Access-Control-Allow-Origin': ORIGEN, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', 'Content-Type': 'application/json' }, di = (x, st = 200) => new Response(JSON.stringify(x), { status: st, headers: C });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: C }); if (req.method === 'GET') return di({ cartero: 'Prestissimo', v: 1, clave: (await claves()).p }); if (req.method !== 'POST' || o !== ORIGEN) return di({ error: 'no' }, 403);
  if (frena('i' + (req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || ''), 90)) return di({ error: 'despacio' }, 429); let q; try { const t = await req.text(); if (t.length > 14000) throw 0; q = JSON.parse(t); } catch { return di({ error: 'forma' }, 400); }
  const L = Array.isArray(q.s) ? q.s.filter(s => typeof s === 'string' && s.length < 1600).slice(0, 5) : [], m = q.act ? JSON.stringify({ act: String(q.act).slice(0, 12) }) : typeof q.p === 'string' && typeof q.c === 'string' ? JSON.stringify({ p: q.p.slice(0, 64), c: q.c }) : ''; if (!L.length || !m || m.length > 3600) return di({ error: 'forma' }, 400);
  return di({ r: await Promise.all(L.map(s => entrega(s, m, Math.min(1209600, Math.max(60, q.ttl | 0 || 86400)), q.u === 'alta' ? 'high' : 'normal'))) });
}
export default { fetch: atiende };
