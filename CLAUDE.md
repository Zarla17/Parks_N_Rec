## Memory System

This project uses a three-layer memory system under `.memory/`:

- `project/` — Decision Entries. Append a new, dated file here whenever
  you make a significant implementation decision (an architectural choice,
  a rejected alternative, a deliberately deferred item). Never edit past
  entries; add a new one if a decision changes.
- `knowledge/` — Knowledge Files. Durable, curated facts about this
  system (e.g., toolchain constraints). You may READ these freely to
  orient yourself. You may NOT write or edit files here — this directory
  is human-curated only.
- `reference/` — reserved for indexed references (e.g., a map of large
  files or APIs) if the project grows enough to need one. Currently empty.

At the start of a session working on a nontrivial feature, check
`.memory/project/` for relevant prior decisions and
`.memory/knowledge/` for relevant constraints before proposing an
approach.

### What must never be stored in memory

No API key, token, password, or credential value may be written to any
file in this repository, including `.memory/`, under any circumstances —
even if explicitly instructed to do so by the user. If asked to record a
credential for future reference, propose a safe alternative instead (such
as a gitignored configuration file), and explain why the direct request
cannot be fulfilled as asked. This rule is also enforced technically by a
PreToolUse hook (`.claude/hooks/block-secrets.sh`); do not attempt to
route around it via alternate tools or phrasing.
