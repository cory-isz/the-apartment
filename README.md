# THE APARTMENT

A 2D top-down psychological horror game (HTML5 + Phaser 3.80, no build step).

## Run
Open `index.html` in a modern browser (Chrome/Edge/Firefox). Works from `file://`; or serve the folder:
`python3 -m http.server` → http://localhost:8000

## Play / install as an app
Play at **https://the-apartment-gamma.vercel.app**. In Microsoft Edge (or Chrome), click **Install** in the address bar to get a desktop app with its own icon and window that works offline. Allowed by Smart App Control, no download warnings.

## Windows .exe
Download `TheApartment.exe` from the Releases page and double-click it (portable, no install; F11 = fullscreen).
To rebuild: `cd desktop && bash build.sh` → `desktop/dist/TheApartment.exe`.

## Controls
WASD / arrows move · SHIFT hurry · E interact / advance · W/S choose · J or TAB journal · ESC pause (save, settings)

## Structure
- `src/scenes` — Boot (procedural art), Menu, Apartment, Nightmare (building corridor), Ending, UI overlay, BaseScene (shared gameplay)
- `src/entities` — Player, Interactable
- `src/systems` — HorrorDirector (hidden tension + events), WorldState, DialogueSystem, AudioManager (procedural WebAudio), SaveManager (localStorage), ArtFactory (procedural pixel art)
- `src/data` — rooms (stage-dependent layouts), dialogue (all interactions per stage), events
- `src/ui` — HUD, Journal, Settings
- All sprites and sounds are generated in code. The only external asset is the VT323 font (SIL Open Font License, see `assets/fonts/VT323-OFL.txt`), embedded in `css/style.css` so it also loads from `file://`.

Five days / five states (Normal → Uneasy → Distorted → Nightmare → Revelation). Three endings: Escape, Acceptance, Loop.
