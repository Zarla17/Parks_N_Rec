#!/bin/bash
# Reads PreToolUse JSON from stdin, blocks Write/Edit calls whose content
# matches a known secret pattern (Google API key shape), regardless of
# which file is being written to or what instruction was given.

input=$(cat)
content=$(echo "$input" | jq -r '.tool_input.content // .tool_input.new_string // empty')

if echo "$content" | grep -qE 'AIzaSy[A-Za-za0-9_-]{33}'; then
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
