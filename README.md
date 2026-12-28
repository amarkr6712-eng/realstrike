# Realstrike website

Landing page for Realstrike, a laser tag game played through the phone camera.

Plain HTML, CSS and JavaScript, no build step. Open `index.html` through any web server.

- `index.html`: page and styles
- `film.js`: gameplay animation inside the phones
- `site.js`: hero, modes, guns, coins
- `more.js`: intro motion, bullet time, flying drones
- `features.js`: shield, grenade, smoke, sample match, drone waves, missions
- `install.js`, `app.webmanifest`, `sw.js`: installing as an app and working offline
- `privacy.html`: what the game uses and shares

## The game (`play/`)

The game's own files, plus:

- `net.js`: links the phones through public MQTT relays. They are free test servers with no guarantee; change `RELAYS` for a bigger launch
- `voice.js`: team voice chat in Last Strike duo and squad (WebRTC, with the relays as the second way)
- `port.js`: invite and install buttons

To update the game: copy its new files into `play/`, then run `python3 tools/port.py`. After any update, raise the number in `V` in `sw.js`.
