# Knowledge: Node/Toolchain Constraints for This Project

Last verified: 2026-10-29

## The core constraint
This project (Angular 7.2, webpack 4, `node-sass@4.11`) only builds and
tests successfully on **Node 10.x**. `Dockerfile.angular` pins
`node:10.24.1` for exactly this reason.

## What breaks on newer Node, and why
- **`npm run build` / `ng build`**: fails with
  `ERR_OSSL_EVP_UNSUPPORTED` (`error:0308010C:digital envelope
  routines::unsupported`). webpack 4 hashes modules with `md4`; Node 17+
  ships OpenSSL 3, which disables `md4` by default.
- **`node-sass@4.11`**: has no prebuilt binary for `linux/arm64`, so it
  fails to load entirely on an Apple Silicon container running a modern
  Node version, independent of the OpenSSL issue above.
- **`ng test` / Karma**: requires a real Chrome binary; the lean
  `agent-sandbox:parksAndRec` agent image does not include one.

## Why the agent's own container is Node 22, not Node 10
Claude Code requires Node >=22. This project's build tooling requires
Node 10. These two requirements are incompatible in one image, so this
project uses two separate Dockerfiles:
- `Dockerfile.agent` (Node 22) — runs the coding agent only.
- `Dockerfile.angular` (Node 10) — builds and tests the actual app.

## Practical implication for any agent working in this repo
Type-checking (`tsc --noEmit`) and linting (`tslint`/`ng lint`) work fine
under Node 22 and can be run directly inside the agent's own container.
**`ng build` and `ng test` cannot be verified inside the agent's own
container** — they require being run on the host, or inside a
Node-10-based container, before being considered verified.

## Ownership and review

This file is maintained by a human only; agents may read it but must not
write or edit it (enforced via deny rules in `.claude/settings.json`).
It should be reviewed and rewritten, not deleted, if this project's
Angular/Node toolchain is ever actually upgraded and this constraint no
longer holds — confirmed by a successful `ng build` and `ng test` run on
a newer Node version, not merely by an agent's unverified claim.
