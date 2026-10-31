# ZIP Search: Status Review

2026-10-31

This review compares the continuity notes from the earlier session with the repository as it stands now. The notes describe commit `35d88b1`, but the working tree has moved past it. All four remaining steps in the notes are done in uncommitted changes, and the app type-checks again. `ng build` and `ng test` have still never been run.

## Notes compared with the repository

| Item in the notes | State in the repository |
| --- | --- |
| Service: `isValidZip()`, encoded params, `country:US`, `switchMap` pipe, status checks | Present in `src/googlemaps.service.ts` |
| `handleError()` returns a message string | Present |
| Deferred: raw Google statuses such as `ZERO_RESULTS` | Done: `apiStatusMessage()` maps each status to a plain message |
| Step 1: `submit()` uses `.subscribe()` | Done |
| Step 2: button uses ZIP validation | Done |
| Step 3: error and "no parks" messages, `window.alert` removed | Done |
| Step 4: spec uses `HttpClientTestingModule` | Done, with 12 tests |
| "`node_modules` isn't installed" | Out of date: it's installed now |

The notes also don't mention `docs/zip-search-component-checkpoint.md`, a later checkpoint that records the component work.

## Completed (uncommitted)

- **`src/googlemaps.service.ts`:** each non-OK Google status and HTTP error becomes a user-facing message. `ZERO_RESULTS` from geocoding becomes "We couldn't find ZIP code X. Please check it and try again." A network or CORS failure (HTTP status 0) and other HTTP errors get their own messages.
- **`AppComponent.submit()`:** it subscribes to `search()` and tracks `parks`, `errorMessage`, `loading` and `searchedZip`. Starting a new search unsubscribes the one still running, so a slow old response can't overwrite a newer one. `ngOnDestroy` unsubscribes as well.
- **Template:** the Search button uses `[disabled]="!zipValid || loading"`, built on the same `isValidZip()` as the service. The page shows a hint for a malformed ZIP, "Searching…", the error line (`role="alert"`) and "No parks found near X." There's no `window.alert` left in `src/`.
- **`app.component.scss`:** adds styles for the hint and the error line.
- **`src/googlemaps.service.spec.ts`:** covers an invalid ZIP, the request params, success, no parks, an unknown ZIP, a denied request, a Places failure, a network error and an HTTP 500.

## Verification

| Check | Result | Source |
| --- | --- | --- |
| `tsc` on `src/tsconfig.app.json` | Passed | Rerun in this review |
| `tsc` on `src/tsconfig.spec.json` | Passed | Rerun in this review |
| AOT `ngc` with `fullTemplateTypeCheck` | Passed | Component checkpoint, not rerun |
| Service spec in a Node harness | 12/12 passed | Component checkpoint, not rerun |
| `ng build` | Never run: `node-sass@4.11` can't load on Node 22 (this machine has v22.23.4) | |
| `ng test` | Never run: no Chrome for Karma | |

## Next steps

1. **Update `src/app/app.component.spec.ts`.** It was out of date before this feature started. It declares only `AppComponent`, with no `HttpClientTestingModule`, `FormsModule` or Material modules, and it expects the old "Welcome to parksAndRec!" text, so it will fail under Karma. The plan is to provide the service through the testing module, add `NO_ERRORS_SCHEMA` or the needed modules, and test `submit()`: a valid ZIP, an invalid ZIP, the error path, and cancelling a search when a new one starts.
2. **Run `ng build` and `ng test` under Node 10,** the version `Dockerfile.angular` uses (`node:10.24.1`). This would be the first real build of the feature. It needs the user's go-ahead to build a Node 10 container.
3. **Commit** the five modified files, `docs/zip-search-component-checkpoint.md` and this review. This replaces `35d88b1`, whose message says the app doesn't compile, with a working state. It needs the user's go-ahead on timing.
