# Avatar Style

A user can change how a GUID looks without editing the GUID or reloading VS Code.

## Sub-features

- `style-save` — persist a new Avatar Style.
- `style-hover` — render a new Visual Identity for the same text.

## How to get to it (user POV)

Use F1 → **Preferences: Open User Settings (JSON)**. Change `guidVisualOverlay.avatarStyle` from `bottts` to `lorelei`, save and return to the file.

## Driving it with Playwright

Preconditions: the temporary profile's settings contain the explicit starting style. Use only that profile.

- **Save.** Run `node .pi/skills/verify-guid-overlay/run.cjs style`. Check `settings-palette.png` and `settings-saved.png`. The runner reads the saved value back from disk.
- **Compare.** Inspect `bottts.png` and `lorelei.png` and the two different image hashes for line 1. The seed file stays unchanged.

## Gotchas

The settings editor may open in a modal window. The fixture expects the Avatar Style value at the end of its own line. The two styles are examples, not coverage of all style choices or the graphical Settings editor.
