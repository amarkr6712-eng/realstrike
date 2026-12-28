// What this site adds around the game: installing, inviting, and working offline
{
  const $ = (i) => document.getElementById(i), alone = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // no 3D graphics: say so, instead of loading for ever
  if (!window.realstrike) { const t = $('btip'); if (t) t.innerHTML = 'This browser cannot show 3D graphics, so the game cannot start. Try the newest Chrome or Safari. <a href="../check.html" style="color:#ffd37a">Check this phone</a>'; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(e => console.info('Offline copy not set up:', e.message));
  // invite: sends a link that opens the game with the room code filled in
  const code = $('code'), inv = document.createElement('button'); inv.type = 'button'; inv.className = 'ghost'; inv.id = 'invite'; inv.textContent = 'Invite'; code.after(inv);
  inv.onclick = async () => { const c = $('codet').textContent, url = location.origin + location.pathname + '#' + c, text = `Join my Realstrike room. Code: ${c}`; try { if (navigator.share) await navigator.share({ title: 'Realstrike', text, url }); else { await navigator.clipboard.writeText(url); inv.textContent = 'Link copied'; setTimeout(() => inv.textContent = 'Invite', 1600); } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link', url); } };
  // Last Strike: a link that puts a friend straight into my team or room
  window.shareCode = async (c, w) => { const url = location.origin + location.pathname + '#LS-' + c, text = `Join my Realstrike ${w.toLowerCase()} for Last Strike. Code: ${c}`; try { if (navigator.share) await navigator.share({ title: 'Realstrike', text, url }); else { await navigator.clipboard.writeText(url); window.realstrike.toast('Invite link copied. Send it to your friend.'); } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link', url); } };
  const come = () => { const m = /^#(LS)(?:-([A-Z2-9]{4}))?$/.exec(location.hash.toUpperCase()); if (!m || !window.realstrike) return; try { history.replaceState(null, '', location.pathname + location.search); } catch {} let n = 0; const go = setInterval(() => { const G = window.realstrike; if (G.gateOpen()) return; const net = window.duel.net; if (n++ === 0) { const g = $('giftok'); if (m[2] && g && g.offsetParent) g.click(); document.querySelector('[data-mode=br]').click(); if ($('sq').hidden) window.squad.open(); } if (!m[2]) return clearInterval(go); if (net.state || n > 60) { clearInterval(go); window.squad.join(m[2]); } }, 250); };
  come(); addEventListener('hashchange', come);
  // install button on the log in screen, only where the browser can really install
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!alone) put(); }); addEventListener('appinstalled', () => { const b = $('getapp'); if (b) b.remove(); });
  const put = () => { if ($('getapp')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'getapp'; b.className = 'gb'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10.500l5 5 5-5M4 20.500h16"/></svg><span>Install the app</span>'; b.onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; b.remove(); }; $('gmail').after(b); };
}
