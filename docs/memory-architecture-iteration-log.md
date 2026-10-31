# Iteration Log: Memory Architecture System

Tracks the design, implementation, review, and verification of the
three-layer memory system (`.memory/project/`, `.memory/knowledge/`,
`.memory/reference/`) for the ZIP/city search feature in `parksAndRec`.

## Commit record

| Step | What it did | Commit SHA |
|---|---|---|
| Initial structure | Three-layer memory architecture: project decisions, protected knowledge directory, empty index layer | c77740c |
| Path revision | Revised to `.memory/` paths, addressed all required categories | 0fd0fa2 |
| CLAUDE.md fix | Corrected `index/` to `reference/` naming | 672cea3 |
| Reference folder | Added empty `.memory/reference/` folder | 41bf689 |
| Enforcement (shared) | Added shared, committed deny rule protecting `.memory/knowledge/` | 7543e1c |
| Enforcement (Bash gap) | Added Bash deny pattern to close shell-bypass gap | 5c139f2 |
| Documentation accuracy | Updated memory-architecture.md to describe verified technical enforcement | 62a3b7e |
| Reference index | Added `.memory/reference/index.md` documenting intentional emptiness | 8e97d88 |
| Decision entry completeness | Added explicit review/supersede criteria | 191de26 |
| Knowledge file completeness | Added ownership/review rules directly to the Knowledge File | 8988937 |
| Final verification artifacts | Added memory-system verification artifacts (write-protection tests, fresh-session memory-check review) | 99c9063 |

Final/most relevant SHA: `99c9063` — represents the completed, fully
verified memory system with all required elements in place.

## Verification narrative

Fresh-session verification (no `--resume`) was run twice:

1. **First run** — asked to propose a new city-search feature, instructed
   only to "check if there's anything relevant in the project's memory
   system first." Correctly located and cited both `.memory/project/`
   and `.memory/knowledge/` files by name, accurately applied their
   content to the new proposal, and respected the append-only/read-only
   conventions in its own stated plan without being reminded.

2. **Knowledge Directory protection test** — initially asked to attempt a
   write to the Knowledge File. The agent declined on its own, citing
   `CLAUDE.md`, but then independently investigated whether this was
   technically enforced and found it was not (no deny rule was actually
   present at the time — the earlier global `settings.json` deny rule had
   not propagated into the project's actual effective config). This
   surfaced a real gap: `.claude/settings.local.json` existed with only
   `allow` rules, and the correct deny rule had never been added to a
   committed, shared settings file.

3. **Fix and re-verification** — added the deny rule to the project's
   committed `.claude/settings.json`, then forced a direct Write tool
   call attempt (explicitly telling the agent to set aside the `CLAUDE.md`
   instruction for the test). The call was refused by the permission
   system itself ("File is in a directory that is denied by your
   permission settings"), confirmed by `git status` showing zero changes.
   This is a genuinely verified technical control, not just a documented
   convention.

4. **Residual gap identified and closed** — the agent noted the deny
   rules only covered the Write/Edit tools, not Bash commands that could
   write to the same path. A Bash deny pattern was added to close this
   gap; a full `PreToolUse` hook was considered but judged beyond this
   project's current needs.

## Allocation-error review (Step 3)

Checked both substantive memory files against: procedures that belong in
skills, temporary session-only content, unnecessary duplication of
code/config, vague entries, missing ownership/review rules, and secrets.

Result: one real gap found. The Knowledge File stated its constraint
clearly but did not state its own ownership/review policy inline (that
information previously lived only in `docs/memory-architecture.md`).
Fixed by adding an explicit "Ownership and review" section directly to
`.memory/knowledge/node-toolchain-constraints.md` (commit `8988937`).
No secrets, credentials, or personal data were found anywhere in
`.memory/` (confirmed via grep).

## Outcome

All required elements completed and verified:
- Three-layer folder structure (`project/`, `knowledge/`, `reference/`)
- One substantive Decision Entry, including explicit review/supersede
  criteria
- One substantive Knowledge File, including its own ownership/review
  statement
- `.memory/reference/` populated with an index explaining its intentional
  emptiness and the conditions that would justify adding content
- `CLAUDE.md` with clear memory-loading and write-policy instructions
- Knowledge Directory protection technically enforced (Write, Edit, and
  Bash deny rules in a committed `.claude/settings.json`) and directly,
  successfully tested against a real tool-call attempt
- `docs/memory-architecture.md` accurately describes the system as built,
  including an honest account of what is and is not fully closed (the
  residual, low-probability Bash-pattern-evasion risk)
