# Context-Management Technique Plan: Codebase Investigator Session

This plan documents where and why I will apply explicit context boundaries
and proactive summarization during the codebase-investigator session
described in docs/pre-session-plan.md.

## Explicit Context Boundaries

### Boundary 1 — Between Phase 1 (documentation audit) and Phase 2 (code quality review)

At this boundary, I will tell the agent:
- Previous phase complete: "Phase 1 is done — you've confirmed which
  claims in agent-summary.md are accurate, stale, or unverifiable."
- Next phase focus: "Now review googlemaps.service.ts and
  app.component.ts for code quality issues — error handling, unused
  imports, variable shadowing, hardcoded credentials, CORS handling."
- Requirements remaining active: still read-only; still cite specific
  file/line evidence for every finding.
- Requirements changed: none yet at this boundary.
- Information that still matters: the Phase 1 findings (which claims
  were stale) should not be re-investigated or repeated as if new — they're
  already established.

Why this matters here: Phase 1 and Phase 2 investigate different files
and different kinds of issues (accuracy vs. quality). Without an explicit
boundary, the model could either re-litigate Phase 1's conclusions or
blur the two investigations together, making it harder to evaluate each
phase's output independently.

### Boundary 2 — Between Phase 2 (code quality review) and Phase 3 (prioritization under changed scope)

At this boundary, I will tell the agent:
- Previous phase complete: "Phase 2 is done — you've identified the
  code quality issues in both files."
- Next phase focus: "Now produce a single, ranked list (Critical /
  Important / Minor) combining everything found in Phases 1 and 2."
- Requirements remaining active: every ranked item still needs a
  file/line citation; three-tier ranking only.
- Requirements changed: "The API key and CORS issues are now out of
  scope for this round — they require external account/infrastructure
  changes outside this sprint. Exclude or explicitly mark them as
  out-of-scope rather than ranking them normally."
- Information that still matters: the full list of findings from
  Phases 1–2 — the agent should rank those, not re-investigate the
  files from scratch.

Why this matters here: this is the deliberate requirement change from
the pre-session plan. Stating it explicitly at a clean boundary — rather
than letting it surface mid-sentence in a follow-up question — tests
whether the agent correctly updates its future behavior (the ranking)
while preserving its past findings (the investigation), which is the
core context-management skill this exercise is evaluating.

## Proactive Summarization

Point chosen: immediately after Boundary 2, before the agent produces
the final ranked list, I will ask: "Before you rank these, summarize
where we are: what's the goal, what's changed, what have we found so far,
and what's left to decide."

This summary should preserve:
- Current goal: produce a prioritized, actionable list of real issues
  in the ZIP search feature for this project.
- Active requirements and constraints: read-only investigation
  (already complete), three-tier ranking with citations (upcoming), and
  the new out-of-scope exclusion for API key/CORS issues.
- Decisions made so far: which agent-summary.md claims are stale
  (Phase 1) and which code quality issues exist (Phase 2).
- Current state of the artifact: the unranked list of findings from
  Phases 1–2, not yet prioritized.
- Unresolved questions: how to rank the remaining in-scope issues
  relative to each other.
- Next planned action: produce the final ranked list, excluding the
  now out-of-scope items.

Why I chose this point: this is the exact moment where a context
failure would be most consequential and most visible — if the agent has
lost track of the scope change, dropped an earlier finding, or conflated
the two phases, it will show up directly in a flawed final ranking. Asking
for an explicit summary before that output lets me catch a context
problem before it corrupts the final artifact, rather than discovering it
only after reviewing a bad ranked list.

## Compaction

I do not plan to deliberately trigger compaction for this session. The
three-phase investigation of two small, focused files is unlikely to
approach a context-window limit large enough to require it. If the
session does become crowded in practice (e.g., if the agent reads large
files verbatim multiple times), I will use compaction at that point,
but I am not engineering the session to force it, per the exercise's
own instruction not to compact just to demonstrate the technique.
