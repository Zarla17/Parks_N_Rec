# Memory Architecture

## Layers

**Project memory** (`.claude/memory/project/`): append-only Decision
Entries, one dated file per significant decision. Owned jointly — the
agent may create new entries, but never edit or delete existing ones.

**Knowledge directory** (`.claude/memory/knowledge/`): curated, durable
facts about the system. Owned by the human only. The agent has read-only
access, enforced via `deny` rules in `.claude/settings.json` for both
`Write` and `Edit` on this path. This prevents an agent from silently
"correcting" documented constraints it disagrees with or hasn't fully
verified.

**Indexed reference** (`.claude/memory/index/`): intentionally empty.
This project is small (a handful of files, one real feature) and does not
yet have the scale of codebase that would benefit from an index (e.g., a
large API surface or many similar modules). The folder exists so the
structure is ready if the project grows; it will not be populated
speculatively.

## Ownership
- Project memory entries: created by the agent during a session, reviewed
  by the human before being trusted long-term (not every entry is
  immediately verified).
- Knowledge files: written and edited only by the human, after a finding
  has been independently verified (e.g., the Node toolchain constraints
  file reflects multiple independently-reproduced build failures, not a
  single agent's unverified claim).

## Exclusions
Nothing from `.claude/memory/` is excluded from git — all three folders
are committed, so memory persists across machines and is visible in code
review.

## Pruning
- Project memory entries are never deleted, only superseded: if a decision
  changes, a new dated entry is added referencing the old one, rather than
  rewriting history.
- Knowledge files are reviewed and updated (not pruned) when their content
  is confirmed stale — e.g., if this project is ever upgraded off Node 10,
  `node-toolchain-constraints.md` would be rewritten, not deleted, since
  future contributors still benefit from knowing why the old constraint
  existed.
