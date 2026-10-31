# API Key Handling: Proposal

2026-10-31

The user generated a new Google Maps API key for testing the rate limiting feature. They asked for two things: put it in `GooglemapsService`, and save it in memory so future sessions don't have to ask for it. This proposes a way to get both without the key ending up in git or in memory. Nothing is implemented yet. The open decisions are listed at the end.

The key itself is not written in this doc, because this doc is committed.

## What the project already says

| Source | What it means for the key |
| --- | --- |
| Developer note in `src/googlemaps.service.ts` | "apiKey is a placeholder ('REMOVED'). Don't commit a real key; load it from src/environments instead." |
| `.memory/project/decisions/decision-002.md`, deferred items | A backend proxy would hide the key. That is deferred, so the key is still sent to the browser. |
| `CLAUDE.md`, memory system | `.memory/project/` is for decision entries and is checked into git. `.memory/knowledge/` is human-curated only. |

## Problems with the request as asked

- **The key as a literal in the service:** `src/googlemaps.service.ts` is tracked, so the next commit would publish the key. The name says "FAKE_TEST", but the habit would carry over when a real key goes in.
- **The key value in memory:**
  - `.memory/project/` is committed, so it has the same problem. It's also meant for decisions, not credentials.
  - The assistant's personal auto-memory is plain text loaded into every future session. It's not a place to keep secrets.

## Proposed approach

- **Gitignored key file:** add `src/environments/google-maps-key.ts`, which exports the key, and add that path to `.gitignore`.
- **Committed template:** add `src/environments/google-maps-key.example.ts`, which exports `'REMOVED'`. A developer copies it to `google-maps-key.ts` and fills in their key.
- **Service reads from the environment:** `environment.ts` and `environment.prod.ts` import the key and expose it as `googleMapsApiKey`. `GooglemapsService` uses `environment.googleMapsApiKey` instead of `private apiKey = 'REMOVED'`. This is what the developer note asks for.
- **Update the developer note** in the service so it describes the new setup.
- **Memory:** record *where* the testing key lives (the gitignored file), not the key itself. Future sessions read it from that file without asking.
- **Decision entry:** add `.memory/project/decisions/decision-005.md` on where the key lives and why. It references decision-002 and does not edit it.
- **README:** add a setup step for copying the example file.

## Trade-off

A fresh clone won't compile until someone copies the example file, because `environment.ts` imports a file that isn't in git. The README step covers this. The alternative is to keep `'REMOVED'` in a tracked file and edit it locally, but then any commit can leak the key.

This does not make the key secret in the browser. Anyone using the app can still see it. Only the backend proxy (deferred in decision-002) fixes that. This proposal only keeps the key out of git and memory.

## Tests (`src/googlemaps.service.spec.ts`)

- Existing specs still pass with the key read from the environment.
- If the spec checks the `key` query param, it uses the environment value, not a hard-coded string.

## Verification plan

| Check | Where |
| --- | --- |
| `git status` shows `google-maps-key.ts` as ignored | Agent container |
| `git grep` finds no key value in tracked files | Agent container |
| `tsc` on `src/tsconfig.app.json` and `src/tsconfig.spec.json` | Agent container |
| Service spec in a Node harness | Agent container |
| A search returns parks with the test key | Host, with the CORS extension (see the service's developer note) |

## Open decisions

- [ ] **Approach:** gitignored key file (recommended), or the key as a literal in the service as first asked?
- [ ] **Production key:** should `environment.prod.ts` read the same gitignored file, or a separate one?
- [ ] **Google Cloud Console:** restrict the test key to the Geocoding and Places APIs and to localhost referrers (done by a human; recommended).
