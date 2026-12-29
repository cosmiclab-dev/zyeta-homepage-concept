// Finds the other people in a room and passes messages between them. Browsers talk to each other directly (WebRTC);
// public relays only introduce them, and what they carry is locked with the code in the invitation. Loaded when needed.
import { joinRoom } from '@trystero-p2p/nostr';

export function join(code, on) {
  const [id, key] = [code.slice(0, 8), code.slice(8)], r = joinRoom({ appId: 'zyeta-worth-the-commute', password: key || code }, id), kinds = ['me', 'pos', 'say', 'honk', 'score', 'race', 'sky', 'play', 'proj'], act = {};
  for (const k of kinds) { act[k] = r.makeAction(k); act[k].onMessage((d, c) => on(k, d, c.peerId)); }
  r.onPeerJoin((c) => on('join', null, c.peerId)); r.onPeerLeave((c) => on('leave', null, c.peerId)); r.onPeerStream((s, c) => on('voice', s, c.peerId)); r.onError((e) => on('error', e, null));
  const quiet = (p) => p && p.catch && p.catch(() => {});
  const print = (d) => (/a=fingerprint:(\S+ \S+)/.exec(d?.sdp || '') || [])[1] || '';
  return { /** the two ends of the locked line to one person, as [ours, theirs] */ ends(id) { const c = r.getPeers()[id]?.connection; return c ? [print(c.localDescription), print(c.remoteDescription)] : ['', '']; }, send: (k, d, to) => quiet(act[k].send(d, to ? { target: to } : undefined)), voice: (s) => quiet(r.addStream(s)), mute: (s) => r.removeStream(s), leave: () => quiet(r.leave()) };
}
