# City Search: Decision Checkpoint

2026-10-31

The open decisions on city search are resolved and recorded in `.memory/project/decisions/decision-006.md`. The approach is one input box, and Google's top match with a notice naming the matched place. The list/picker is deferred for this release. Nothing is implemented and nothing is committed yet.

## Decisions resolved

| Open decision | Resolved as |
| --- | --- |
| Input: one box or a ZIP/City toggle | One box, with the hint "ZIP, or city with state, e.g. Springfield, IL" |
| Ambiguous city names such as "Springfield" | Google's top match, with the matched place named in the results. An optional `, ST` narrows it |
| Show a list to pick from | Deferred for this release. It's a bigger UI change than there is time for |
| Does a clickable "did you mean" count as the deferred list? | No. Plain inline links (e.g. "Springfield, MO") that run a new search are in scope. Only a full picker is deferred |
| Is "top match plus a notice" acceptable? | Yes, for this release. The notice shows on every city search, because Google gives no reliable ambiguity signal |
| Commit the ZIP work first? | Still open (see `docs/city-search-proposal.md`) |

## What changed

- **Decision entry:** `.memory/project/decisions/decision-006.md` records the approach, the list deferral, the rejected alternatives and the code gaps below.
- **Numbering:** the entry is 006, not 005. `src/googlemaps.service.ts` and `docs/api-key-checkpoint.md` still refer to a `decision-005.md` about the API key that no longer exists, and reusing 005 would make those references point at city search.
- **Docs:** `docs/city-search-recommendation.md` holds the reasoning. Its "Open questions" section predates the answers above, and its "plain text only" suggestion was overruled.
- **Not changed:** source code, specs, `docs/city-search-proposal.md`.

## Code gaps to close during implementation

| Gap | Why it matters |
| --- | --- |
| `search()` returns only `Observable<Park[]>` | The results line can't name the matched place |
| `GeocodeResponse` lacks `formatted_address` and `types` | Needed for the matched name and the `locality` check |
| Geocode and result caches store no address | A cache hit would lose the matched name |
| `INVALID_REQUEST` message and `searchedZip` are ZIP-specific | Need the wording changes in the proposal |

## Verification

| Check | Result |
| --- | --- |
| Recommendation grounded in current code | Reviewed by the codebase-investigator agent against `src/googlemaps.service.ts` and `src/app/` |
| `tsc`, `ngc`, tslint, service spec | Not run. No code has changed |
| `ng build` and `ng test` | Not run: need Node 10 and Chrome |

## Still to do

- [ ] Decide whether to commit the ZIP work first, and whether to fix `app.component.spec.ts` before or with it
- [ ] Implement city search per decision-006, with spec cases for a city, a city with state, an unknown city, a non-city result and invalid input
- [ ] Decide whether `sublocality` (e.g. Brooklyn) passes the city check, and add a spec case
- [ ] Decide on cache-key normalization ("springfield,il" vs "Springfield, IL"). If it changes, add a new decision entry, as decision-002 asks
- [ ] Fix the `.claude/memory/...` paths in `docs/city-search-proposal.md`
- [ ] Fix or remove the stale `decision-005.md` references in `src/googlemaps.service.ts` and `docs/api-key-checkpoint.md`
- [ ] Check whether an API key is still in `src/googlemaps.service.ts` before committing (`CLAUDE.md` forbids credentials in the repo)
- [ ] Commit `decision-006.md`, the proposal, the recommendation and this file
