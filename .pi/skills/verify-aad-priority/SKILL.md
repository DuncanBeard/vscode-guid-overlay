---
name: verify-aad-priority
description: Check Azure AD priority and failure handling after changing AAD Directory fan-out, CLI reply parsing or collision resolution in GUID Visual Overlay.
---

# Verify AAD priority

**Property.** For a single fresh lookup, return the highest-priority usable match (user > group > servicePrincipal > app), independent of reply order, or resolve to `null` when none is usable.

**Harm.** A fast lower-priority reply can label a GUID with the wrong AAD Object, or a failed query can hide a valid match.

## Run from the repository root

```sh
node .pi/skills/verify-aad-priority/check.cjs
```

Require exit 0 and **30,000 priority cases + 2 unavailable CLI cases**. Tested with Node 25.8.2, ts-node 10.9.2 and TypeScript 5.9.3 from the project's dev dependencies. No Azure account, VS Code, separate model checker or CLI installation required.

## What the bound means

This is an executable finite-state check, not a sampling test or an unbounded proof. The real TypeScript adapter runs with only its injected `execFile` replaced. Node promises let the checker control the external completion order without modeling the adapter's priority logic.

- One fresh adapter, one fixed valid GUID and a successful availability check. Require four pending queries before releasing any reply. Enumerate a named match, absent name, empty name, malformed JSON and rejected CLI call independently for each query (5⁴ vectors). Named matches have distinct display names.
- Release the replies in all 24 permutations, draining promise continuations between releases. Check the winning type **and** display name against ADR-0001, or require exactly `null`. Run both argument shapes (`win32` and `linux`) and one additional failed availability check per shape.
- Assumes immediate promise work between external events. Excludes actual process launch, clocks, simultaneous batches of completions, retries, other JSON shapes, other GUIDs, repeated lookups, cache lifetime, UI and Azure itself. A rejected call represents a failed timeout, not its elapsed time.

## Investigate a failure

Read the first failing platform, replies and completion order. For example, when all four match and finish user → group → sp → app, a returned group violates the contract. For a CLI-unavailable failure, check the initial account probe before the four-query cases. An unexpected fan-out or unsettled result warrants checking the command shape and async boundaries first: the harness assumes no extra tasks between completions. Compare to the port and ADR before changing either expectation. Report a real disagreement with the shortest reproducing trace; don't narrow the cases to get green.

To check sensitivity without editing the working source, copy the checker and the covered source tree under a new `.scratch/` directory preserving relative paths, then run that copy from the repo root. In the copy, make the user branch conditional on the group having no display name. Expect the all-match case above to fail. Separately, throw instead of returning the final no-match `null`; four unnamed replies must fail. Delete only that scratch copy and rerun the original.

## Coverage and synchronization

Last matched **c59c652ee60bae00baf66624de5fff198a96d4c1**:

- `src/aad/az-cli-adapter.ts`: `AzCliAadDirectory.lookup`, `checkAzCliStatus`, `execAzCommand` and the two argument shapes of `buildAzInvocation`.
- `src/guidDetector.ts`: `isValidGuid` and `normalizeGuid` on the fixture path only.
- Contract: `src/aad/directory.ts` (`AadDirectory.lookup`), `CONTEXT.md` and `docs/adr/0001-aad-directory-port-shape.md`.

Diff these paths against the sync commit, including uncommitted changes. For an intended change, reconcile the contract, injected boundary, reply alphabet, schedules and expected counts. Recheck both mutations and the clean run. Advance the sync commit only after confirming the check still describes the code at that commit.
