# Memory Architecture

This document describes the persistent memory system actually implemented
in this repository, under .memory/, as of this submission.

## The workflow this system is built around

The ZIP/city park search feature (src/googlemaps.service.ts,
src/app/app.component.ts) was chosen as the real workflow motivating
this system. It involves genuine architectural decisions (Observables vs.
Promises, scope boundaries like US-only results), a hard environmental
constraint that recurs across sessions (the Node 10 vs. Node 22 toolchain
split), and ongoing, not-yet-finished work — exactly the kind of context a
fresh session cannot reliably infer from the repository alone, as directly
demonstrated in the earlier no-notes vs. with-notes comparison exercise.

## What a fresh session needs, and where it lives

- Why a decision was made, not just what was decided — the repository
  shows the Observable-based code, but not that it was chosen specifically
  because handleError() already existed for Observables and because
  cancellation was needed. This lives in Project Memory.
- Constraints that don't change often but aren't visible in any one
  file — the Node 10/22 toolchain split spans two Dockerfiles and isn't
  stated anywhere as a single fact. This lives in Knowledge Files.
- Large or rarely-needed reference material — not currently applicable
  to this project (see the Indexed References section below).
- What changes constantly and should NOT be memorized — the current
  git diff, the current pass/fail state of tests, which files are
  currently uncommitted. The repository itself (via git status, git
  log, and the actual file contents) is already the authoritative,
  self-updating source for this. Storing it in memory would just create a
  second copy that goes stale the moment the next commit happens, which is
  exactly what happened to the continuity notes in the earlier exercise.
- What should remain stable unless a human changes it — Knowledge
  Files. The Node toolchain constraint should not change unless a human
  verifies the project's dependencies have actually been upgraded; an
  agent discovering a workaround should not be able to unilaterally
  declare the constraint resolved.
- What should never be stored — see the Exclusions section.

## Project Memory: .memory/project/

What belongs here: dated, append-only Decision Entries recording a
significant choice, its reasoning, alternatives considered and rejected,
and anything deliberately deferred. Also appropriate: current priorities
and known, unresolved questions tied to in-progress work (e.g., the three
open decisions logged in the city-search proposal).

Why this location: this information changes as the project evolves,
but it should accumulate, not be overwritten — each entry is a snapshot of
reasoning at a point in time, valuable even after the surrounding code
changes again.

Who may update it: a human only. Enforced via deny rules in the
project's committed .claude/settings.json, blocking the Write and Edit
tools and Bash commands referencing the path. This is a verified
technical control, not just a stated convention — confirmed by directly
forcing a Write tool call against this directory, which was refused by
the permission system itself ("File is in a directory that is denied by
your permission settings"), with git status confirming zero changes
afterward. A sufficiently obscure or indirect shell command could
theoretically still evade a pattern-based Bash deny rule; a PreToolUse
hook would close that residual gap completely but was judged beyond this
project's current needs.

What triggers review or replacement: a new entry is added whenever an
architectural decision is made, an alternative is explicitly rejected, or
work is deliberately deferred. A human should periodically skim this
folder (not necessarily after every entry) to confirm accumulated entries
still reflect reality, since an entry can become outdated by later code
changes, as happened in this project (the ZIP decision entry described
commit 35d88b1, which was already stale by the time a later session read
it — the session correctly treated the repository, not the entry, as the
source of truth for current state, which is the expected and correct
behavior).

What's intentionally excluded: verbatim conversation transcripts, a
restatement of code that's already self-evident from reading the file,
and routine status updates with no real decision content (e.g., "ran tsc,
it passed" does not need its own entry).

## Knowledge Files: .memory/knowledge/

What belongs here: stable, independently-verified facts about the
system's constraints and standards. Currently: node-toolchain-
constraints.md, documenting the Node 10/22 split and exactly which
commands can and cannot be verified inside the agent's own container.

Why this location: unlike project decisions, this information
shouldn't change just because one session decides it should — it reflects
constraints external to any single feature, confirmed by repeated,
independent reproduction (the OpenSSL and node-sass failures were each
diagnosed and confirmed on more than one occasion in this project's
history).

Who may update it: a human only. Enforced technically, not just by
convention, via deny rules in .claude/settings.json blocking both
Write and Edit tool access to .memory/knowledge/**. The agent may
read these files freely to orient itself, but cannot modify them, even if
it believes it has found an exception or a fix.

What triggers review or replacement: a knowledge file should be
revisited when the underlying constraint itself might have changed, such
as if this project's Angular/Node toolchain is ever actually upgraded. It
is rewritten to reflect the new reality at that point, not deleted,
since the history of why the old constraint existed remains useful
context even after it no longer applies.

What's intentionally excluded: anything project-decision-shaped (that
belongs in Project Memory instead), and anything not yet independently
verified — an agent's single, unconfirmed claim should not become a
Knowledge File entry without a human reviewing and confirming it first.

## Indexed References: .memory/reference/

Current state: empty, intentionally. This project is small — a
handful of source files, one real feature area, no large generated API
surface, no sprawling set of similar modules that would benefit from an
index pointing an agent toward the right one.

What would justify populating it: if this project grew to include,
for example, multiple services or components following a similar pattern
(so an agent would benefit from an index pointing to representative
examples rather than needing to read every file), or if a large reference
document existed that shouldn't be loaded into every session by default
(such as a full third-party API specification), an index file here would
list and briefly describe such documents so the agent can look one up
on demand rather than having it loaded automatically into every session's
context.

Who may update it: if populated in the future, a human would curate
the index itself; individual referenced documents could be a mix of
human- and agent-authored content, depending on what they are.

## Distinguishing memory from other kinds of information

Procedures belong in skills, not memory. A repeatable how — such as
"here is exactly how to run the linter in this project" — belongs in a
skill definition, not a memory file. Memory records decisions and
constraints; skills record procedures. This project's lint/type-check
and build-check tasks were implemented as agent tasks with their own
PRDs, not as memory entries, for exactly this reason.

Temporary session details stay in the session. The specific sequence
of commands run during a single debugging session, or a scratch file
created mid-investigation, does not belong in persistent memory. If a
finding from that session is worth keeping, it should be distilled into a
Decision Entry or a Knowledge File, not preserved as a raw transcript.

Information the repository already preserves adequately is not
duplicated in memory. Current file contents, current test results, and
current git history are already available and already authoritative by
inspection. Memory exists specifically to carry forward what the
repository cannot represent on its own: the reasoning behind a choice and
constraints that span multiple files or Dockerfiles.

Secrets and sensitive information are never stored in memory. No API
keys, credentials, tokens, or personal data are permitted in
.memory/ under any circumstance. This project previously experienced a
real, publicly-exposed Google API key incident; the lesson directly
carries over here — memory files are committed to git and are not an
appropriate place for anything that would be damaging if exposed, even
temporarily or by accident. If a credential constraint needs to be
documented (e.g., "the API key must be loaded from environment
configuration, not hardcoded"), the fact of the constraint belongs in a
Knowledge File; the actual secret value never does.

A pre-commit hook blocking common secret patterns is available at .githooks/pre-commit. Run git config core.hooksPath .githooks once per clone to enable it.
