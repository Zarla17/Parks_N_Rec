# Test API Key: Implementation Checkpoint

2026-10-31

`GooglemapsService` now uses the test API key the user generated for the rate limiting feature. The key is a literal in the service and is also written out in `.memory/project/decisions/decision-005.md`. The user chose this over the gitignored-file approach in `docs/api-key-handling-proposal.md`. Type-checking passes. Nothing is committed yet.

## Decisions resolved

| Open decision in the proposal | Resolved as |
| --- | --- |
| Approach | The key as a literal in `src/googlemaps.service.ts`, as first asked. No gitignored key file or example file |
| Production key | Not separate. There's one `apiKey` field, and the environment files are unchanged |
| Google Cloud Console restrictions | Not addressed in this change |

## Starting point

| Item | State before this change |
| --- | --- |
| `apiKey` in `GooglemapsService` | `'REMOVED'` placeholder |
| Developer note | Said not to commit a real key and to load it from `src/environments` instead |
| Key in memory | None |

## What changed

- **`src/googlemaps.service.ts:113`:** `private apiKey` is now the test key instead of `'REMOVED'`.
- **Developer note:** the "Known gaps" bullet now says `apiKey` is a hard-coded test key, points to decision-005, and says to swap in a placeholder before committing a real key.
- **Decision entry:** `.memory/project/decisions/decision-005.md` records the full key value, tells future sessions to use it for testing without asking, and lists the rejected gitignored-file approach.
- **Not changed:** `src/environments/`, `.gitignore`, the README and the service spec.

## Verification

| Check | Result |
| --- | --- |
| `tsc` on `src/tsconfig.app.json` | Passed |
| `tsc` on `src/tsconfig.spec.json` | Passed |
| Does the spec depend on the key value? | No. `googlemaps.service.spec.ts` doesn't refer to `apiKey` or `'REMOVED'` |
| Service spec in a Node harness | Not run again. The change is one string value |
| A search returns parks with the test key | Not run. Needs the host browser with the CORS extension (see the service's developer note) |
| `ng build` and `ng test` | Not run: need Node 10 and Chrome |

## Before committing

- **Committing publishes the key.** `src/googlemaps.service.ts` and `decision-005.md` are both tracked in git.
- **The key is visible in the browser anyway.** Until the backend proxy deferred in decision-002 is built, anyone using the app can see the key.
- **This is a test key only.** decision-005 says not to put a real key there.

## Still to do

- [ ] Run a search on the host with the test key to confirm it's accepted
- [ ] Restrict the test key to the Geocoding and Places APIs and to localhost referrers in Google Cloud Console (a human does this)
- [ ] Commit the service, `decision-005.md`, `docs/api-key-handling-proposal.md` and this file
- [ ] Revoke or rotate the test key when rate limiting testing is done, and add a new decision entry when that happens
