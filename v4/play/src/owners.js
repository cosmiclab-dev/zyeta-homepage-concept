// Two cars belong to two people. Each has a private link that ends in #key=…; the part after # is never sent to a server.
// Only the public halves of the keys are kept here. They can check a car, but nobody can make a link from them.
// Honest limit: someone could change their own copy of the page to draw a car for themselves. In a shared room it would
// not be believed, because every other browser checks the owner's signature first.
// A lost or leaked link: node build/keys.mjs x3 (or models) FILE makes a new pair. The old link stops working on release.
export const OWNERS = {
  x3: { who: 'Amit', car: 'BMW X3', file: 'car_x3', paint: '#5A6E80', pub: { x: 'GPsvouDign4Pkhqezj4vNKkkLzE0A8tJuHuRazdGk4I', y: '5jjgqJ-nWMkBV-jswn4V9o_FokYUlyn9JDeuF0Qp-08' } },
  models: { who: 'Shilpa', car: 'Tesla Model S', file: 'car_models', paint: '#B9BEC2', pub: { x: '82yxYGCG2Fqg3BFeiCIIWAsC7KcGLDvLYpfC6Z8CqWk', y: '4Hh-dfPKNJm3ZIlpmm8Q_53GUQx-U3Ee6DgXB65wny4' } },
};
const KEEP = 'zyeta-v4-car', ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', hash: 'SHA-256' }, enc = new TextEncoder(), b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), raw = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const jwk = (id, d) => ({ kty: 'EC', crv: 'P-256', ...OWNERS[id].pub, ext: false, ...(d ? { d } : {}) }), sub = () => globalThis.crypto?.subtle;
const verify = async (id, text, sig) => { try { const k = await sub().importKey('jwk', jwk(id), ALG, false, ['verify']); return await sub().verify(SIGN, k, raw(sig), enc.encode(text)); } catch { return false; } };
/** which car this key opens, proved by signing with it; null if none */
async function open(d) { if (!/^[\w-]{43}$/.test(d || '') || !sub()) return null; for (const id in OWNERS) { try { const key = await sub().importKey('jwk', jwk(id, d), ALG, false, ['sign']), sign = async (t) => b64(await sub().sign(SIGN, key, enc.encode(t))); if (await verify(id, 'hello', await sign('hello'))) return { id, ...OWNERS[id], sign }; } catch { /* not this one */ } } return null; }
export const keyIn = (hash) => (/^#key=([\w-]{43})$/.exec(hash) || [])[1] || null;
const read = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch { return {}; } }, write = (o) => { try { o ? localStorage.setItem(KEEP, JSON.stringify(o)) : localStorage.removeItem(KEEP); } catch { /* private window */ } };
/** the owner on this device: from the link just opened, or remembered from before. fresh says it was opened now */
export async function owner() {
  const now = keyIn(location.hash); if (now) { const o = await open(now); history.replaceState(null, '', location.pathname + location.search); if (o) { write({ d: now, on: true }); return { ...o, on: true, fresh: true }; } return { refused: true }; }
  const k = read(); if (!k.d) return null; const o = await open(k.d); if (!o) { write(null); return null; } return { ...o, on: k.on !== false };
}
export const drive = (on) => write({ ...read(), on }), forget = () => write(null);
/** what is signed in a room: the car, the room, and the fingerprints of the encrypted line between two people, the owner's end first.
 *  Passed on to anyone else, or used on another line, it is worth nothing */
export const claim = (id, code, [from, to]) => `zyeta car|${id}|${code}|${from}|${to}`;
export const believe = (id, code, ends, sig) => (Object.hasOwn(OWNERS, id) && ends[0] && ends[1] && typeof sig === 'string' && sig.length < 120 ? verify(id, claim(id, code, ends), sig) : Promise.resolve(false));
