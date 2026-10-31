# Decision: Client-Side Search Rate Limiting and Caching

Date: 2026-10-31
Status: Implemented (service + spec), not yet committed to main
Builds on: decision-001.md (Observable-based `search()`, errors as strings via `handleError()`)
Proposal: `docs/rate-limiting-proposal.md`

## Decision
Added three quota-saving layers inside `GooglemapsService.search()`, all
in-memory and per tab (reset on reload):
- **Result cache:** a repeat query within 5 minutes (`RESULT_CACHE_MS`)
  returns the stored parks with no API calls.
- **Geocode cache:** a query's lat/lng is kept for the life of the tab, so a
  repeat search after the result cache expires calls only Places.
- **Throttle:** a sliding window allows at most 10 searches that reach Google
  per 60 seconds (`SEARCH_LIMIT`, `SEARCH_WINDOW_MS`). Over the limit,
  `search()` returns `throwError(THROTTLE_MESSAGE)`, which reaches the
  component's existing error callback with no component changes.
- Time comes from an injectable `CLOCK` token (default `Date.now()`) so specs
  can control expiry and the window.

## Why
- The limits (10/min, 5 min), the in-memory lifetime, and doing this before
  city search were chosen by the user when resolving the proposal's open
  decisions.
- The limits live in the service, not the component, so a future second
  caller of `search()` (see decision-001's review criteria) is covered too.
- Cache and throttle key on the trimmed, lower-cased query rather than on
  anything ZIP-specific, so they carry over unchanged if city search lands.

## Also decided in this change (implementation details not in the proposal)
- **Cache hits don't count toward the throttle.** They make no Google calls,
  so throttling them would block the user without saving quota.
- **A search counts when it starts, not when it succeeds.** A cancelled
  (`switchMap`) or failed request has already been billed by Google.
- **Invalid ZIPs are rejected before the cache and throttle**, so they never
  count.
- **Only successful results are cached** (including an empty park list).
  Errors and unknown ZIPs are not, so a retry goes to Google.
- **Geocode entries don't expire within the tab.** A postal code's location
  is stable, and the cache dies on reload, well inside the time Google's
  terms allow lat/lng to be cached.
- Cached park arrays are copied in and out, so a caller mutating the result
  can't corrupt the cache.

## Deliberately deferred
- **Backend proxy** (per-IP limiting, hiding the key, fixing CORS): deferred
  by the user. It needs its own proposal.
- **Google Cloud Console quota caps and budget alert:** not code. A human has
  to set these up, and they are the only layer that actually guarantees the
  quota.
- **`sessionStorage` persistence:** rejected for now in favor of in-memory.

## Alternatives considered and rejected
- Throttling in `AppComponent`: rejected because it would not cover a second
  caller of `search()`.
- Reading `Date.now()` directly: rejected because the spec could not test the
  window or expiry without waiting in real time.

## When to review or supersede this entry
- A backend proxy is built. Limiting should then move server-side, and this
  client layer becomes a UX nicety rather than the main guard.
- City search lands and its queries need different normalization than
  trim + lower-case (e.g., collapsing whitespace or "St." vs "Saint").
- The cache moves to `sessionStorage` or longer-lived storage. Re-check
  Google's Places caching terms first.

Add a new dated entry referencing this one rather than editing it.
