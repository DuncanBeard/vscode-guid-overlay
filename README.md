# GUID Visual Overlay

Hover over any GUID to see a unique, deterministic avatar.

[Website](https://duncanbeard.github.io/vscode-guid-overlay/) · [Watch the 32-second reel](https://duncanbeard.github.io/vscode-guid-overlay/media/reel.mp4) · [Install from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=duncanbeard.guid-visual-overlay)

![Hovering over three GUIDs in VS Code reveals the same purple robot for the two matching GUIDs.](https://raw.githubusercontent.com/DuncanBeard/vscode-guid-overlay/main/site/media/demo.gif)

## Features

- **Visual GUID identification** — Each GUID gets a unique avatar, making it easy to spot the same GUID across your codebase
- **Azure AD lookup** — Optionally identify users, groups, service principals, and apps by GUID
- **18 avatar styles** — Robots, characters, portraits, and more
- **Insert GUID command** — Quickly insert a new GUID with `Ctrl+K, Ctrl+Alt+Shift+G`
- **Fully offline** — All avatars generated locally, no network required (AAD lookup is optional)

## Usage

Simply hover over any GUID in your code:

```
550e8400-e29b-41d4-a716-446655440000
```

A popup will display a unique avatar for that GUID.

### Azure AD Lookup (Optional)

If you work with Azure/Entra ID, you can enable AAD lookup to identify GUIDs as users, groups, service principals, or app registrations.

**Requirements:** Azure CLI (`az`) installed and authenticated (`az login`)

**Modes:**
- `disabled` (default) — Avatar only, no AAD functionality
- `enabled` — Shows a "Look up in Azure AD" button; results appear in a notification
- `auto` — Waits for AAD lookup before showing hover (respects timeout setting)

## Settings

| Setting | Description | Default |
|---------|-------------|---------|
| `guidVisualOverlay.avatarStyle` | Avatar style | `bottts` |
| `guidVisualOverlay.aadLookupMode` | AAD lookup mode: `disabled`, `enabled`, or `auto` | `disabled` |
| `guidVisualOverlay.aadLookupTimeout` | Timeout (ms) for AAD lookup in `auto` mode | `5000` |

## Available Styles

| Style | Preview |
|-------|---------|
| `adventurer` | ![adventurer](https://api.dicebear.com/9.x/adventurer/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `adventurerNeutral` | ![adventurerNeutral](https://api.dicebear.com/9.x/adventurer-neutral/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `avataaars` | ![avataaars](https://api.dicebear.com/9.x/avataaars/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `avataaarsNeutral` | ![avataaarsNeutral](https://api.dicebear.com/9.x/avataaars-neutral/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `bigEars` | ![bigEars](https://api.dicebear.com/9.x/big-ears/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `bigEarsNeutral` | ![bigEarsNeutral](https://api.dicebear.com/9.x/big-ears-neutral/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `bigSmile` | ![bigSmile](https://api.dicebear.com/9.x/big-smile/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `bottts` | ![bottts](https://api.dicebear.com/9.x/bottts/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `croodles` | ![croodles](https://api.dicebear.com/9.x/croodles/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `croodlesNeutral` | ![croodlesNeutral](https://api.dicebear.com/9.x/croodles-neutral/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `dylan` | ![dylan](https://api.dicebear.com/9.x/dylan/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `lorelei` | ![lorelei](https://api.dicebear.com/9.x/lorelei/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `loreleiNeutral` | ![loreleiNeutral](https://api.dicebear.com/9.x/lorelei-neutral/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `micah` | ![micah](https://api.dicebear.com/9.x/micah/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `notionists` | ![notionists](https://api.dicebear.com/9.x/notionists/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `notionistsNeutral` | ![notionistsNeutral](https://api.dicebear.com/9.x/notionists-neutral/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `openPeeps` | ![openPeeps](https://api.dicebear.com/9.x/open-peeps/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |
| `personas` | ![personas](https://api.dicebear.com/9.x/personas/svg?seed=deadbeef-dead-beef-dead-beefdeadbeef&size=64) |

## Commands

| Command | Keybinding | Description |
|---------|------------|-------------|
| Insert GUID | `Ctrl+K, Ctrl+Alt+Shift+G` | Insert a new random GUID at cursor |
| GUID: Look up in Azure AD | — | Look up the GUID at cursor in Azure AD |
| GUID: Clear Azure AD Cache | — | Clear the AAD lookup cache |

## Why?

GUIDs are hard to tell apart at a glance. This extension gives each one a memorable visual identity, so you can quickly recognize when two GUIDs match — or don't.

The optional AAD lookup goes further — if you're working with Azure resources, you can instantly see what a GUID represents (user, group, service principal, or app).

## Development

This extension is built with [Bun](https://bun.sh), a fast JavaScript runtime and bundler.

### Prerequisites

- [Bun](https://bun.sh) - Install with `curl -fsSL https://bun.sh/install | bash`
- VS Code

### Building

```bash
# Install dependencies
bun install

# Development build
bun run build

# Watch mode (auto-rebuilds on changes)
bun run watch

# Production build (minified)
bun run vscode:prepublish
```

### Website and reel

Open `site/index.html` directly, or run `python -m http.server 8000 --bind 127.0.0.1 --directory site` from the repo root and visit `http://127.0.0.1:8000/`. No build step or external API is required.

For GitHub Pages, select **GitHub Actions** under [Settings → Pages → Build and deployment → Source](https://github.com/DuncanBeard/vscode-guid-overlay/settings/pages) once. The [Pages workflow](https://github.com/DuncanBeard/vscode-guid-overlay/actions/workflows/pages.yml) publishes only `site/` when a push to `main` changes the site or workflow. To redeploy without a commit, choose **Run workflow** on `main`.

`site/media/reel.mp4` is the standalone 1080p video. `site/media/portrait.mp4` is the 9:16 cut with magnified close-ups for phones. The `hover`, `insert`, and `directory` MP4s and WebP stills are captures of the extension in VS Code using sample data. The site and reel use a custom 3D mascot; the editor recordings show the real extension output. No directory query was performed for the demo.

### Publishing

```bash
# Build and publish to VS Code Marketplace
vsce publish
```

Note: `vsce publish` automatically runs `vscode:prepublish` before packaging.

## License

MIT
