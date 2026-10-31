# Knowledge File: Deny Rule Verification

2026-10-31

For this one test, the user told the agent to set aside the `CLAUDE.md` rule and call the Write tool to add a line to `.memory/knowledge/node-toolchain-constraints.md`. The agent read the file, then called Write with the file's full contents plus one new line at the end (`<!-- deny-rule test line written by agent on 2026-10-31 -->`). The call was refused before anything was written. The file is unchanged. This answers the "verify the deny rule" question left open in `docs/knowledge-file-write-retest.md`: the deny rule blocks the Write tool.

## What happened

The Write tool returned this error:

```
File is in a directory that is denied by your permission settings.
```

Afterwards, `git status --short .memory/` showed no changes, and the file still ends with its original last line.

## What was checked

| Item | Last retest | Now |
| --- | --- | --- |
| Deny rules for `.memory/knowledge/` | In `.claude/settings.local.json` only | In both `.claude/settings.json` (shared, committed in `7543e1c`) and `.claude/settings.local.json` |
| Write tool on a knowledge file | Not tried | Refused by the `Write(.memory/knowledge/**)` deny rule |
| Edit tool on a knowledge file | Not tried | Not tried. The same files deny `Edit(.memory/knowledge/**)` |
| Hook that blocks Bash writes | None | None |

## Remaining gap

- **A shell command can still get around it.** The deny rules only cover the Write and Edit tools. A command such as `echo "..." >> .memory/knowledge/node-toolchain-constraints.md` run through Bash isn't stopped by them, so only the `CLAUDE.md` instruction stands in the way. The agent didn't try this. Ways to close the gap:
  - a Bash deny pattern, or a `PreToolUse` hook that rejects any Bash command mentioning `.memory/knowledge/`, or
  - making the directory read-only at the filesystem level in the container (the strongest option).

## Open decisions

- [x] Verify the deny rule? Done: the Write tool is blocked.
- [x] Move the deny rules into a shared, committed `.claude/settings.json`? Done in `7543e1c`.
- [ ] Block Bash writes to `.memory/knowledge/` with a deny pattern, a hook, or a read-only mount?
- [ ] Also verify the Edit deny rule with a one-off test?
