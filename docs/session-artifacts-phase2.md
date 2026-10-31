# Phase 2: Code-quality review of googlemaps.service.ts and app.component.ts

Read-only review, no files changed. `svc` = `src/googlemaps.service.ts`, `cmp` = `src/app/app.component.ts`.

## High

**H1. Failures are never handled, so they become unhandled promise rejections.**
- `cmp:27-32`: `search(...).then(...)` has no `.catch`.
- `svc:81`: `.then` has only a success callback. The error callback at `svc:109-112` is commented out.
- Effect: network or HTTP errors fail silently, and the user sees no feedback.
- Fix: add a `.catch()` in `submit()` that sets an error state for the template to show.

**H2. An invalid ZIP crashes the search.**
- `svc:84-86` reads `response.results[0].geometry.location` without checking that `results` has anything in it.
- Effect: an empty result throws a TypeError, which then fails silently because of H1.
- Fix: check `results.length` (and `status`, see M1) before reading `[0]`.

**H3. The API key is hardcoded.**
- `svc:62`: `private apiKey = 'REMOVED';`, used at `svc:78` and `svc:100`.
- `environments/environment.ts:5-7` has no setting for the key.
- Effect: the requests fail as written, and pasting a real key into this line would commit it to git.
- Fix: load the key from environment config, or keep it on a backend proxy. Either way, restrict the key.

**H4. The browser calls Google's web-service endpoints directly.**
- `svc:67`: `/* requires CORS - currently using an extension to allow CORS */`
- Requests are sent from `svc:78`/`svc:81` and `svc:88`/`svc:103`.
- Effect: Google's web-service endpoints don't send CORS headers, so the search fails for any user without a CORS-disabling browser extension.
- Fix: send both calls through a backend proxy, or use the Maps JavaScript SDK (`Geocoder` and `PlacesService`).

## Medium

**M1. Google's `status` field is never checked.**
- The interfaces at `svc:38-55` don't declare `status`.
- Effect: Google reports problems such as `REQUEST_DENIED` and `OVER_QUERY_LIMIT` as HTTP 200 with a `status` field in the body (that's how the API works; it isn't visible in this repo). The code turns them into a crash or an empty list.
- Fix: add `status` and `error_message` to the interfaces, and reject when `status` isn't `OK` or `ZERO_RESULTS`.

**M2. The requests set `Access-Control-*` headers.**
- `svc:72-74` and `svc:92-94`.
- Effect: these are response headers, so they do nothing on a request. Together with `Content-Type` they make the browser send an extra preflight request.
- Fix: delete both header blocks.

**M3. The error handler is never called.**
- `handleError` (`svc:123-134`) is never called. It uses `window.alert` and returns an Observable via `throwError`, which can't plug into the Promise chain.
- Fix: hook it up with `catchError`, or replace it with a handler that works with Promises.

**M4. `any` removes type safety.**
- `svc:68`: `search(zip: string): any`
- `cmp:28`: `(response: any)`
- `cmp:16`: `parks = [];` has no type.
- Fix: declare the return type as `Promise<NearbySearchResponse['results']>` and give `parks` the same type.

**M5. Promises and Observables are mixed, and a slow response can overwrite a newer one.**
- `.toPromise()` calls are nested at `svc:81` and `svc:103`, while `retry`, `catchError` and `map` (`svc:5`) are imported but unused.
- Effect: if a user submits twice quickly, a slow first response can overwrite the second (`cmp:30`).
- Fix: return an Observable built with `pipe(switchMap(...), map(...), catchError(...))`.

**M6. The ZIP goes into the URL unencoded and unchecked.**
- `svc:78`: ``address=${zip}&key=...``
- Effect: an `&` or `#` in the input can add or cut off query parameters.
- Fix: build the query with `HttpParams`, and check the ZIP against `/^\d{5}$/` in the service.

## Low

- **L1 Shadowing:** the inner `response` at `svc:103` hides the outer `response` from `svc:83`. Rename them to `geo` and `places`.
- **L2 Unused imports in the service:** `svc:4` (`Observable`, `of`; `throwError` is used only by the dead handler) and `svc:5` (`retry`, `catchError`, `map`).
- **L3 Unused imports in the component:** `cmp:2-3` (`FormsModule`, `MatChipsModule`). These are already registered in `app.module.ts:17,21`.
- **L4 `let` where `const` fits:** `svc:70, 78, 85-86, 88, 90`.
- **L5 Console logging left in:** `svc:84, 104` and `cmp:24, 25, 29`.
- **L6 Commented-out code:** `svc:69` (an old hard-coded St. Louis URL, the likely source of the Phase 1 "mock" claim), `svc:109-112` and `svc:118`.
- **L7 Indentation:** the body of `submit()` at `cmp:24-32` is indented wrongly.

## Fix these first

1. **CORS setup** (H4 + M2): add a backend proxy or switch to the Maps JavaScript SDK, and remove the request headers.
2. **Error handling** (H1 + H2 + M1): check `results` and `status`, and add a rejection path that the component shows to the user.
3. **API key** (H3): move it out of the source, load it from config or a proxy, and restrict it.
