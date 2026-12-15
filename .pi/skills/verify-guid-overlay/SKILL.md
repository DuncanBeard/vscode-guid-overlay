---
name: verify-guid-overlay
description: Drive GUID Visual Overlay in real desktop VS Code after changes to hovers, Avatar Style, Insert GUID, Text Avatar, or Azure AD lookup and cache UI.
---

# Verify GUID Visual Overlay

## Launch

Use Git Bash at the repository root in an interactive Windows desktop session. Tested with VS Code 1.149.0, Node 25.8.2 and playwright-core 1.61.1. Use the installed VS Code, not a browser download. The default executable is `%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe`; override `VSCODE_EXE` with the full desktop executable path, not `bin/code`.

```bash
npm run build
export NODE_PATH=.scratch/reel/node_modules
node -p "require('playwright-core/package.json').version"
node .pi/skills/verify-guid-overlay/run.cjs doctor
```

Stop if the build fails. The export reuses the ignored local demo tooling in this checkout, **not** a tracked dependency. On another checkout point `NODE_PATH` at an existing compatible node_modules directory. If missing, ask before installing anything. With approval only, `npm install --prefix .scratch/guid-ui --no-save --no-package-lock playwright-core@1.61.1` and `export NODE_PATH=.scratch/guid-ui/node_modules` supply the driver without changing project dependencies. Rebuild after source changes; don't rebuild while driving.

Every invocation starts VS Code with this checkout's `--extensionDevelopmentPath`, a fresh user profile, extension directory and seeded text file, then tears it down. No ports to configure: Playwright connects only to the loopback endpoint announced by the child. Independent run directories permit separate instances; run journeys serially to avoid desktop focus changes. Do not use an existing editor.

## Doctor

Run `node .pi/skills/verify-guid-overlay/run.cjs doctor` first when anything looks off. It checks the exact fixture tab, editor text, bundle SHA-256 stability and the focused **Insert GUID** command without executing it. It then hovers the first GUID and requires a decoded 64×64 Visual Identity, unchanged file and zero fixture CLI calls. Require **PASS doctor** after cleanup. A workbench title or a listening port alone is not ready. If it fails, inspect the printed evidence path, build output and executable version before changing selectors.

## Drive

Read [the feature index](features/README.md) and the relevant recipes. Each command repeats the launch and palette preflight. Run all mapped entry points for the changed behavior. To run the full map in the same shell:

```bash
(for journey in hover style insert text aad auto; do
  node .pi/skills/verify-guid-overlay/run.cjs "$journey" || exit 1
done)
```

Use the real editor, F1 palette, keybindings, hover links and webview. The only simulated service is the external `az` executable: the child gets a temporary CLI, isolated PATH and empty Azure config location. No sign-in or tenant needed. Check the fixture call log rather than inferring activity from the setting. This proves UI behavior with synthetic replies, not live Azure connectivity or absence of all VS Code network traffic.

## Evidence

Keep the printed `.scratch/proof-<journey>-<unique suffix>/` directory. Pair `events.jsonl` (launch, actions, observations, disk contents, CLI calls grouped by query, cleanup and verdict) with the named PNGs. Cite the path, tested action and outcome. Inspect both the visible result and side effects; a screenshot of just the final state or a unit test is not UI proof. On error keep the trace and `failure.png` if the window was available. Report the failing entry point and missing precondition; do not count a skip as a pass.

## Cleanup

The runner closes its page, disconnects and, if needed, terminates only its own still-running child tree. It removes the temporary profile, CLI, logs and seed **after** recording the observations. Confirm the `cleanup` path is gone and the separate proof directory still holds the PNGs and transcript. If interrupted before cleanup, match the launch PID **and** unique profile path to the development window before closing it. Remove only that run's temporary directory after exit, never a process by name or the evidence.

## Helpers

[run.cjs](run.cjs) is the command above; [journeys.cjs](journeys.cjs) is its imported fixture and action library. For a new entry point, add a journey using the exact visible command title or rendered text, assert its observable effect, and update its feature recipe before reporting coverage.
