# Search Rate Limiting: Memory Review

2026-10-31

Before proposing rate limiting, this review checked the project's memory system as `CLAUDE.md` requires. It lists every file found in each of the three layers under `.memory/`, how each layer should guide the work, and how it shaped `docs/rate-limiting-proposal.md`. No decision entry has been written for rate limiting yet, because that proposal still has open decisions.

## What was found

| Layer | Files | Rule from `CLAUDE.md` |
| --- | --- | --- |
| `.memory/project/` (Decision Entries) | `2026-10-31-zip-search-error-handling.md` | Add a new dated entry for each significant decision. Never edit past entries. |
| `.memory/knowledge/` (Knowledge Files) | `node-toolchain-constraints.md` | Agents may read only. Humans maintain these files. |
| `.memory/reference/` (indexed references) | `index.md` and `.gitkeep` only. No references. | Reserved for large or rarely needed documents that are looked up when needed. |

## Project memory

**`2026-10-31-zip-search-error-handling.md`** records:

- **Decision:** `GooglemapsService.search()` uses RxJS Observables with `catchError`, so a new search cancels one still running (`switchMap`).
- **Rejected alternative:** keeping Promises with a `.catch()`.
- **Also decided:** geocoding returns US results only (`country:US`), and specs are updated in the same change as the code.
- **Deferred:** friendly error messages, as a planned later step.
- **When to review or supersede it:** the service moves away from Observables, the US-only rule is loosened, or `search()` gets a second caller.

**How it should guide work:**

- Entries explain why the code looks the way it does. New work builds on them instead of quietly undoing them.
- If a change goes against an entry, add a new dated entry that references it. The original is never edited, so its reasoning stays visible.
- Write an entry for each significant decision, including rejected alternatives and deliberately deferred items.

**How it shaped the rate-limiting proposal:**

| Entry says | Effect on the proposal |
| --- | --- |
| A new search cancels the running one (`switchMap`) | Cancelling doesn't save quota: Google has already received and billed the request. The proposal says so. |
| Errors reach the caller as message strings via `handleError()` | The throttle returns its message through `throwError()`, so the component needs no changes. |
| A second caller of `search()` would trigger a review | The limit goes in the service, not the component, so any future caller is covered. |
| Specs are updated in the same change | The proposal's spec cases are part of the feature. |

## Knowledge Files

**`node-toolchain-constraints.md`** (last verified 2026-10-29) records:

- The app (Angular 7.2, webpack 4, `node-sass@4.11`) builds and tests only on **Node 10**. `Dockerfile.angular` pins `node:10.24.1`.
- **What fails on newer Node:**
  - `ng build` fails with `ERR_OSSL_EVP_UNSUPPORTED`.
  - `node-sass@4.11` has no `linux/arm64` binary.
  - Karma needs Chrome, which the agent image doesn't have.
- The agent container runs Node 22. `tsc` and tslint work there. `ng build` and `ng test` don't.
- The file says only humans maintain it, and that deny rules in `.claude/settings.json` block agent writes. This review didn't re-check those rules.

**How it should guide work:**

- Treat these as fixed facts to plan around. Read them, never write them.
- Don't call a change "verified" unless the check can actually run where it's claimed. Verification plans split checks into "agent container" and "Node 10 only."
- Don't work around the toolchain limit by guessing. If the file looks out of date, tell a human and let them update it.

## Indexed references

`.memory/reference/index.md` says the folder is empty on purpose: the project is small enough to read directly. It says to add a reference when:

- a document is too large or too rarely needed to load every session (for example, a full external API spec), or
- the project grows to have many similar components, where an index pointing to a representative example would save reading them all.

**How it should guide work:**

- For now, read source files directly. There's no index to check first.
- If the work comes to depend on a large outside document, propose adding it here. The Google Maps Platform API or terms pages, which the rate-limiting proposal needs for its caching rules, are possible candidates.

## Outside the repo

My personal auto-memory, kept outside the repo, holds one instruction: post a short checkpoint (goal, changes, findings, open decisions) before each new phase. It isn't part of the project's memory system, but it's why the proposals end with open decisions instead of settling them silently.

## Issues found

- [ ] `docs/city-search-proposal.md` cites `.claude/memory/...` paths. The files live under `.memory/` (renamed in `672cea3`).
- [ ] No decision entry exists for rate limiting yet. Add one under `.memory/project/` once the open decisions in `docs/rate-limiting-proposal.md` are settled.
