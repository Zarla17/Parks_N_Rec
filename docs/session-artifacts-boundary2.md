# Boundary 2: Ranked findings (Phases 1 + 2)

Read-only review, no files changed. Citations: `svc` = `src/googlemaps.service.ts`, `cmp` = `src/app/app.component.ts`, `spec` = `src/googlemaps.service.spec.ts`, `doc` = `agent-summary.md`. The API key and CORS issues are **out of scope** for this sprint. They are listed at the end and not ranked.

## Borderline calls

- **Request-side CORS headers (`svc:72-74`, `svc:92-94`): IN, ranked Minor (m2).** Deleting them needs no infrastructure change.
- **Placeholder key and CORS dependency not mentioned in the doc: IN, folded into I1.** Documenting them takes one sentence. Only fixing the key and CORS is out of scope.
- **Not checking Google's `status` field (folded into C2), and the unencoded ZIP (I5): IN.** Neither fix needs a working key.

## Critical

**C1. Failures are never handled.**
- `cmp:27-32`: `search(...).then(...)` has no `.catch`.
- `svc:81`: `.then` has only a success callback. The error callback at `svc:109-112` is commented out.
- `svc:123-134`: `handleError` is never called. It calls `window.alert` and returns an Observable via `throwError`.
- Effect: errors fail silently and the user sees no feedback. With the placeholder key, that probably means every search today.
- Fix: add a `.catch()` in `submit()` that shows an error in the template. Make `search()` reject with a typed error. Remove `handleError` and `window.alert`.
- From: Phase 2 H1 + M3, and a Phase 1 omission.

**C2. An unknown ZIP or a non-OK Google `status` crashes the search.**
- `svc:84-86`: reads `response.results[0].geometry.location` without checking that `results` has anything in it.
- `svc:38-55`: neither response interface declares `status`.
- `svc:106`: returns `response.results` without checking it.
- Effect: a TypeError, which C1 turns into a silent failure. Google reports errors such as `ZERO_RESULTS` and `REQUEST_DENIED` as HTTP 200 with a `status` field in the body (that's how the API works; it isn't visible in this repo).
- Fix: add `status` and `error_message` to the interfaces, reject when `status` isn't `OK` (return `[]` for `ZERO_RESULTS`), and check `results.length` before reading `[0]`.
- From: Phase 2 H2 + M1, and a Phase 1 omission.

## Important

**I1. agent-summary.md describes the service backwards.**
- `doc:3` says the search is "**mocked** … does not call Google APIs".
- `doc:32` says it "returns `Promise<Park[]>` with mock data" and "Defines the `Park` interface".
- The code: it calls Google's Geocoding API at `svc:78` and the Places Nearby Search API at `svc:88`. The only interfaces are at `svc:38-55`, and there is no `Park` interface.
- Fix: rewrite `doc:3` and `doc:32`. Add the placeholder key and the CORS dependency as known limitations (`svc:25-30`, `svc:62`, `svc:67`).
- From: Phase 1 claims 1, 3, 4 and 5, and omissions 2 and 5.

**I2. The service spec can't provide HttpClient, and it tests only that the service exists.**
- `spec:11`: `TestBed.configureTestingModule({})`. The service needs `HttpClient` (`svc:64`).
- The only test is `should be created`, at `spec:13-16`.
- Effect: the one test likely fails (inferred, not run), and nothing tests C1 or C2.
- Fix: import `HttpClientTestingModule`, then add tests for an empty result, a non-OK `status` and an HTTP error.
- From: Phase 1 claim 9.

**I3. `any` removes type safety.**
- `svc:68`: `search(zip: string): any`
- `cmp:28`: `(response: any)`
- `cmp:16`: `parks = [];` has no type.
- Fix: declare the return type as `Promise<NearbySearchResponse['results']>` and give `parks` the same type.
- From: Phase 2 M4.

**I4. Promises are nested, and an older search can overwrite a newer one.**
- `.toPromise().then` calls are nested at `svc:81` and `svc:103`.
- `svc:5` imports RxJS operators and never uses them.
- `cmp:30`: `this.parks = response;`
- Effect: if a user submits twice quickly, a slow first response can overwrite the second.
- Fix: chain the two requests with `switchMap` in one Observable, and add `catchError`.
- From: Phase 2 M5.

**I5. The ZIP goes into the URL unencoded and unchecked.**
- `svc:78`: ``address=${zip}&key=${this.apiKey}``
- Fix: build the query with `HttpParams` (as `svc:96-100` already does), and check the ZIP against `/^\d{5}$/`.
- From: Phase 2 M6.

**I6. agent-summary.md also describes the component wrongly.**
- `doc:28` says `parks: Promise`, but `cmp:16` is `parks = [];`.
- `doc:29` says the chips use the `async` pipe, but `app.component.html:29` is `<mat-chip *ngFor="let park of parks">`, with no `async`.
- Fix: correct `doc:28-29`.
- From: a side note to Phase 1 claim 6.

## Minor

- **m1 Stale repo-state note:** `doc:49` says there are "uncommitted changes…", but the working tree was clean at the start of the session. Delete or update the line. (Phase 1 claim 8)
- **m2 Useless request headers:** `svc:72-74` and `svc:92-94` set `Access-Control-*` and `Content-Type`. `Access-Control-*` are response headers, and together these force a preflight request. Delete both blocks. (Phase 2 M2)
- **m3 Console logging:** `svc:84, 104` and `cmp:24, 25, 29` log ZIPs and full API responses. Remove them, or only log outside production. (Phase 2 L5)
- **m4 Shadowed `response`:** the inner `response` at `svc:103` hides the outer one from `svc:83`. Rename them to `geo` and `places`. (Phase 2 L1)
- **m5 Unused imports:** `svc:4` (`Observable`, `of`; `throwError` is used only by the dead handler), `svc:5` (`retry`, `catchError`, `map`) and `cmp:2-3` (`FormsModule`, `MatChipsModule`, already in `app.module.ts:17,21`). (Phase 2 L2, L3)
- **m6 Commented-out code:** `svc:69` (an old St. Louis URL, the likely source of the "mock" claim), `svc:109-112` and `svc:118`. Delete it. (Phase 2 L6)
- **m7 `let` where nothing is reassigned:** `svc:70, 78, 85, 86, 88, 90`. Change these to `const`. (Phase 2 L4)
- **m8 Indentation:** the body of `submit()` at `cmp:23-33` is indented wrongly. Run the formatter. (Phase 2 L7)

## Out of scope (this sprint)

- **OOS-1 Hardcoded placeholder API key (Phase 2 H3):** `svc:62` `private apiKey = 'REMOVED';`, used at `svc:78` and `svc:100`. `environment.ts:5-7` has no setting for the key. *Reason:* needs a real, restricted Google Cloud key and a way to inject secrets or a proxy.
- **OOS-2 The browser calls Google's web-service endpoints directly (Phase 2 H4):** `svc:67` (`requires CORS - currently using an extension`), with requests at `svc:78`/`81` and `svc:88`/`103`. *Reason:* needs a backend proxy or a switch to the Maps JavaScript SDK.

## Top 3 this sprint

1. **C1:** add an error path from `search()` to the template.
2. **C2:** check `status` and `results` before reading `results[0]`.
3. **I1:** rewrite `doc:3` and `doc:32` so the doc stops calling the service a mock.

Write the I2 tests alongside C1 and C2 so those fixes are covered.
