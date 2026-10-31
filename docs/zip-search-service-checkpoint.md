# ZIP Search: Service-Layer Checkpoint

2026-10-31

The ZIP validation and the Observable pipe are done in `src/googlemaps.service.ts`. The component isn't wired up yet. Nothing has been compiled or tested: `node_modules` isn't installed, so `tsc` and `ng build` weren't run.

## Decisions

| Question | Decision |
| --- | --- |
| Promises or Observables | Observables with `catchError` |
| Restrict the geocode request to the US | Yes, `components=postal_code:<zip>\|country:US` |
| Update the spec with `HttpClientTestingModule` | Yes, as part of this change |

## What changed in `src/googlemaps.service.ts`

- **ZIP check:** a new exported `isValidZip()` (pattern `/^\d{5}$/`) is the first thing `search()` runs. If the ZIP fails, it returns an error right away and makes no HTTP call. The component can import the same function later.
- **Request parameters:** the ZIP and `components=postal_code:<zip>|country:US` are now sent as request parameters, so they're encoded properly. That closes the URL-injection hole.
- **Observable pipe:** `search()` now returns an Observable of the parks list instead of a Promise. It looks up the ZIP, then searches for parks near that location, then passes any error to `handleError()`. Searching again cancels a request that's still in flight.
- **Status checks:** Google reports most failures as a normal response with an error status. The pipe now checks that status and throws when it isn't "OK", so a bad ZIP no longer crashes with the `results[0]` TypeError. "No results" from the park search comes back as an empty list, not an error.
- **`handleError()`** now handles both network errors and the errors thrown by the status checks. Every error reaches the caller as a message string.
- Unused imports were removed and the developer note at the top of the file was updated to match.

## Before the component phase

- **The app won't compile right now.** `AppComponent.submit()` still calls `.then()`, which doesn't exist on an Observable. Switching it to `.subscribe()` is the first step of the next phase.
- **Some messages aren't user-friendly yet.** The format error reads "Please enter a valid 5-digit ZIP code." Other errors currently read like "Geocode failed: ZERO_RESULTS" or "Error Code: 0 …". Turning these into friendly text belongs with the display work.
- **`window.alert` is still in `handleError()`.** It will be removed when the component shows errors through an `errorMessage` field.

## Still to do

- [ ] Switch `AppComponent.submit()` to `.subscribe()`, with error and empty-list handling
- [ ] Use `isValidZip()` in the template to enable the Search button
- [ ] Show error and "No parks found" messages in the template; remove `window.alert`
- [ ] Update `googlemaps.service.spec.ts` with `HttpClientTestingModule`
- [ ] Commit `docs/zip-search-error-handling.md` and this file along with the code
