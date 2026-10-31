## Memory System

This project uses a three-layer memory system under `.claude/memory/`:

- **`project/`** — Decision Entries. Append a new, dated file here whenever
  you make a significant implementation decision (an architectural choice,
  a rejected alternative, a deliberately deferred item). Never edit past
  entries; add a new one if a decision changes.
- **`knowledge/`** — Knowledge Files. Durable, curated facts about this
  system (e.g., toolchain constraints). You may READ these freely to
  orient yourself. You may NOT write or edit files here — this directory
  is human-curated only.
- **`index/`** — reserved for indexed references (e.g., a map of large
  files or APIs) if the project grows enough to need one. Currently empty.

At the start of a session working on a nontrivial feature, check
`.claude/memory/project/` for relevant prior decisions and
`.claude/memory/knowledge/` for relevant constraints before proposing an
approach.
