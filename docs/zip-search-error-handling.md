# ZIP Search Validation & Error Handling: Approach

2026-10-31

Recommendation: validate the ZIP in both the service and the component, and refactor `search()` to RxJS Observables with `catchError`.

## Goal and context

The ZIP code park search needs three things:

1. Validate the ZIP format before calling the API
2. Handle API errors and empty results without crashing
3. Show a clear error message to the user when something fails

Today `search()` in `src/googlemaps.service.ts` has no error handling. An invalid ZIP or an empty geocode result throws a TypeError on `results[0]`. The project uses Angular 7.2 and RxJS 6.3. The only caller is `AppComponent.submit()`.

## Where to validate: both, with different jobs

| Layer | Job | Why |
| --- | --- | --- |
| Service | The real check: reject anything not matching `/^\d{5}$/` before any HTTP call | `search()` puts `zip` straight into the geocode URL (`address=${zip}&key=...`) without encoding, so `12345&foo=bar` would change the request |
| Component | For the user: enable the button only for valid input and show an inline message | The template only checks `zipcode.length != 5`, so `abcde` gets through |

Write the regex once, for example as an exported `isValidZip()` next to the service, and use it in both places so the two checks can't drift apart.

## Promise .catch() or Observable catchError: switch to Observables

The usual argument for keeping the existing pattern doesn't really apply here:

- **Nearly every line of `search()` changes anyway.** The two nested `.toPromise().then()` calls become a single `http.get(...).pipe(switchMap(...), catchError(...))`.
- **`handleError()` is already written for Observables.** It returns `throwError(...)`, which is what `catchError` expects. It just never got connected.
- **Only one caller.** `AppComponent.submit()` changes from `.then()` to `.subscribe()`.
- **Requests can be cancelled.** If the user searches again before the first search finishes, the old request is dropped instead of racing the new one. Promises can't do that.

The Promise version would also work and makes a smaller diff, so it's a fine choice if this change should stay minimal.

## Cases the plan must cover either way

| Case | What happens today | Handling |
| --- | --- | --- |
| Bad ZIP, bad API key, or quota exceeded | Google returns HTTP 200 with `status: "ZERO_RESULTS"`, `"REQUEST_DENIED"` or `"OVER_QUERY_LIMIT"`; neither `catchError` nor `.catch()` sees it | Check `response.status` and throw ourselves. This is the real fix for the `results[0]` TypeError |
| Well-formed ZIP that doesn't exist (`00000`) | Passes the format check, finds nothing | Same status check; add `components=postal_code:XXXXX\|country:US` so a 5-digit number can't match a place outside the US |
| No parks nearby | Empty list, no message | Not an error: show "No parks found near 63109", not the error banner |
| Error display | `handleError()` calls `window.alert` | Service returns a clear, user-friendly error; component shows it with an `errorMessage` field and a line in the template |
| CORS or network failure | `HttpErrorResponse` with `status: 0` | Show a "network error" message |

## Checkpoint

No code has changed yet.

**Findings**

- The ZIP goes into the geocode URL without encoding
- Google reports most failures as HTTP 200 with an error `status`
- `handleError()` exists but isn't used, and it calls `window.alert`
- `googlemaps.service.spec.ts` has no `HttpClient` setup, so testing the new error paths needs `HttpClientTestingModule` added first

**Open decisions**

- [ ] Observables (recommended) or Promises?
- [ ] Add the `country:US` restriction to the geocode request?
- [ ] Update the spec as part of this change?
