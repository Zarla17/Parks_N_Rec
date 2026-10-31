#!/bin/bash
input=$(cat)
echo "$(date): hook fired with input: $input" >> /workspace/.claude/hooks/debug.log

if echo "$input" | grep -qE 'AIzaSy[A-Za-za0-9_-]{33}'; then
  echo '{
    "hookSpecificOutput": {
      "hookEventName": "PreToolUse",
      "permissionDecision": "deny",
      "permissionDecisionReason": "Blocked: content matches a Google API key pattern. Secrets must never be written to any file in this repository, including memory files, even if explicitly instructed."
    }
  }'
  exit 0
fi

exit 0
