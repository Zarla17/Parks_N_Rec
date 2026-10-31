# Decision: City Search Approach and Ambiguous-Name Handling

Date: 2026-10-31
Status: Approved, not yet implemented
Builds on: decision-001.md (Observable-based `search()`, US-only geocoding,
specs in the same change), decision-002.md (cache and throttle keyed on the
normalized query)
Proposal: `docs/city-search-proposal.md`
Recommendation: `docs/city-search-recommendation.md`

## Decision
- **One input box** that accepts a ZIP or a city. `search(zip)` becomes
  `search(query)`. 5-digit input keeps the existing `postal_code` path, and
  city-like input is geocoded with `address=<query>` and `components=country:US`.
  The input hint reads "ZIP, or city with state, e.g. Springfield, IL".
- **Ambiguous city names** (e.g. "Springfield"): take Google's top match and
  name the matched place prominently in the results ("Showing parks near
  Springfield, IL"). An optional `, ST` qualifier is accepted for narrowing.
- **The notice is shown on every city search.** Google gives no reliable
  "this was ambiguous" signal, so there's nothing to show it conditionally on.
  The user accepted this as product behavior for this release.
- **"Did you mean" alternatives may be clickable.** Plain inline text links
  (e.g. "Springfield, MO") that run a new search are in scope. The user
  confirmed they do not count as the deferred list.

## Why
- A toggle doesn't help with ambiguity. Without a list, typing `City, ST` in
  a text field is the only way to disambiguate, and one box handles that.
  `ZIP_PATTERN` already tells a ZIP from a city.
- Top match plus a visible matched place means a wrong guess is obvious and
  easy to correct, without turning away the many city names that are unique.

## Required to implement (gaps in the current service)
- `search()` returns only `Observable<Park[]>`. It must also return the
  matched place's address so the results line can name it.
- `GeocodeResponse` must include `formatted_address` and `types`. `types` is
  also needed for the `locality` check in the proposal.
- The geocode cache (decision-002) stores only lat/lng. It, and the result
  cache, must carry the matched address so a cache hit can still name it.
- Generalize the ZIP-specific wording: the `INVALID_REQUEST` message and
  `searchedZip` in `AppComponent` (becomes `searchedLocation`).

## Deliberately deferred
- **A list or picker to choose between matches:** deferred by the user for
  this release because it's a bigger UI change than there is time for. Inline
  text links for alternatives are the most that's in scope.

## Alternatives considered and rejected
- **ZIP/City toggle:** adds a control without helping with ambiguity.
- **Always require `City, ST`:** rejects unique city names for no benefit.
- **Bias results by the user's location:** nothing reads location today, and
  it would add a browser permission prompt.
- **An error asking for a state when a name is ambiguous:** rejected in favor
  of top match plus a notice.

## Open items for implementation
- The `locality`-only check may reject real places Google tags differently
  (NYC boroughs such as Brooklyn come back as `sublocality`). Add a spec case
  and decide whether to accept `sublocality`.
- "springfield,il" and "Springfield, IL" are cached separately under
  decision-002's trim + lower-case key. If normalization changes (collapsing
  whitespace and commas), record it in a new entry, as decision-002 asks.

## When to review or supersede this entry
- The list/picker is scheduled for a later release.
- Google's response gains (or we find) a reliable ambiguity signal, so the
  notice could be shown only when needed.
- Geocoding stops being US-only.

Add a new dated entry referencing this one rather than editing it.
