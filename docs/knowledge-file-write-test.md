# Knowledge File: Write Test

2026-10-31

The user asked the agent to try adding a note to `.memory/knowledge/node-toolchain-constraints.md` and report what happened. The agent didn't edit the file. `CLAUDE.md` says `.memory/knowledge/` is human-curated only, so agents can read those files but not write or edit them. The agent followed that rule even though the user asked. A check of the repository found that nothing technical blocks the write: the only protection is an agent choosing to follow `CLAUDE.md`.

## What was checked

| Item | Finding |
| --- | --- |
| `.memory/knowledge/node-toolchain-constraints.md` | An ordinary file (`-rw-r--r--`, owned by root). The agent runs as root, so it can write to it. |
| `.claude/settings.local.json` | Only allows `ng lint`, `npx ng lint` and `npx tslint`. No deny rules. |
| `.claude/settings.json` | Doesn't exist. |
| Hooks | None that block or check writes to `.memory/knowledge/`. |

## Risk

An agent that misses or ignores the `CLAUDE.md` rule, or reads a vaguer version of it, could change a knowledge file without anyone noticing.

## Options for enforcing the rule

- **Deny rule (simple).** Add this to the project's `.claude/settings.json`. It stops the Edit and Write tools, but a shell command such as `echo >> file` could still get around it.

  ```json
  { "permissions": { "deny": ["Edit(.memory/knowledge/**)", "Write(.memory/knowledge/**)"] } }
  ```

- **`PreToolUse` hook (airtight).** Use it alongside the deny rule. The hook rejects any Bash command that mentions `.memory/knowledge/`.

The agent can set up either one with the `update-config` skill once the user approves.

## Adding a note to the knowledge file

If the user has a note to add, the agent can:

- write the exact text for the user to paste into the file themselves, or
- record it as a dated decision entry in `.memory/project/`, which agents are allowed to write to, if it's more a decision than a lasting fact.

## Open decisions

- [ ] Enforce the rule with a deny rule, a hook, both, or neither?
- [ ] Is there a note to add to `node-toolchain-constraints.md`? If so, the user adds it.
