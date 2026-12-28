"""Turns the game's own files (index.html, team.js, eyes.js in play/) into the version for this site.
Copy fresh game files into play/, then run: python3 tools/port.py
Every change must match exactly once, so a renamed line in the game stops the script instead of being missed."""
import pathlib, sys
P = pathlib.Path(__file__).parent.parent / 'play'
CH = {
 'index.html': [
  ('<title>Realstrike drone battle</title>', '<title>Realstrike</title>\n<meta name="description" content="Laser tag through your phone camera, with real friends in your real room.">\n<meta name="theme-color" content="#0b0908">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Realstrike">\n<link rel="manifest" href="../app.webmanifest">\n<link rel="icon" href="../icon-192.png">\n<link rel="apple-touch-icon" href="../icon-192.png">'),
  ('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', 'three.min.js'),
  ('<script src="world.js" onload="bootStep()"></script>', '<script src="net.js"></script>\n<script src="world.js" onload="bootStep()"></script>'),
  ('<script src="team.js" onload="bootStep()"></script>', '<script src="team.js" onload="bootStep()"></script>\n<script src="port.js"></script>'),
  ('<script src="squad.js"></script>', '<script src="squad.js"></script><script src="voice.js"></script>'),
  ('The Claude app blocks the camera. Open the link in Chrome (Android) or Safari (iPhone).', 'Instagram and other apps can block the camera. Open the link in Chrome (Android) or Safari (iPhone).'),
  ('allow Camera for claude.ai.', 'allow Camera for this site.')],
 'team.js': [
  ('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js', 'tf.min.js'),
  ('No live link here. Invite friends from the Share menu, and sign in to Claude.', 'Not connected. Check your internet, then open this screen again.'),
  ('Joining needs the live link. Open the game from an invite, signed in to Claude.', 'Not connected. Check your internet, then try again.'),
  ('Not connected. To find friends, open the game from an invite and sign in to Claude.', 'Not connected. Check your internet.')],
 'squad.js': [
  ('Joining needs the live link. Open the game from an invite, signed in to Claude.', 'Not connected. Check your internet, then try again.'),
  ('Not connected. Open the game signed in to Claude to meet real players.', 'Not connected. Check your internet to meet real players.'),
  ('Not connected. Open the game from an invite, signed in to Claude.', 'Not connected. Check your internet.'),
  ('Not connected. Real matches need the live link: open the game signed in to Claude.', 'Not connected. Check your internet.')],
 'eyes.js': [('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js', 'tf.min.js')]}
for f, l in CH.items():
    s = (P / f).read_text()
    for a, b in l:
        if s.count(a) != 1: sys.exit(f'{f}: found {s.count(a)} times instead of once: {a[:70]}')
        s = s.replace(a, b)
    (P / f).write_text(s)
for f in P.glob('*.*'):
    if f.suffix in ('.js', '.html') and f.name not in ('net.js', 'tf.min.js', 'three.min.js', 'mqtt.min.js'):
        for n, line in enumerate(f.read_text().split('\n'), 1):
            i = line.lower().find('claude.ai'); j = line.lower().find('sign in to claude')
            if max(i, j) >= 0: print('still mentions Claude:', f.name, n, line[max(0, max(i, j) - 60):max(i, j) + 40])
        k = line.find('signed in to Claude')
        if k >= 0: print('still mentions Claude:', f.name, n, line[max(0, k - 60):k + 40])
print('done')
