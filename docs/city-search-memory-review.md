# City Search: Memory Review and Approach

2026-10-31

Before proposing city search, this review checked the project's memory system as `CLAUDE.md` requires. It also compares the result with the current code and with `docs/city-search-proposal.md`, which already exists but isn't committed. The memory entries agree with that proposal. One fix is needed: the proposal cites old `.claude/memory/...` paths. Nothing is implemented yet, and three decisions are still open.

## What the memory system says

| Source | What it means for city search |
| --- | --- |
| `.memory/project/2026-10-31-zip-search-error-handling.md` | `search()` returns an Observable and handles errors with `catchError` and `handleError()`, so a new search cancels the one still running. City search should use the same pipe, not a second code path. |
| Same entry | Geocoding returns US results only (`country:US`). City search keeps that rule, so "Paris" doesn't find France. |
| Same entry | Tests are updated in the same change as the code. City-search tests are part of this feature, not a later task. |
| Same entry | Google status codes become plain messages. Some messages mention ZIP codes (for example, `INVALID_REQUEST` says "Please check the ZIP code"), so they need rewording. |
| `.memory/knowledge/node-toolchain-constraints.md` | `ng build` and `ng test` can't run in the agent container (Node 22, no Chrome). The work can be checked here with `tsc`, AOT `ngc`, tslint and the service spec run in Node. The real build and tests need Node 10 (`Dockerfile.angular`). |
| `.memory/reference/` | Empty. |

## Starting point

| Item | State |
| --- | --- |
| ZIP validation, friendly errors, Observable component wiring | Done, not committed (5 modified files) |
| Last commit | `35d88b1`, which doesn't compile |
| `src/app/app.component.spec.ts` | Out of date; it will fail under Karma (see `docs/zip-search-status-review.md`) |
| `docs/city-search-proposal.md` | Matches the memory entries, but cites `.claude/memory/...` paths. Those were renamed to `.memory/...` in `672cea3`. |

## Proposed approach

1. **Commit the ZIP work first,** so city search is a separate diff on top of a version that compiles.
2. **Service (`src/googlemaps.service.ts`):** change `search(zip)` to `search(query)`.
   - **5-digit input:** works exactly as it does now.
   - **City-like input:** a city name, optionally with a state (`Springfield, IL`), is geocoded with `address=<query>` and `components=country:US`.
   - **City filter:** the first result counts only if its `types` include `locality`, so "Main St" can't match a street. `sublocality` and `postal_town` are accepted too, so places like "Brooklyn" aren't rejected.
   - Everything after geocoding stays the same: the Places nearby search, status checks and `handleError()`.
3. **Messages:** reword them to cover both ZIP codes and cities, e.g. "We couldn't find X. Please check it and try again."
4. **Component and template:**
   - The label becomes "ZIP code or city".
   - The Search button checks `isValidQuery()` instead of `isValidZip()`.
   - `searchedZip` becomes `searchedLocation`.
   - The results line shows the place Google matched ("Parks near Springfield, IL"), so a wrong guess for an ambiguous name is visible.
5. **Spec (`src/googlemaps.service.spec.ts`):** add tests for a city, a city with state, an unknown city, a result that isn't a city, and input that's neither a ZIP nor a city.
6. **Memory:** once the approach is approved, add a new dated decision entry under `.memory/project/`. The existing entry and `.memory/knowledge/` are not edited.

## Verification plan

| Check | Where |
| --- | --- |
| `tsc` on `src/tsconfig.app.json` and `src/tsconfig.spec.json` | Agent container |
| AOT `ngc` with `fullTemplateTypeCheck` | Agent container |
| tslint on changed files | Agent container |
| Service spec in a Node harness | Agent container |
| `ng build` and `ng test` | Node 10 only (host or `Dockerfile.angular`) |

## Open decisions

- [ ] **Input:** one box that works out whether it's a ZIP or a city (recommended), or a ZIP/City toggle?
- [ ] **Ambiguous city names** such as "Springfield": use Google's top match and show which place it picked (recommended), require `City, ST`, or show a list to choose from? The list is a bigger UI change.
- [ ] **Order:** commit the ZIP work first (recommended)? Should the outdated `app.component.spec.ts` be fixed in that commit or in the city-search change?
