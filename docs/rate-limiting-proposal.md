# Search Rate Limiting: Proposal

2026-10-31

This proposes rate limiting for the park search so the app stays within Google's API quota. Nothing is implemented yet. Four decisions are still open and are listed at the end.

## What the memory system says

| Source | What it means for rate limiting |
| --- | --- |
| `.memory/project/2026-10-31-zip-search-error-handling.md` | A new search cancels the one still running (`switchMap`, unsubscribe in `AppComponent.submit()`). Cancelling stops the browser from waiting for the response, but Google has already received the request and still bills it. Cancellation does not save quota. |
| Same entry | Errors reach the caller as plain message strings through `handleError()`. A "too many searches" message can use the same path, with no component changes. |
| Same entry, review criteria | The entry expects a second caller of `search()` someday. Putting the limit in the service, not the component, covers any future caller. |
| `.memory/knowledge/node-toolchain-constraints.md` | `ng build` and `ng test` can't run in the agent container (Node 22, no Chrome). The work can be checked here with `tsc`, tslint and the service spec run in Node. The real build needs Node 10 (`Dockerfile.angular`). |

## Starting point

| Item | State |
| --- | --- |
| Google calls per search | 2: Geocoding, then Places Nearby Search (`src/googlemaps.service.ts`) |
| Backend | None. The API key is sent to the browser. |
| Existing guard | The Search button is disabled while a search is running (`app.component.html`), which stops double-clicks |
| City search | Proposed, not implemented (`docs/city-search-proposal.md`; its decisions are still open) |

Because the key is in the browser, any limit written in Angular cuts down normal use only. Anyone can copy the key and call Google directly, and reloading the page resets any counter in the app.

## Proposed approach

Three layers, from the one that actually guarantees the quota to the one that fixes the root cause.

- **1. Hard caps in Google Cloud Console (no code; do this regardless).** Set daily and per-minute quota limits on the Geocoding and Places APIs, plus a billing budget alert. This is the only layer that guarantees the app stays under quota. The other layers only reduce how many calls are made.
- **2. Client-side changes in `GooglemapsService` (this repo, now):**
  - **Geocode cache:** a ZIP (or city) always maps to the same lat/lng, so keep an in-memory `Map<query, location>`. A repeat search skips the Geocoding call.
  - **Short result cache:** if the same query comes in within a few minutes, return the stored parks with no API calls at all. Google's Maps Platform terms limit caching Places content (lat/lng may be cached for a limited time), so check the current terms before keeping park results longer than a short session cache.
  - **Throttle:** a sliding window, for example at most 10 searches per minute per tab. It goes at the top of `search()` as a guard, the same way `isValidZip()` does, and returns `throwError('You're searching too quickly. Please wait a moment and try again.')`. The message reaches the component's existing error callback.
  - **Testable clock:** the throttle reads time from an injectable source, not `Date.now()` directly, so the spec can control it.
  - **Key on the query, not the ZIP:** cache and throttle keys use the trimmed, lower-cased query string, so they work unchanged if city search lands.
- **3. Backend proxy (recommend deferring; it's the real fix).** A small server that calls Google could rate-limit per IP, keep the key out of the browser, and fix the CORS gap already noted in the service's developer comment. It's a much bigger change and should get its own proposal.
- **Memory:** once the approach is approved, add a new dated decision entry in `.memory/project/`. The existing entry is not edited.

## Tests (`src/googlemaps.service.spec.ts`)

- A repeat search for a cached query makes no HTTP calls.
- A repeat search after the result cache expires, with the geocode still cached, makes one call (Places only).
- The 11th search inside the window is rejected with the throttle message and makes no HTTP calls.
- After the window passes (fake clock), searches are allowed again.
- Invalid ZIPs are still rejected before the throttle counts them.

## Verification plan

| Check | Where |
| --- | --- |
| `tsc` on `src/tsconfig.app.json` and `src/tsconfig.spec.json` | Agent container |
| tslint on changed files | Agent container |
| Service spec in a Node harness | Agent container |
| `ng build` and `ng test` | Node 10 only (host or `Dockerfile.angular`) |
| Console quota caps and budget alert | Google Cloud Console (done by a human) |

## Open decisions

- [ ] **Limits:** is 10 searches per minute per tab right, and how long should results stay cached (5–10 minutes recommended)?
- [ ] **Cache lifetime:** in-memory only, which resets on reload (recommended, simplest), or `sessionStorage`?
- [ ] **Backend proxy:** defer it (recommended), or scope it now?
- [ ] **Order with city search:** rate limiting first (recommended; it's smaller and keys on the query, so it carries over), or after?

## Side note

`docs/city-search-proposal.md` cites `.claude/memory/...` paths, but the files live under `.memory/`.
