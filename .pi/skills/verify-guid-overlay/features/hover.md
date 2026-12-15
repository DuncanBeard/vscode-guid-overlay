# Visual Identity

Hovering the same GUID in two different cases should show the same Visual Identity, even after hovering a different GUID.

## Sub-features

- `hover-match` — case-independent rendering.
- `hover-distinct` — a visibly different second example.
- `hover-disabled` — avatar alone without a directory lookup.

## How to get to it (user POV)

Open a text file with canonical GUIDs. Move the mouse over the characters of each GUID.

## Driving it with Playwright

Preconditions: baseline file, disabled AAD Lookup Mode and default Avatar Style.

- **Hover all three.** Run `node .pi/skills/verify-guid-overlay/run.cjs hover`. The pointer visits lines 1, 2 and 3, dismissing each popup before moving on.
- **Compare.** Inspect `lower.png`, `different.png` and `upper.png` and their image hashes. Lines 1 and 3 agree; line 2 differs. Expect no lookup link, no CLI calls and unchanged text.

## Gotchas

The hover range stops before the character after the last hex digit. Compare the rendered images, not hashes of whole screenshots. Two different examples do not prove all GUIDs have distinct avatars.
