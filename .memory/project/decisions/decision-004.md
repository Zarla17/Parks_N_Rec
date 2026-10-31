# Decision: Service Spec Test Harness Location

Date: 2026-10-31
Status: Established convention
Builds on: decision-002.md (the 19 tests this harness runs)

## Decision
The Node-based test harness used to run `googlemaps.service.spec.ts`
outside of Karma (since Karma requires Chrome, unavailable in the agent's
own container, per `.memory/knowledge/node-toolchain-constraints.md`) is
kept in the session's scratchpad directory, not committed to the
repository.

## Why
- This harness exists specifically to work around an environment
  limitation of the agent's own container. It is not part of the
  project's real test infrastructure — the real, authoritative test run
  is `ng test` under Karma with a real browser, via Node 10.
- Committing a parallel, non-standard test runner to the repository would
  risk it being mistaken for the project's actual testing approach by a
  future session, or being relied upon instead of ever actually running
  the real Karma suite.

## Practical implication for any agent working in this repo
If a fresh session needs to verify `googlemaps.service.spec.ts` inside its
own container (Node 22, no Chrome), it should expect to need to construct
or reconstruct this kind of workaround harness itself, from scratch, each
time — it will not find one already checked into the repository, and
should not assume one from a previous session still exists.

## When to review or supersede this entry
This becomes unnecessary the moment the project's Node version constraint
is resolved (e.g., toolchain upgraded past Node 10's requirement) and
`ng test` can run directly inside the agent's own container. At that
point this entry should be marked superseded, not deleted, since it
explains a historical workaround.

