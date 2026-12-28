// Links the phones. The game asks for "room": a list of everyone who has the game open, and the small state each one shares.
// Messages travel through public relay servers (MQTT over a secure web socket). Three are used at once, so one being down does not matter; the last one uses the normal web port, which strict Wi-Fi allows.
// They are free test servers with no guarantee. For a big launch, put your own server's address in RELAYS (or in window.RELAYS).
{
  const HERE = document.currentScript.src.replace(/[^/]*$/, '');
  const RELAYS = window.RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'], BASE = window.RELAY_TOPIC || 'realstrike-web/v2';
  const BEAT = 4000, GONE = 20000, FAST = 70, SLOW = 1800, id = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4);
  // locked with a key that ships with the game: it keeps out noise from other users of the relay, it is not a secret. Never share anything private here
  const enc = new TextEncoder(), dec = new TextDecoder(), keys = {}, key = (s) => keys[s] || (keys[s] = (async () => { const raw = await crypto.subtle.digest('SHA-256', enc.encode('realstrike:' + s)); return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); })());
  const lock = async (s, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(s), enc.encode(JSON.stringify(o)))), b = new Uint8Array(20 + d.length); new DataView(b.buffer).setFloat64(0, o.n); b.set(iv, 8); b.set(d, 20); return b; };
  const unlock = async (s, b) => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(8, 20) }, await key(s), b.slice(20))));
  // fast battle data: only the phones in the same match need it, so it stays out of the lobby
  const HEAVY = ['x', 'xe', 'xb'], light = (p) => { const o = {}; for (const k in p) if (!HEAVY.includes(k)) o[k] = p[k]; return o; }, near = (p) => { if (!p.jg) return p; const { jg, ...o } = p; return o; }; // jg, the open places of a match, is only for people outside it
  const okRoom = (c) => typeof c === 'string' && /^[A-Z2-9]{4}$/.test(c);

  let made = null;
  const start = async () => {
    if (!window.mqtt) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = HERE + 'mqtt.min.js'; s.onload = ok; s.onerror = () => no(new Error('mqtt.min.js did not load')); document.head.append(s); });
    const mine = {}, peers = new Map(), onP = [], onC = [], onM = [], seenM = new Map(); let n = Date.now(), up = false, inRoom = '', tFast = 0, tSlow = 0, lastSlow = 0, bell = 0, left = [], echoAt = performance.now(), lastFull = 0, full = true, sentE = '', heavyE = 0;
    const ring = () => { if (bell) return; bell = setTimeout(() => { bell = 0; const c = { left, joined: [] }; left = []; for (const f of onP) try { f(c); } catch (e) { console.warn(e); } }, 0); };
    const links = RELAYS.map(url => { const c = mqtt.connect(url, { clientId: 'rs-' + id + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 9000 });
      c.on('connect', () => { c.subscribe(`${BASE}/lobby/+`); c.subscribe(`${BASE}/to/${id}/+`); if (inRoom) c.subscribe(`${BASE}/room/${inRoom}/+`); state(); tell(true); }); for (const e of ['close', 'offline']) c.on(e, state); c.on('error', () => {}); c.on('message', hear); return c; });
    function state() { const v = links.some(c => c.connected); if (v) tell(true); if (v === up) return; up = v; for (const f of onC) f(v); }
    async function hear(topic, data) { const t = topic.slice(BASE.length + 1).split('/'), who = t[t.length - 1], room = t[0] === 'room' ? t[1] : ''; if (who === id) { echoAt = performance.now(); return; } if ( !/^[a-z0-9]{8,24}$/.test(who) || data.length > 9000 || data.length < 40 || (room && room !== inRoom)) return;
      if (t[0] === 'to') return direct(who, new Uint8Array(data));
      const raw = new Uint8Array(data), num = new DataView(raw.buffer, raw.byteOffset).getFloat64(0), had = peers.get(who); if (had && !(num > had.n)) return; // the same message came in through another relay
      let m; try { m = await unlock(room || 'lobby', raw); } catch { return; } const q = peers.get(who); if (!m || typeof m !== 'object' || !(m.n > (q ? q.n : 0)) || (room && room !== inRoom)) return;
      if (m.bye) { if (q) { peers.delete(who); left.push({ peer: who }); ring(); } return; } if (m.h && typeof m.h === 'object' && room) { if (!q || !q.p || q.p.rc !== room) return; m.p = { ...q.p }; for (const k of HEAVY) if (k in m.h) { if (m.h[k] === null) delete m.p[k]; else m.p[k] = m.h[k]; } } if (!m.p || typeof m.p !== 'object') return;
      // someone sharing my room is followed there; the slower lobby copy must not overwrite it
      const L = Number.isInteger(m.l) ? m.l : q ? q.l : 0, t0 = performance.now(); if (!room && inRoom && q && q.room && t0 - q.room < 3000 && m.p.rc === inRoom) { q.n = m.n; q.at = t0; q.l = L; return; }
      peers.set(who, { n: m.n, at: t0, p: m.p, l: L, room: room ? t0 : 0 }); if (room || !q || JSON.stringify(q.p) !== JSON.stringify(m.p)) ring(); if (!q) tell(); }
    // a message for one phone only (voice chat uses it to find the way to a teammate). It comes in through several relays: only the first copy counts
    async function direct(who, raw) { const num = new DataView(raw.buffer, raw.byteOffset).getFloat64(0), had = seenM.get(who) || seenM.set(who, []).get(who); if (had.includes(num)) return; had.push(num); if (had.length > 80) had.shift(); if (seenM.size > 60) seenM.delete(seenM.keys().next().value);
      let m; try { m = await unlock('to:' + id, raw); } catch { return; } if (!m || !m.m || m.n !== num) return; for (const f of onM) try { f(who, m.m); } catch (e) { console.warn(e); } }
    const both = (to) => { const q = peers.get(to), l = links.map((c, i) => c.connected ? 1 << i : 0).filter(b => b && (!q || q.l & b)); return l.length >= 2 ? l[0] | l[1] : 0; }, post = (to, m) => put(`${BASE}/to/${to}/${id}`, 'to:' + to, { n: ++n, m }, both(to));
    async function put(topic, s, o, only) { o.l = links.reduce((a, c, i) => a | (c.connected ? 1 << i : 0), 0); const b = await lock(s, o); links.forEach((c, i) => { if (c.connected && (!only || only & 1 << i)) c.publish(topic, b, { qos: 0 }); }); }
    // which relays a match uses: two that everyone in it is connected to, or all of them when there are no two
    const lanes = () => { let all = links.reduce((a, c, i) => a | (c.connected ? 1 << i : 0), 0); for (const q of peers.values()) if (q.p.rc === inRoom) all &= q.l; const l = links.map((c, i) => 1 << i).filter(b => all & b); return l.length >= 2 ? l[0] | l[1] : 0; };
    // in a match only the part that changes goes out each time (place, aim, shots); everything together once a second, which also heals anything lost on the way
    const sendRoom = () => { tFast = 0; if (!inRoom) return; const t = performance.now(), e = JSON.stringify(mine.xe || null); if (e !== sentE) { sentE = e; heavyE = t; } if (!mine.x || full || t - lastFull > 1000) { full = false; lastFull = t; return put(`${BASE}/room/${inRoom}/${id}`, inRoom, { n: ++n, p: near(mine) }, lanes()); } const h = { x: mine.x, xb: mine.xb || null }; if (t - heavyE < 450) h.xe = mine.xe || null; put(`${BASE}/room/${inRoom}/${id}`, inRoom, { n: ++n, h }, lanes()); }, sendLobby = () => { tSlow = 0; lastSlow = performance.now(); put(`${BASE}/lobby/${id}`, 'lobby', { n: ++n, p: light(mine) }); };
    function tell(now, quiet) { if (inRoom && !tFast) tFast = setTimeout(sendRoom, FAST); if (now) { clearTimeout(tSlow); sendLobby(); } else if (!tSlow && !quiet) tSlow = setTimeout(sendLobby, Math.max(60, SLOW - (performance.now() - lastSlow))); }
    function follow() { const c = okRoom(mine.rc) ? mine.rc : ''; if (c === inRoom) return false; for (const l of links) { if (inRoom) l.unsubscribe(`${BASE}/room/${inRoom}/+`); if (c && l.connected) l.subscribe(`${BASE}/room/${c}/+`); } inRoom = c; return true; }
    setInterval(() => { const t = performance.now(); if (t - lastSlow > BEAT) tell(true); if (inRoom && !tFast) tFast = setTimeout(sendRoom, FAST); let any = false; for (const [k, q] of peers) if (t - q.at > GONE) { peers.delete(k); left.push({ peer: k }); any = true; } if (any) ring(); }, 2000);
    // a phone that was asleep hears nothing for a while: give everyone time to speak again before calling them gone
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; for (const q of peers.values()) q.at = performance.now(); for (const c of links) if (!c.connected) c.reconnect(); tell(true); });
    const bye = () => { const m = { n: ++n, bye: 1 }; put(`${BASE}/lobby/${id}`, 'lobby', m); if (inRoom) put(`${BASE}/room/${inRoom}/${id}`, inRoom, m); }; addEventListener('pagehide', bye);
    return { peers: () => [{ peer: id, kind: 'viewer', sameTab: true, presence: mine }, ...[...peers].map(([k, q]) => ({ peer: k, kind: 'viewer', sameTab: false, presence: q.p }))],
      presence: async (o) => { const quiet = !!inRoom && Object.keys(o).every(k => HEAVY.includes(k)); for (const k in o) if (o[k] === null || o[k] === undefined) delete mine[k]; else mine[k] = o[k]; const moved = follow(); if (!quiet) full = true; tell(moved, quiet); }, onPeers: (f) => { onP.push(f); ring(); }, post, echo: () => performance.now() - echoAt, onPost: (f) => onM.push(f), onConnection: (f) => { onC.push(f); f(up); }, relays: () => links.map((c, i) => [RELAYS[i], c.connected]) };
  };
  window.claude = { use: async (what) => what === 'room' ? (made || (made = start().catch(e => { made = null; throw e; }))) : null };
}
