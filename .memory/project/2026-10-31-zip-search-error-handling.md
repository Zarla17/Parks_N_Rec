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

## When to review or supersede this entry

This entry should be treated as current as long as `GooglemapsService.search()`
still uses the Observable-based pattern described above. It should be
reviewed or superseded if any of the following happen:

- The service is refactored away from Observables back to another pattern
  (e.g., if Angular's own conventions change, or if a future framework
  upgrade changes what's idiomatic).
- The US-only restriction (`country:US`) is deliberately removed or
  loosened to support international search — this would be a real product
  decision, not a bug fix, and should get its own new entry rather than
  silently contradicting this one.
- The search function's single-caller assumption changes (currently only
  `AppComponent.submit()` calls it) — if a second caller is added, the
  cancellation behavior from `switchMap` may need to be reconsidered, since
  it currently assumes only one active search makes sense at a time.

If any of these occur, add a new dated entry referencing this one rather
than editing this file directly, so the original reasoning remains visible
even after it's superseded.
