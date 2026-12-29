// Firmas y claves de los amigos: curva secp256k1 de @noble/secp256k1 (MIT, Paul Miller)
import { schnorr, getSharedSecret } from '@noble/secp256k1';
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), deHex = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
globalThis.LLAVES = { hex, deHex, publica: k => hex(schnorr.getPublicKey(deHex(k))), firma: async (id, k) => hex(await schnorr.signAsync(deHex(id), deHex(k))), verifica: async (s, id, p) => { try { return await schnorr.verifyAsync(deHex(s), deHex(id), deHex(p)); } catch { return false; } }, comun: (k, p) => getSharedSecret(deHex(k), deHex('02' + p)).slice(1, 33) };
