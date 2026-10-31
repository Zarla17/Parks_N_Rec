# City Search: Recommendation

2026-10-31

This resolves two of the open decisions in `docs/city-search-proposal.md`, taking into account a new constraint: the "show a list to pick from" option is deferred for this release because it's too big a UI change. Neither recommended choice depended on the list, so the deferral doesn't change them. Nothing is implemented yet. Two questions still need an answer before the decision entry is written.

## Decisions resolved

| Open decision in the proposal | Recommended |
| --- | --- |
| Input: one box or a ZIP/City toggle | One box, with a hint: "ZIP, or city with state, e.g. Springfield, IL" |
| Ambiguous city names such as "Springfield" | Take Google's top match, name the matched place prominently, and accept an optional `, ST` |
| Show a list to pick from | Deferred for this release (new constraint) |
| Commit the ZIP work first? | Not covered here. Still open in the proposal |

## Why

- **One box.** A toggle doesn't help with ambiguity. Without a list, the only way to tell Springfields apart is typing `City, ST` into a text field, and one box handles that. Telling a ZIP from a city is easy with the existing `ZIP_PATTERN` check in `src/googlemaps.service.ts`.
- **Top match with a notice.** For example: "Showing parks near Springfield, IL. Not the right one? Add a state, like 'Springfield, MO'."
- **Rejected: always require `City, ST`.** It would turn away the many city names that are unique.
- **Rejected: bias by the user's location.** Nothing in the code reads location today, and it would add a browser permission prompt.

## What the memory system says

| Source | What it means here |
| --- | --- |
| `.memory/project/decisions/decision-001.md` | `search()` is Observable-based with `switchMap` cancellation, US-only (`country:US`), and specs change in the same commit as the code |
| `.memory/project/decisions/decision-002.md` | Result and geocode caches are keyed on the trimmed, lower-cased query. The entry says to revisit this if city queries need different normalization |
| `.memory/knowledge/node-toolchain-constraints.md` | `ng build` and `ng test` can't run in the agent container |

## Code gap to close first

The results line "Parks near Springfield, IL" (proposal, "Proposed approach") can't be built with the service as it is:

- `search()` returns only `Observable<Park[]>`, so it can't say which place Google matched.
- The `GeocodeResponse` type has neither `formatted_address` nor `types`. The `types` field is also needed for the proposal's `locality` check.
- The geocode cache stores only lat/lng, so a cached search would lose the matched name.

The return type and both caches need to carry the matched address.

## Risks

- **`locality`-only check.** Some real places come back with a different type. NYC boroughs such as Brooklyn are `sublocality`. Add a spec case.
- **Cache keys.** "springfield,il" and "Springfield, IL" are cached separately. Normalize whitespace and commas, and record that in a new decision entry, as decision-002 asks.
- **ZIP-only wording.** The `INVALID_REQUEST` message ("check the ZIP code") and the component's `searchedZip` (`app.component.ts`, `app.component.html`) need the changes the proposal already describes.
- **Dead links.** The proposal cites `.claude/memory/...` paths that don't exist; the real directory is `.memory/`. A comment in `src/googlemaps.service.ts` points to a `decision-005.md` that doesn't exist.

## Open questions

- [ ] **Does a "did you mean" with clickable alternatives count as the deferred list?** Recommended: yes. Keep the notice as plain text, because a row of links that start new searches is a small picker.
- [ ] **Is "top match plus a notice" acceptable as product behaviour?** Google gives no clear signal that a name was ambiguous, so the notice would appear on every city search. The alternative is an error asking for a state.

## Still to do

- [ ] Answer the two open questions
- [ ] Add a decision entry in `.memory/project/` recording the list deferral and these choices
- [ ] Fix the `.claude/memory/...` paths in `docs/city-search-proposal.md`
