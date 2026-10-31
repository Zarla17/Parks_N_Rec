# Audit: agent-summary.md vs src/googlemaps.service.ts

No, `agent-summary.md` is no longer accurate. It says the service is a mock, but the code makes real calls to Google's Geocoding and Places APIs.

## What the summary gets wrong

| Summary claim | Verdict | What the code says (`src/googlemaps.service.ts`) |
|---|---|---|
| L3: search is "**mocked**", returns "three hard-coded St. Louis parks", "does not call Google APIs" | Wrong | L78 builds a Geocoding URL and L81 sends it. L88–103 send a Places Nearby Search request (`rankby=distance`, `type=park`), and L106 returns `response.results`. The only St. Louis reference is a commented-out URL at L69. |
| L32: "with mock data" | Wrong | Same lines, L78–106. The data comes from Google's live responses. |
| L32: returns `Promise<Park[]>` | Partly right | L68 is declared `search(zip: string): any`. It does return a Promise at runtime (L81 → L103), resolving to the raw Places results. |
| L32: "Defines the `Park` interface (`name`, `vicinity`, `place_id`)" | Wrong | The file defines only `GeocodeResponse` (L38) and `NearbySearchResponse` (L49), and neither is exported. Those three fields exist only as optional fields on `NearbySearchResponse.results` items (L51–53). No `Park` interface exists anywhere in `src/`. |
| L49: "uncommitted changes to … the service and its spec" | Out of date | The working tree was clean at the start of the session. This one can't be checked against line numbers. |

## What the summary gets right

- **Names:** the class `GooglemapsService` (L60) and method `search(zip)` (L68).
- **Usage:** `submit()` calls the service, at `src/app/app.component.ts:27`.
- **App shape:** one component calls one service, with no routing (service L57–59; component L5, L19, L27).
- **Spec file:** the spec file exists, but its one test is likely broken. `src/googlemaps.service.spec.ts:11` doesn't provide the `HttpClient` the service needs (L64).
- **Mistake in the component row (L28):** the row also says the component holds `parks: Promise`, but `app.component.ts:16` is `parks = [];`.

## Important behaviour the summary leaves out

- **No real API key:** L62 sets `private apiKey = 'REMOVED';` and the key isn't loaded from `environments/`, so both requests will fail as-is.
- **Error handling is never used:** `handleError()` (L123–134) is never called, `retry` and `catchError` are imported but unused (L5), and the rejection handler at L109–112 is commented out.
- **Empty ZIP results crash the search:** L84–86 read `response.results[0].geometry` without checking whether there are any results.
- **Needs a CORS workaround:** L67 notes it depends on a browser extension that allows CORS. The `Access-Control-Allow-*` headers set on the requests (L73–74, L93–94) do nothing, because those are response headers.
- **Console logging:** the service writes to the console at L84 and L104.

The developer comment at the top of the service (L7–36, marked "Verified 2026-10-28") describes the code correctly. To fix the summary, rewrite its L3 and L32 using that comment, and correct the `parks` type in the L28 row.
