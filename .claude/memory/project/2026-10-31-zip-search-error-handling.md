# Decision: ZIP Search Validation and Error Handling Approach

Date: 2026-10-31
Status: Implemented (service + component), not yet committed to main

## Decision
Refactored `GooglemapsService.search()` from Promises to RxJS Observables
with `catchError`, rather than patching the existing `.then()` chain.

## Why
- `handleError()` already existed and returned `throwError(...)`, built for
  Observables, but was never connected to anything.
- Observables let a new search cancel an in-flight one (`switchMap`), so a
  slow stale response can't overwrite a newer result. Promises can't do this.
- Nearly every line of `search()` needed to change anyway to add ZIP
  validation and Google API status checking, so keeping Promises would not
  have produced a meaningfully smaller diff.

## Also decided in this change
- Restrict the geocode request to US results only
  (`components=postal_code:<zip>|country:US`), to prevent a 5-digit number
  matching a non-US place.
- Update `googlemaps.service.spec.ts` with `HttpClientTestingModule` as
  part of this same change, not deferred to a later task.

## Deliberately deferred
- Error messages were initially left as raw Google API status strings
  (e.g., "ZERO_RESULTS"); user-friendly text was a separate, later step
  within the same feature, not a forgotten item.

## Alternatives considered and rejected
- Keeping Promises with a simple `.catch()` added: rejected because it
  would not have let us reuse `handleError()` or support request
  cancellation, for comparable implementation effort.
