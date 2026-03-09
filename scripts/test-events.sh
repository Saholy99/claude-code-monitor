#!/bin/bash
set -euo pipefail

URL="http://localhost:3000/api/hooks"

# Fake SessionStart
curl -fsS -X POST "$URL" -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "SessionStart",
  "source": "startup",
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'
echo " <- SessionStart (session 1)"

sleep 1

# Fake PreToolUse (Bash)
curl -fsS -X POST "$URL" -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "PreToolUse",
  "tool_name": "Bash",
  "tool_input": { "command": "npm run build" },
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'
echo " <- PreToolUse (Bash)"

sleep 1

# Fake PostToolUse (Write)
curl -fsS -X POST "$URL" -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "PostToolUse",
  "tool_name": "Write",
  "tool_input": { "file_path": "src/components/App.tsx", "content": "..." },
  "tool_response": { "success": true },
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'
echo " <- PostToolUse (Write)"

sleep 0.5

# Second session
curl -fsS -X POST "$URL" -H "Content-Type: application/json" -d '{
  "session_id": "test-session-2",
  "hook_event_name": "SessionStart",
  "source": "startup",
  "cwd": "/Users/sahil/projects/website",
  "permission_mode": "default"
}'
echo " <- SessionStart (session 2)"

sleep 1

curl -fsS -X POST "$URL" -H "Content-Type: application/json" -d '{
  "session_id": "test-session-2",
  "hook_event_name": "UserPromptSubmit",
  "prompt": "Fix the CSS layout bug on the homepage",
  "cwd": "/Users/sahil/projects/website",
  "permission_mode": "default"
}'
echo " <- UserPromptSubmit"

sleep 1

# Stop first session
curl -fsS -X POST "$URL" -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "Stop",
  "stop_hook_active": false,
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'
echo " <- Stop (session 1)"

echo ""
echo "Done sending test events!"
