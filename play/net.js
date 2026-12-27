// Links the phones. The game asks for "room": a list of everyone who has the game open, and the small state each one shares.
// Messages travel through public relay servers (MQTT over a secure web socket). Three are used at once, so one being down does not matter; the last one uses the normal web port, which strict Wi-Fi allows.
// They are free test servers with no guarantee. For a big launch, put your own server's address in RELAYS (or in window.RELAYS).
{
  const HERE = document.currentScript.src.replace(/[^/]*$/, '');
  const RELAYS = window.RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'], BASE = window.RELAY_TOPIC || 'realstrike-web/v1';
  const BEAT = 4000, GONE = 20000, FAST = 70, SLOW = 1800, id = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4);
  // locked with a key that ships with the game: it keeps out noise from other users of the relay, it is not a secret. Never share anything private here
  const enc = new TextEncoder(), dec = new TextDecoder(), keys = {}, key = (s) => keys[s] || (keys[s] = (async () => { const raw = await crypto.subtle.digest('SHA-256', enc.encode('realstrike:' + s)); return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); })());
  const lock = async (s, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(s), enc.encode(JSON.stringify(o)))), b = new Uint8Array(12 + d.length); b.set(iv); b.set(d, 12); return b; };
  const unlock = async (s, b) => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await key(s), b.slice(12))));
  const okRoom = (c) => typeof c === 'string' && /^[A-Z2-9]{4}$/.test(c);

  let made = null;
  const start = async () => {
    if (!window.mqtt) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = HERE + 'mqtt.min.js'; s.onload = ok; s.onerror = () => no(new Error('mqtt.min.js did not load')); document.head.append(s); });
    const mine = {}, peers = new Map(), onP = [], onC = []; let n = Date.now(), up = false, inRoom = '', tFast = 0, tSlow = 0, lastSlow = 0, bell = 0, left = [];
    const ring = () => { if (bell) return; bell = setTimeout(() => { bell = 0; const c = { left, joined: [] }; left = []; for (const f of onP) try { f(c); } catch (e) { console.warn(e); } }, 0); };
    const links = RELAYS.map(url => { const c = mqtt.connect(url, { clientId: 'rs-' + id + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 9000 });
      c.on('connect', () => { c.subscribe(`${BASE}/lobby/+`); if (inRoom) c.subscribe(`${BASE}/room/${inRoom}/+`); state(); tell(true); }); for (const e of ['close', 'offline']) c.on(e, state); c.on('error', () => {}); c.on('message', hear); return c; });
    function state() { const v = links.some(c => c.connected); if (v === up) return; up = v; for (const f of onC) f(v); }
    async function hear(topic, data) { const t = topic.slice(BASE.length + 1).split('/'), who = t[t.length - 1], room = t[0] === 'room' ? t[1] : ''; if (who === id || !/^[a-z0-9]{8,24}$/.test(who) || data.length > 6000 || (room && room !== inRoom)) return;
      let m; try { m = await unlock(room || 'lobby', new Uint8Array(data)); } catch { return; } const q = peers.get(who); if (!m || typeof m !== 'object' || !(m.n > (q ? q.n : 0)) || (room && room !== inRoom)) return;
      if (m.bye) { if (q) { peers.delete(who); left.push({ peer: who }); ring(); } return; } if (!m.p || typeof m.p !== 'object') return;
      // someone sharing my room is followed there; the slower lobby copy must not overwrite it
      peers.set(who, { n: m.n, at: performance.now(), p: m.p }); if (!q || JSON.stringify(q.p) !== JSON.stringify(m.p)) ring(); if (!q) tell(); }
    async function put(topic, s, o) { const b = await lock(s, o); for (const c of links) if (c.connected) c.publish(topic, b, { qos: 0 }); }
    const sendRoom = () => { tFast = 0; if (inRoom) put(`${BASE}/room/${inRoom}/${id}`, inRoom, { n: ++n, p: mine }); }, sendLobby = () => { tSlow = 0; lastSlow = performance.now(); put(`${BASE}/lobby/${id}`, 'lobby', { n: ++n, p: mine }); };
    function tell(now) { if (inRoom && !tFast) tFast = setTimeout(sendRoom, FAST); if (now) { clearTimeout(tSlow); sendLobby(); } else if (!tSlow) tSlow = setTimeout(sendLobby, Math.max(60, SLOW - (performance.now() - lastSlow))); }
    function follow() { const c = okRoom(mine.rc) ? mine.rc : ''; if (c === inRoom) return false; for (const l of links) { if (inRoom) l.unsubscribe(`${BASE}/room/${inRoom}/+`); if (c && l.connected) l.subscribe(`${BASE}/room/${c}/+`); } inRoom = c; return true; }
    setInterval(() => { const t = performance.now(); if (t - lastSlow > BEAT) tell(true); if (inRoom && !tFast) tFast = setTimeout(sendRoom, FAST); let any = false; for (const [k, q] of peers) if (t - q.at > GONE) { peers.delete(k); left.push({ peer: k }); any = true; } if (any) ring(); }, 2000);
    // a phone that was asleep hears nothing for a while: give everyone time to speak again before calling them gone
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; for (const q of peers.values()) q.at = performance.now(); for (const c of links) if (!c.connected) c.reconnect(); tell(true); });
    const bye = () => { const m = { n: ++n, bye: 1 }; put(`${BASE}/lobby/${id}`, 'lobby', m); if (inRoom) put(`${BASE}/room/${inRoom}/${id}`, inRoom, m); }; addEventListener('pagehide', bye);
    return { peers: () => [{ peer: id, kind: 'viewer', sameTab: true, presence: mine }, ...[...peers].map(([k, q]) => ({ peer: k, kind: 'viewer', sameTab: false, presence: q.p }))],
      presence: async (o) => { for (const k in o) if (o[k] === null || o[k] === undefined) delete mine[k]; else mine[k] = o[k]; const moved = follow(); tell(moved); }, onPeers: (f) => { onP.push(f); ring(); }, onConnection: (f) => { onC.push(f); f(up); }, relays: () => links.map((c, i) => [RELAYS[i], c.connected]) };
  };
  window.claude = { use: async (what) => what === 'room' ? (made || (made = start().catch(e => { made = null; throw e; }))) : null };
}
