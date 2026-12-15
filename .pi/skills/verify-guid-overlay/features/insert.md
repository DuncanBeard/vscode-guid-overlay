# Insert GUID

A user can replace selected text with a fresh GUID using either the palette or a keyboard chord.

## Sub-features

- `insert-palette` — replace a selection from F1.
- `insert-chord` — replace it again with a different GUID from the keyboard.

## How to get to it (user POV)

Select text in the active editor. Choose **Insert GUID** from the Command Palette or press **Ctrl+K**, then **Ctrl+Alt+Shift+G**.

## Driving it with Playwright

Preconditions: line 5 reads `ReplaceMe`, the document is writable and default Windows keybindings are active.

- **Palette.** Run `node .pi/skills/verify-guid-overlay/run.cjs insert`. Check `insert-palette.png` and `palette-saved.png`. The first Ctrl+S must persist a lowercase version-4 GUID on line 5 only.
- **Chord.** The same run selects the first GUID and uses the chord. Compare `before-chord.png` with `chord-saved.png`. Check both saved values in the trace; the second disk read must show a different GUID with all other lines intact.

## Gotchas

This is a two-stroke chord, not one simultaneous keypress. Seeing a command in the palette is not insertion proof. The baseline exercises a single selection, not multiple cursors.
