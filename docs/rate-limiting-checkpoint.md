# Search Rate Limiting: Implementation Checkpoint

2026-10-31

`GooglemapsService` now has a result cache, a geocode cache and a throttle, as described in `docs/rate-limiting-proposal.md`. Type-checking passes, and the service spec has 19 passing tests in a Node harness. `ng build` and `ng test` weren't run: they need Node 10 and Chrome. Nothing is committed yet.

## Decisions resolved

| Open decision in the proposal | Resolved as |
| --- | --- |
| Limits | 10 searches per minute per tab; results cached for 5 minutes |
| Cache lifetime | In-memory only; resets on reload |
| Backend proxy | Deferred |
| Order with city search | Rate limiting first |

## Starting point

| Item | State before this change |
| --- | --- |
| Google calls per search | 2, every time: Geocoding, then Places Nearby Search |
| Repeat searches | Called Google again, even for the same ZIP |
| Existing guard | Search button disabled while a search runs (stops double-clicks only) |
| Service spec | 12 tests, no clock control |

## What changed

- **Result cache in `src/googlemaps.service.ts`:** searching the same query again within 5 minutes (`RESULT_CACHE_MS`) returns the stored parks with no API calls. Only successful results are cached, including an empty park list. Arrays are copied in and out, so a caller can't change the cache by changing the result.
- **Geocode cache:** a query's lat/lng is kept until the tab reloads. A repeat search after the result cache expires calls only Places.
- **Throttle:** a rolling window allows at most 10 searches that reach Google per 60 seconds (`SEARCH_LIMIT`, `SEARCH_WINDOW_MS`). It sits at the top of `search()`, after the ZIP check, and returns `throwError(THROTTLE_MESSAGE)`. The message reaches the component's existing error callback, so `AppComponent` didn't change.
- **Testable clock:** time comes from an injectable `CLOCK` token (default `Date.now()`), so the spec can move time forward.
- **Keys:** cache and throttle use the trimmed, lower-cased query, so they should carry over to city search unchanged.
- **Developer note:** the comment at the top of the service now has a "Quota protection" section.
- **Decision entry:** `.memory/project/decisions/decision-002.md`.

## How a search is handled now

| Step | Outcome |
| --- | --- |
| 1. ZIP fails `isValidZip()` | Rejected; doesn't count toward the limit |
| 2. Result cached and under 5 minutes old | Stored parks returned; no calls; doesn't count toward the limit |
| 3. 10 searches already in the last minute | Rejected with the throttle message; no calls |
| 4. Location cached | Counts toward the limit; Places only (1 call) |
| 5. Otherwise | Counts toward the limit; Geocoding + Places (2 calls) |

New message: "You're searching too quickly. Please wait a moment and try again."

## Choices not settled by the proposal

- **Cache hits don't count toward the limit.** They make no Google calls, so throttling them would block the user without saving quota.
- **A search counts when it starts, not when it succeeds.** Google has already billed a request that was cancelled or failed.
- **Failed searches aren't cached**, so retrying after an error goes back to Google.
- **Location cache entries don't expire until reload.** A postal code's location doesn't change, and the cache is cleared on reload, well within the time Google's terms allow lat/lng to be cached.

## Tests added (`src/googlemaps.service.spec.ts`)

| Spec | From the proposal? |
| --- | --- |
| A repeat search is served from the result cache with no requests | Yes |
| After the result cache expires, only Places is called | Yes |
| The search after the limit is rejected with no requests | Yes |
| Searches are allowed again once the window passes | Yes |
| An invalid ZIP is rejected before the throttle counts it | Yes |
| Failed searches aren't cached | Added |
| Cache hits don't count toward the limit | Added |

## Verification

| Check | Result |
| --- | --- |
| `tsc` on `src/tsconfig.app.json` and `src/tsconfig.spec.json` | Passed |
| `googlemaps.service.spec.ts` | 19/19 passed in Node, using jasmine-core, TestBed and a stub `document` (harness kept in the session scratchpad, not the repo) |
| Do the new specs catch real bugs? | Yes. Disabling the result cache failed 2 specs; raising the limit failed 1 |
| tslint on changed files | 4 errors, all on lines already there: `let url1`, `httpOptions1`, `url2` and `httpOptions2` should be `const` |
| `ng build` | Not run: needs Node 10 |
| `ng test` | Not run: needs Node 10 and Chrome |

## Before committing

- **This doesn't guarantee the quota.** The API key is in the browser, so anyone can call Google directly, and reloading resets the counter. Only quota caps in Google Cloud Console guarantee it.
- **The proposal has an outdated path.** `docs/rate-limiting-proposal.md` refers to `.memory/project/2026-10-31-zip-search-error-handling.md`, which is now `.memory/project/decisions/decision-001.md`.
- **The CLI build and tests need Node 10.** `Dockerfile.angular` uses `node:10.24.1`.

## Still to do

- [ ] Set daily and per-minute quota caps on the Geocoding and Places APIs, plus a budget alert, in Google Cloud Console (a human does this)
- [ ] Decide whether to fix the 4 existing `let` → `const` lint errors in this change
- [ ] Run `ng build` and `ng test` under Node 10
- [ ] Commit the code, `decision-002.md` and this file
- [ ] Write a separate proposal for the backend proxy, when it's picked up
