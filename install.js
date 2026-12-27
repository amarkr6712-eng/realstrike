// The real install button: shown when the browser says the app can be installed
{
  const b = document.getElementById('inst'), m = document.getElementById('instmsg'); let ask = null; if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; });
  b.onclick = async () => { if (!ask) return; ask.prompt(); const r = await ask.userChoice; ask = null; b.hidden = true; if (r.outcome !== 'accepted') m.textContent = 'Not installed. You can still add it from the browser menu.'; };
  addEventListener('appinstalled', () => { b.hidden = true; m.textContent = 'Installed. Look for the Realstrike icon on your home screen.'; });
}
