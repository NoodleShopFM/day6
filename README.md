# Day 6 Duels

Mobile assignment lookup for Forge Master clan wars. Open [the site](https://noodleshopfm.github.io/day6/) or share a member link using the Copy link button. Select **All members** to switch players.

The page runs entirely in the browser. The member, language and theme are stored on the device when storage is available. The page cannot see the game board or sync attacks with the game.

## Weekly updates

Replace assignments.json with the new public assignments. Keep names exactly as shown in game. Set updated to a fresh YYYY-MM-DD roster date for the roster timestamp. Each player has one ordered list in `targets`. Keep `fallback` empty for compatibility. Remove duplicates and preserve the assigned order.

All published names and assignments are public. Keep raw captures and simulation results outside this repository.

For local preview, run `python -m http.server 8000 --bind 127.0.0.1` from this directory and open http://127.0.0.1:8000. GitHub Pages serves the root of main.
