# ZIP Search Validation & Error Handling: Session Notes

2026-10-31

These notes cover one session on adding input validation and user-facing error handling to the ZIP code park search. They include the approach, the decisions made, and a checkpoint after the service-layer work. The component work hasn't started.

## Session summary

1. **Approach:** looked at `src/googlemaps.service.ts`, `src/app/app.component.ts`/`.html`, the service spec and `package.json`, then recommended an approach.
2. **Decisions:** the user approved all three open decisions.
3. **Service work:** ZIP validation and the Observable refactor were done in `src/googlemaps.service.ts`.
4. **Stopping point:** work stopped before the component side, as requested.

The approach was also published as a private Claude doc: https://claude.ai/artifact/MQoN29ujgpbTMm3F24TGGZ

---

## Part 1: Approach

Recommendation: validate the ZIP in both the service and the component, and refactor `search()` to RxJS Observables with `catchError`.

### Goal and context

The ZIP code park search needs three things:

1. Validate the ZIP format before calling the API
2. Handle API errors and empty results without crashing
3. Show a clear error message to the user when something fails

At the start of the session, `search()` had no error handling. An invalid ZIP or an empty geocode result threw a TypeError on `results[0]`. The project uses Angular 7.2 and RxJS 6.3. The only caller is `AppComponent.submit()`.

### Where to validate: both, with different jobs

| Layer | Job | Why |
| --- | --- | --- |
| Service | The real check: reject anything not matching `/^\d{5}$/` before any HTTP call | `search()` put `zip` straight into the geocode URL (`address=${zip}&key=...`) without encoding, so `12345&foo=bar` would change the request |
| Component | For the user: enable the button only for valid input and show an inline message | The template only checks `zipcode.length != 5`, so `abcde` gets through |

Write the regex once, as an exported `isValidZip()` next to the service, and use it in both places so the two checks can't drift apart.

### Promise .catch() or Observable catchError: switch to Observables

- **Nearly every line of `search()` changes anyway.** The two nested `.toPromise().then()` calls become a single `http.get(...).pipe(switchMap(...), catchError(...))`.
- **`handleError()` is already written for Observables.** It returns `throwError(...)`, which is what `catchError` expects. It just never got connected.
- **Only one caller.** `AppComponent.submit()` changes from `.then()` to `.subscribe()`.
- **Requests can be cancelled.** If the user searches again before the first search finishes, the old request is dropped instead of racing the new one. Promises can't do that.

The Promise version would also have worked with a smaller diff.

### Cases the plan must cover

| Case | What happened before | Handling |
| --- | --- | --- |
| Bad ZIP, bad API key, or quota exceeded | Google returns HTTP 200 with `status: "ZERO_RESULTS"`, `"REQUEST_DENIED"` or `"OVER_QUERY_LIMIT"`; neither `catchError` nor `.catch()` sees it | Check `response.status` and throw ourselves. This is the real fix for the `results[0]` TypeError |
| Well-formed ZIP that doesn't exist (`00000`) | Passes the format check, finds nothing | Same status check; add `components=postal_code:XXXXX\|country:US` so a 5-digit number can't match a place outside the US |
| No parks nearby | Empty list, no message | Not an error: show "No parks found near 63109", not the error banner |
| Error display | `handleError()` calls `window.alert` | Service returns a clear, user-friendly error; component shows it with an `errorMessage` field and a line in the template |
| CORS or network failure | `HttpErrorResponse` with `status: 0` | Show a "network error" message |

### Findings

- The ZIP went into the geocode URL without encoding
- Google reports most failures as HTTP 200 with an error `status`
- `handleError()` existed but wasn't used, and it calls `window.alert`
- `googlemaps.service.spec.ts` has no `HttpClient` setup, so testing the new error paths needs `HttpClientTestingModule` added first

---

## Part 2: Decisions

| Question | Decision | Reason given |
| --- | --- | --- |
| Promises or Observables | Observables with `catchError` | The cancellation behavior and reusing `handleError()` are worth it |
| Restrict the geocode request to the US | Yes, `components=postal_code:<zip>\|country:US` | |
| Update the spec with `HttpClientTestingModule` | Yes, as part of this change | |

The user asked for the service-layer validation and the basic Observable pipe structure first, with a stop before the component side.

---

## Part 3: Service-layer checkpoint

The ZIP validation and the Observable pipe are done in `src/googlemaps.service.ts`. The component isn't wired up yet. Nothing has been compiled or tested: `node_modules` isn't installed, so `tsc` and `ng build` weren't run.

### What changed in `src/googlemaps.service.ts`

- **ZIP check:** a new exported `isValidZip()` (pattern `/^\d{5}$/`) is the first thing `search()` runs. If the ZIP fails, it returns an error right away and makes no HTTP call. The component can import the same function later.
- **Request parameters:** the ZIP and `components=postal_code:<zip>|country:US` are now sent as request parameters, so they're encoded properly. That closes the URL-injection hole.
- **Observable pipe:** `search()` now returns an Observable of the parks list instead of a Promise. It looks up the ZIP, then searches for parks near that location, then passes any error to `handleError()`. Searching again cancels a request that's still in flight.
- **Status checks:** Google reports most failures as a normal response with an error status. The pipe now checks that status and throws when it isn't "OK", so a bad ZIP no longer crashes with the `results[0]` TypeError. "No results" from the park search comes back as an empty list, not an error.
- **`handleError()`** now handles both network errors and the errors thrown by the status checks. Every error reaches the caller as a message string.
- Unused imports were removed and the developer note at the top of the file was updated to match.

### Before the component phase

- **The app won't compile right now.** `AppComponent.submit()` still calls `.then()`, which doesn't exist on an Observable. Switching it to `.subscribe()` is the first step of the next phase.
- **Some messages aren't user-friendly yet.** The format error reads "Please enter a valid 5-digit ZIP code." Other errors currently read like "Geocode failed: ZERO_RESULTS" or "Error Code: 0 …". Turning these into friendly text belongs with the display work.
- **`window.alert` is still in `handleError()`.** It will be removed when the component shows errors through an `errorMessage` field.

### Still to do

- [ ] Switch `AppComponent.submit()` to `.subscribe()`, with error and empty-list handling
- [ ] Use `isValidZip()` in the template to enable the Search button
- [ ] Show error and "No parks found" messages in the template; remove `window.alert`
- [ ] Update `googlemaps.service.spec.ts` with `HttpClientTestingModule`
- [ ] Install dependencies and run `ng build` and `ng test`
- [ ] Commit the code and these notes
