# Session checkpoint

## Goal
Audit `src/googlemaps.service.ts` (and `app.component.ts`) using the codebase-investigator agent, in stages, with read-only access and a file/line citation for every claim. The same agent ran every stage, so it kept its context from one stage to the next. Claude checked the agent's key citations against the files after each stage.

## What we found
- **Phase 1, is `agent-summary.md` accurate?** No.
  - The doc says the service is a mock with three hard-coded St. Louis parks (`doc:3`, `doc:32`). In fact it calls Google's Geocoding and Places APIs for real (`svc:78-106`).
  - The `Park` interface and the `Promise<Park[]>` return type don't exist.
  - The component row (`doc:28-29`) and the "uncommitted changes" note (`doc:49`) are also wrong.
  - Correct: the class and method names, the shape of one component calling one service, and the `submit()` call.
  - The service's own header comment (`svc:7-36`) is the accurate description.
- **Phase 2, code quality:**
  - **High:** the error handling, the crash on an empty ZIP result, the hardcoded API key, and calling Google straight from the browser.
  - **Medium:** the unchecked `status` field, the request-side CORS headers, the dead `handleError`, the `any` types, the nested Promises with a stale-response race, and the unencoded ZIP.
  - **Low:** variable shadowing, unused imports, `let` that should be `const`, console logging, commented-out code, and indentation.

## What changed
- **Scope:** the API key (H3) and CORS (H4) were moved out of this sprint, because fixing them needs account and infrastructure work.
- **Naming:** the combined ranking is called "Boundary 2", not "Phase 3".
- **Copying:** every report is saved as a file in the scratchpad folder and posted as a reply on its own, so `/copy` grabs it.

## Open decisions going into Boundary 2
These should have gone to the user. Instead, the agent decided them during Boundary 2. Each needs to be confirmed or overruled:
1. **Request-side CORS headers (M2):** in scope or out? It's CORS-related, but deleting them needs no infrastructure. *Agent's call: in, ranked Minor (m2).*
2. **Documenting the key and CORS limits in `agent-summary.md`:** in scope? *Agent's call: in, folded into I1.*
3. **Fixes tied to the key, such as the `status` check and ZIP encoding:** in scope? *Agent's call: in. Neither needs a working key.*
4. **Re-ranking after the descope:** should H1 and H2 move up to Critical now that the top items are out? *Agent's call: yes, as C1 and C2.*

## Still open now
- Everything is still read-only. Nothing has been fixed, and `agent-summary.md` hasn't been rewritten. The next stage could apply fixes, starting with C1, C2, I1 and the I2 tests.
- Some conclusions are inferred, not tested. The spec failing to inject `HttpClient` hasn't been checked by running the tests. Google's `status` behaviour comes from how the API works, not from anything in this repo.
