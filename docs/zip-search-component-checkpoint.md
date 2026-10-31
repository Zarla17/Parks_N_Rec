# ZIP Search: Component Checkpoint

2026-10-31

The component is wired to the Observable service, and the app compiles again. Errors show on the page instead of in `window.alert`, and the service spec now has 12 passing tests. `ng build` and `ng test` weren't run: `node-sass` won't load on Node 22, and no Chrome is installed for Karma. Nothing is committed yet.

## Starting point

| Item | State after `35d88b1` |
| --- | --- |
| `isValidZip()`, encoded params, `country:US` restriction | Done in the service |
| Observable pipe with status checks | Done in the service |
| `AppComponent.submit()` | Still called `.then()`, so the app didn't compile |
| Search button | Only checked `zipcode.length != 5`, so `abcde` got through |
| Error display | `window.alert` with raw text such as `Geocode failed: ZERO_RESULTS` |
| Service spec | No `HttpClient` setup, so the service couldn't be created |

## What changed

- **Friendly messages in `src/googlemaps.service.ts`:** each non-OK Google status and HTTP error now becomes a plain message (see the table below). `window.alert` is gone. The developer note describes the new display.
- **`AppComponent.submit()`:** it subscribes to `search()` and keeps `parks`, `errorMessage`, `loading` and `searchedZip`. A new search unsubscribes the previous one, so a slow old response can't overwrite a newer one.
- **Template:** the Search button is enabled only when `isValidZip()` passes and no search is running. The page shows a hint for a malformed ZIP, "Searching…", the error message, and "No parks found near X" when the list is empty.
- **Styles:** `app.component.scss` has styles for the hint and the error line.
- **`googlemaps.service.spec.ts`:** it uses `HttpClientTestingModule` and covers the invalid ZIP, request params, success, no parks, unknown ZIP, request denied, a Places failure, a network error and an HTTP 500. The hand-written `declare function` jasmine stubs are removed; `@types/jasmine` already provides them, and the stubs blocked every matcher except `toBeTruthy`.

## Error messages

| Case | What the user sees |
| --- | --- |
| Malformed ZIP | Please enter a valid 5-digit ZIP code. |
| `ZERO_RESULTS` from geocoding | We couldn't find ZIP code X. Please check it and try again. |
| `OVER_QUERY_LIMIT` or `OVER_DAILY_LIMIT` | The park search is busy right now. Please try again in a moment. |
| `REQUEST_DENIED` | The park search service is unavailable (request denied). |
| `INVALID_REQUEST` | The search request was invalid. Please check the ZIP code. |
| Network or CORS failure (HTTP status 0) | Network error: could not reach the search service. Check your connection and try again. |
| Other HTTP error | The search service returned an error (code). Please try again later. |
| No parks nearby | Not an error: "No parks found near X." |

## Verification

| Check | Result |
| --- | --- |
| `tsc` on `src/tsconfig.app.json` and `src/tsconfig.spec.json` | Passed |
| AOT `ngc` with `fullTemplateTypeCheck` | Passed; it also caught a deliberately broken binding, which was then reverted |
| `googlemaps.service.spec.ts` | 12/12 passed in Node, using jasmine-core, TestBed and a stub `document` |
| tslint on the changed app files | No findings |
| `ng build` | Not run: `node-sass@4.11` can't load on Node 22 |
| `ng test` | Not run: no Chrome for Karma |

## Before committing

- **`app.component.spec.ts` was already out of date.** It expects "Welcome to parksAndRec!" and declares no providers, Material modules or `HttpClient`. It will fail under Karma until it's updated.
- **The CLI build and tests need Node 10.** `Dockerfile.angular` uses `node:10.24.1`.

## Still to do

- [ ] Update `app.component.spec.ts`
- [ ] Run `ng build` and `ng test` under Node 10
- [ ] Commit the code and this file
