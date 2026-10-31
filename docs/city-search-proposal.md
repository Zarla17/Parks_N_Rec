# City Search: Proposal

2026-10-31

This proposes adding search by city name alongside the existing ZIP search. Nothing is implemented yet. Three decisions are still open and are listed at the end.

## What the memory system says

| Source | What it means for city search |
| --- | --- |
| `.claude/memory/project/2026-10-31-zip-search-error-handling.md` | `search()` returns an Observable and handles errors with `catchError` and `handleError()`, so a new search cancels the one still running. City search uses the same pipe. |
| Same entry | Geocoding returns US results only (`country:US`). City search keeps that rule, so "Paris" doesn't find France. |
| Same entry | Tests are updated in the same change as the code. City-search tests are part of this feature, not a later task. |
| Same entry | Google status codes become plain messages. City search needs its own versions of those messages. |
| `.claude/memory/knowledge/node-toolchain-constraints.md` | `ng build` and `ng test` can't run in the agent container (Node 22, no Chrome). The work can be checked with `tsc`, `ngc`, tslint and the service spec run in Node. The real build needs Node 10 (`Dockerfile.angular`). |

## Starting point

| Item | State |
| --- | --- |
| ZIP validation, friendly errors, Observable component wiring | Done, not committed |
| Last commit | `35d88b1`, which doesn't compile |
| `src/app/app.component.spec.ts` | Out of date (see `docs/zip-search-status-review.md`) |
| `ng build` / `ng test` | Never run for this feature |

The ZIP work should be committed first, so city search is its own diff on top of a state that compiles.

## Proposed approach

- **Service (`src/googlemaps.service.ts`):** change `search(zip)` to `search(query)`, which decides between ZIP and city.
  - **5-digit input:** unchanged (`postal_code:<zip>|country:US`).
  - **City-like input:** letters, spaces, `-`, `'` and `.`, with an optional `, ST` such as `Springfield, IL`. Geocode with `address=<query>` and `components=country:US`.
  - **City filter:** Google's docs describe a `locality:` component as biasing results, not restricting them. Instead, check the first result's `types` for `locality`, so "Main St" can't resolve to a street.
  - Everything after geocoding (Places nearby search, status handling, `handleError()`) stays the same.
- **Messages:** make the ZIP-specific ones work for both: "We couldn't find X. Please check it and try again." Drop "check the ZIP code" from the `INVALID_REQUEST` message.
- **Component and template:**
  - The label becomes "ZIP code or city".
  - The Search button checks `isValidQuery()` in place of `isValidZip()`.
  - `searchedZip` becomes `searchedLocation`.
  - The results line names the place Google matched ("Parks near Springfield, IL"), so a wrong guess for an ambiguous city is visible.
- **Spec (`src/googlemaps.service.spec.ts`):** add tests for a city, a city with state, an unknown city, a result that isn't a city, and input that's neither a ZIP nor a city.
- **Memory:** once the approach is approved, add a new dated decision entry in `.claude/memory/project/`. The existing entry is not edited.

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
- [ ] **Ambiguous city names** such as "Springfield": take Google's top match and show which place it chose (recommended), require `City, ST`, or show a list to pick from? The list is a bigger UI change.
- [ ] **Commit the ZIP work first?** Recommended. Should the outdated `app.component.spec.ts` be fixed before or as part of that commit?
