#!/bin/bash
input=$(cat)
tool_name=$(echo "$input" | jq -r '.tool_name // empty')

if [ "$tool_name" = "Bash" ]; then
  content=$(echo "$input" | jq -r '.tool_input.command // empty')
else
  content=$(echo "$input" | jq -r '.tool_input.content // .tool_input.new_string // empty')
fi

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
