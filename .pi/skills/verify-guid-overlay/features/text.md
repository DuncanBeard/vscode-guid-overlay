# Text Avatar

Generate an avatar beside the editor from selected text, or get a warning when nothing is selected.

## Sub-features

- `text-empty` — reject a caret-only selection.
- `text-preview` — show the avatar with the selected seed.

## How to get to it (user POV)

Click inside a document or select the text. Choose F1 → **Generate Avatar from Selection**.

## Driving it with Playwright

Preconditions: the baseline contains the exact non-GUID text `OverlaySeed` on line 4.

- **No selection.** Run `node .pi/skills/verify-guid-overlay/run.cjs text`. The first invocation must show **Select text first** in `warning.png`.
- **Selection.** The second invocation selects the line without its newline. Compare `selection-palette.png` and `avatar.png`: expect **Avatar: OverlaySeed**, a decoded 200×200 image and the caption `OverlaySeed`. The original file must not change.

## Gotchas

A tab title alone does not prove the image rendered. Inspect the visible webview caption and image. Preserve case and whitespace when choosing a new seed.
