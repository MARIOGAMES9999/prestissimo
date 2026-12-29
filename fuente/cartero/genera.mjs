// Crea unas claves nuevas para el cartero: node genera.mjs carpeta
//   carpeta/cartero-listo.js   el archivo que se pega en Cloudflare o Deno. Lleva las claves dentro: no lo publiques
//   y enseña las dos claves públicas que van en src/13f_avisos.js
import fs from 'fs'; import path from 'path'; const dir = process.argv[2] || '.', S = crypto.subtle, a64 = b => Buffer.from(b).toString('base64url');
const f = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), s = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), j = async k => { const { kty, crv, x, y, d } = await S.exportKey('jwk', k); return { kty, crv, x, y, d }; };
const cod = Buffer.from(JSON.stringify({ firma: await j(f.privateKey), sobre: await j(s.privateKey) })).toString('base64url'), t = fs.readFileSync(new URL('./cartero.js', import.meta.url), 'utf8'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'cartero-listo.js'), t.replace('__CLAVES__', cod));
console.log(JSON.stringify({ k: a64(await S.exportKey('raw', f.publicKey)), x: a64(await S.exportKey('raw', s.publicKey)) }));
