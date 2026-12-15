# Azure AD lookup and cache

Users can resolve a GUID on demand or automatically and clear cached results without switching editors.

## Sub-features

- `aad-link` — request a lookup from a hover.
- `aad-cache` — show a cached name and underline; clear both.
- `aad-cursor` — request a fresh lookup at the cursor.
- `aad-auto` — display a match inline or keep the avatar alone for a miss.

## How to get to it (user POV)

With AAD Lookup Mode **enabled**, click **Look up in Azure AD** in a hover or put the cursor in the GUID and choose F1 → **GUID: Look up in Azure AD**. Use F1 → **GUID: Clear Azure AD Cache** to clear results. In **auto**, hover without clicking. For **disabled**, see [Visual Identity](hover.md).

## Driving it with Playwright

Preconditions: use the runner's CLI fixture, not a live tenant. Line 1 resolves to **Fixture User**; line 2 has no match.

- **Link.** Run `node .pi/skills/verify-guid-overlay/run.cjs aad`. The first hover offers the link without calling the CLI. Click it; expect a user notification and underline. Compare `lookup-link.png`, `notification.png` and `cached.png`. Hover again without a second user query.
- **Clear.** In that run, require **Azure AD lookup cache cleared**, disappearance of the underline, and the link again in `cleared.png`.
- **Cursor.** The same run invokes the cursor command. Check `cursor-palette.png`, the second user query, restored underline and **Fixture User** in `cursor-result.png`.
- **Automatic.** Run `node .pi/skills/verify-guid-overlay/run.cjs auto`. Compare `auto-match.png` (avatar plus name) and `auto-miss.png` (avatar only). Require a user query for each GUID and no manual link.

## Gotchas

A cached positive result replaces the link; clear it before testing a fresh request. A negative result alone cannot prove a working directory. Missing fixture calls or a missing known match are failures, not an excuse to sign into Azure. For collision priority across reply orders use `/skill:verify-aad-priority`.
