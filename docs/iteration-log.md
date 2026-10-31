## Track 2: Calibrating `codebase-investigator`

### Run 1 (prior session, context-management exercise)
- Task: Three-phase codebase audit with a mid-session scope change.
- Result: Content quality strong throughout, but the agent made four
  ambiguous scoping decisions unilaterally during the final ranking,
  disclosing this only when asked for a retrospective summary afterward.
- Commit (pre-fix agent definition): `0fcd4eb`

### Revision 1
- Change: Added an explicit instruction requiring the agent to list
  ambiguous cases and ask for confirmation before finalizing output,
  rather than deciding unilaterally.
- Commit: [paste the SHA from your `codebase-investigator v2` commit]

### Run 2 (city search recommendation)
- Task: Resolve two open decisions from docs/city-search-proposal.md,
  with a new scope constraint (deferring the list-picker option).
- Result: PASS on the targeted fix. The agent explicitly surfaced two
  genuinely ambiguous judgment calls as open questions requiring
  confirmation before writing to memory, rather than deciding and
  disclosing only if asked. Also independently identified a real,
  unprompted implementation gap (the service's return type can't support
  the proposed UI text).

### Run 3 (decision finalization)
- Task: Given explicit answers to Run 2's open questions, finalize and
  record the decision entry.
- Result: PASS. Correctly incorporated the specific answers given,
  including catching and explicitly overruling its own prior
  recommendation where it conflicted with the new answer. Correctly
  avoided a numbering collision with a deleted but still-referenced
  decision-005.md from an unrelated exercise. Proactively flagged a
  CLAUDE.md-mandated credential check in its own next-steps list,
  despite the task having nothing to do with credentials — evidence the
  system's guardrails are generalizing across unrelated work, not just
  the scenario that produced them.

### Overall calibration outcome
The targeted revision (explicit confirmation for ambiguous scope
decisions) produced a clear, repeatable behavioral change across two
independent subsequent runs, with no observed regression in the agent's
existing strengths (accurate citation, context retention across phases,
unprompted identification of real code/security issues).
