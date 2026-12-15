# GUID Visual Overlay verification map

Read the [launch and doctor steps](../SKILL.md) first. Run from the repository root in the same Git Bash shell with Playwright available. Every command seeds an isolated, English-language VS Code desktop and returns to a clean state on exit.

## Baseline

- Line 1: `550e8400-e29b-41d4-a716-446655440000` (the fixture's **Fixture User**).
- Line 2: `deadbeef-dead-beef-dead-beefdeadbeef` (no AAD Object).
- Line 3: line 1 in uppercase. Lines 4 and 5: `OverlaySeed` and `ReplaceMe`.
- Avatar Style starts at `bottts`. AAD Lookup Mode is disabled except in `aad` (enabled) and `auto`. Only the synthetic CLI serves directory data.

## Features

- [Visual Identity](hover.md) — hover over matching and different GUIDs.
- [Avatar Style](style.md) — change the style in the disposable profile and re-hover.
- [Insert GUID](insert.md) — Command Palette and keyboard chord, with a disk read after each.
- [Text Avatar](text.md) — empty selection and selected text in a webview.
- [Azure AD](aad.md) — manual link, cursor command, cache decoration, clear and automatic hit/miss.

## Proof

Run every command in the relevant recipe. Pair the action trace and screenshots under the printed proof path with disk or CLI observations. Each successful invocation ends with cleanup and `PASS` for its journey. Report any missing fixture or failed entry point by name, with the evidence path. Never substitute another entry point or delete its proof.
