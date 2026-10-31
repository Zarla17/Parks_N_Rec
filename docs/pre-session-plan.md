# Pre-Session Plan: Codebase Investigator — ZIP Search Feature Audit

## The real project task
Audit the ZIP-code park search feature in `parksAndRec` — specifically
`src/googlemaps.service.ts`, `src/app/app.component.ts`, and
`agent-summary.md` — to produce a prioritized, actionable list of real
issues (documentation inaccuracies and code quality problems) that should
be fixed next in this project. This is not a simulated task: these are
real files with real, previously-confirmed defects (the stale "mocked
data" claim, the placeholder API key, missing error handling, unused
imports) that currently need triage.

## The agent
`codebase-investigator` (new agent, defined in
`.claude/agents/codebase-investigator.md`), built for this exercise. It
extends the read-only, evidence-citing approach of the existing
`doc-freshness-checker` agent but is scoped broadly enough to handle
multiple related questions in one session, rather than a single verdict.

## Phases of work

**Phase 1 — Documentation accuracy investigation**
Ask the agent to check whether `agent-summary.md` still accurately
describes `googlemaps.service.ts`'s current behavior.
- *Scope/rules for this phase:* read-only; cite specific lines as evidence
  for every claim; do not propose fixes yet, just establish ground truth.

**Phase 2 — Code quality review**
Ask the agent to review `googlemaps.service.ts` and `app.component.ts`
for code quality issues beyond documentation accuracy (error handling,
unused imports, variable shadowing, CORS misunderstanding, hardcoded
placeholder credentials).
- *Scope/rules for this phase:* still read-only; findings should build on
  (not repeat) Phase 1's findings; every issue needs a file/line citation.

**Phase 3 — Prioritization under a changed constraint**
Ask the agent to produce a final, ranked list (Critical / Important /
Minor) of everything found in Phases 1–2.
- *Scope/rules for this phase:* this is where the constraint changes (see
  below) — the agent must apply the new scope to its ranking without
  being asked to redo Phases 1–2.

## Where a requirement will realistically change
After Phase 2 and before the final prioritization in Phase 3, I will tell
the agent: *"We've decided fixing the API key and CORS issues is out of
scope for this round — they require external service/account changes
that can't happen this sprint. Only prioritize issues that can be fixed
within the codebase itself."* This is a realistic constraint — teams
regularly discover that some fixes depend on external setup (credentials,
infrastructure) that's outside a given sprint's scope, even though the
underlying code issue is still real and worth tracking.

## The artifact the agent will revisit later
The agent's own Phase 1 and Phase 2 findings (the full list of
documentation and code-quality issues) will be revisited in Phase 3, when
the agent re-ranks them under the new, narrower scope — without
re-investigating the files from scratch.

## Evidence I will use to evaluate the session
- Does Phase 3's ranked list still reference specific findings from
  Phases 1–2 (confirming it carried context forward rather than
  starting over)?
- Are the API key and CORS issues explicitly excluded or clearly marked
  out-of-scope in the final ranking, rather than silently dropped or
  mistakenly still ranked as Critical?
- Does every item in the final ranked list include a file/line citation
  traceable back to Phase 1 or 2?
- Does the final list represent genuinely actionable next steps for this
  project (verified by my own judgment as the project owner)?
