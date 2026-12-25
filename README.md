# Catch the Grinch! — Whoville 3D Chase

A festive 3D Three.js arcade chase game where you dash across snowy Whoville Town Square, toss snowballs, grab Hot Cocoa Turbo boosts, and tag the sneaky Grinch **5 times** before Christmas Eve runs out!

## Play Online (GitHub Pages)
This repository ships a self-contained, zero-CDN playable bundle in [`docs/index.html`](docs/index.html).
To host it directly from GitHub:
1. Open **Settings → Pages** in your GitHub repository.
2. Under **Source**, choose **Deploy from a branch**.
3. Select branch **`main`** and folder **`/docs`**, then click **Save**.

## Controls

### Desktop
- **Move:** `WASD` or Arrow Keys
- **Dash:** `Space`
- **Snowball:** `F`, `Shift`, or Left Click
- **Camera Mode (3/4 ↔ Follow):** `C`
- **Mute Audio:** `M`
- **Restart:** `R`

### Mobile (Auto-Detected)
When opened on a phone or touch device, **mobile touch controls appear automatically** (with safe-area inset support and portrait/landscape layouts):
- **Left Virtual Thumbstick:** Move in any direction
- **❄ Snow:** Throw snowball (shows remaining ammo badge)
- **⚡ Dash:** Sprint burst (glows during Hot Cocoa Turbo!)
- **📱 Button:** Manually toggle touch controls on/off at any time

## Features
- **Custom 3D Portrait Hero:** Seamlessly mapped equirectangular head texture (`scripts/prepare-assets.py`) paired with a black collared polo shirt, white buttons, winter scarf, and mittens.
- **Iconic Grinch AI:** Multi-vector flee/orbit steering, rubber-band taunts with comic speech bubbles, rolling Giant Ornaments, slippery Ice Slicks, and dizzy stars on every catch.
- **Whoville Town Square:** Twilight sky dome, twinkling stars, glowing Grand Christmas Tree, whimsical cottages with chimney smoke, snowmen, candy-cane streetlamps, and 3D snowfall.
- **Procedural Web Audio:** Built-in synth SFX with zero external audio files.
- **Single-File Zero-CDN Build:** `npm run build` outputs both `dist/grinch-chase.html` and `docs/index.html`.

## Local Development
```bash
npm install
npm run build
```
To regenerate the portrait textures from a source image, edit `INPUT_PATH` in `scripts/prepare-assets.py` and run `npm run prepare:assets`.
