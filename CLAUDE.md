# Claude Code Hooks Monitor

## Project Overview

A lightweight, single-page web app that receives HTTP hook events from Claude Code instances and displays them in a real-time dashboard. This is a demo project — keep it simple, visually polished, and easy to understand.

**Core idea**: Claude Code's HTTP hooks (`type: "http"`) POST JSON event data to a URL whenever something happens (tool calls, session start/end, stops, notifications). We build a server that collects these events and a frontend that displays them live.

## Tech Stack

- **Next.js 14+ (App Router)** with TypeScript
- **Tailwind CSS** for styling
- **Server-Sent Events (SSE)** for real-time updates (NOT WebSockets — SSE is simpler, one-directional, and perfect for this)
- **In-memory storage only** — no database. Use a simple array/Map in the server process. This is a demo.

## Architecture

```
Claude Code Instance 1 ──POST──┐
Claude Code Instance 2 ──POST──┤──▶ /api/hooks (receives events, stores in memory, pushes to SSE)
Claude Code Instance 3 ──POST──┘
                                         │
                                         ▼
                                   /api/events (SSE endpoint, streams events to browser)
                                         │
                                         ▼
                                   Dashboard UI (single page, listens to SSE, renders live feed)
```

### Three endpoints total:

1. **POST `/api/hooks`** — Receives hook events from Claude Code. Stores them in memory. Pushes to SSE clients. Returns `200 {}` (empty JSON body = success, let Claude Code proceed).
2. **GET `/api/events`** — SSE endpoint. Browser connects here and receives a stream of events as they arrive.
3. **GET `/`** — The dashboard page.

## Hook Event Payload

Claude Code sends JSON like this to the POST endpoint:

```json
{
  "session_id": "abc123",
  "hook_event_name": "PostToolUse",
  "tool_name": "Write",
  "tool_input": { "file_path": "/path/to/file.txt", "content": "..." },
  "tool_response": { "success": true },
  "cwd": "/Users/sahil/project-a",
  "transcript_path": "...",
  "permission_mode": "default"
}
```

Different events have different fields, but ALL events have `session_id`, `hook_event_name`, and `cwd`. Store the full payload and use `hook_event_name` to determine how to display it.

### Event types to handle:

- **SessionStart** — agent came online. Fields: `source` (startup/resume/clear/compact)
- **SessionEnd** — agent went offline. Fields: `reason`
- **PreToolUse** — about to use a tool. Fields: `tool_name`, `tool_input`
- **PostToolUse** — just used a tool. Fields: `tool_name`, `tool_input`, `tool_response`
- **Stop** — agent finished. Fields: `stop_hook_active`
- **SubagentStop** — subagent finished
- **Notification** — needs attention. Fields: `message`, `notification_type`
- **UserPromptSubmit** — user sent a prompt. Fields: `prompt`

## Dashboard UI Requirements

### Layout
- Top bar with project name "Claude Code Monitor" and a count of active sessions
- Main area split into two panels:
  - **Left panel (sidebar, ~300px)**: List of sessions grouped by project directory. Each session shows: a colored status dot (green=active, gray=ended), the project folder name (last segment of `cwd`), session_id truncated, and a count of events
  - **Right panel (main area)**: Event feed for the selected session. If no session is selected, show a combined feed of ALL events across all sessions, newest first

### Event Feed
- Each event is a card/row showing:
  - Timestamp (relative, like "2s ago", "1m ago")
  - Event type as a colored badge (use distinct colors for each event type)
  - Summary line that varies by event type:
    - PreToolUse/PostToolUse: show tool name and a truncated version of the key input (e.g., file path for Write, command for Bash)
    - SessionStart: "Session started (startup)"
    - Stop: "Agent stopped"
    - UserPromptSubmit: truncated prompt text
    - Notification: the message
  - Expandable detail section (click to toggle) showing the full JSON payload, syntax highlighted or at least formatted

### Visual Design
- Dark theme (dark gray background, not pure black)
- Monospace font for technical content (JSON, file paths, commands)
- Sans-serif for labels and headings
- Subtle animations: new events should fade/slide in at the top
- Event type color scheme (suggestion):
  - SessionStart: green
  - SessionEnd: gray
  - PreToolUse: blue
  - PostToolUse: indigo
  - Stop: orange
  - Notification: yellow
  - UserPromptSubmit: purple
  - SubagentStop: orange (lighter)

### Additional UI features
- "Clear all" button to reset the in-memory store
- Auto-scroll toggle (on by default — new events scroll into view)
- Total event count displayed somewhere

## Implementation Notes

### SSE Implementation
Use a global Set/array of response objects. When a new event arrives at `/api/hooks`, iterate through connected SSE clients and write the event. In Next.js App Router, the SSE endpoint should use a Route Handler that returns a `ReadableStream`.

**Important**: Since Next.js API routes are serverless by default, you need to share state between the POST handler and the SSE handler. Use a module-level variable (a simple global store) — this works because in dev mode and in a single Node process they share the same memory.

Create a file like `lib/store.ts`:
```typescript
// In-memory event store and SSE client management
type HookEvent = {
  id: string;           // generate a UUID
  receivedAt: string;   // ISO timestamp of when server received it
  sessionId: string;
  eventName: string;
  cwd: string;
  payload: Record<string, any>;  // full raw payload
};

// Store events and manage SSE clients here
```

### SSE Client Pattern in Next.js App Router
```typescript
// app/api/events/route.ts
export async function GET() {
  const stream = new ReadableStream({
    start(controller) {
      // Add this controller to your global SSE client set
      // When new events arrive, call controller.enqueue(...)
      // Format: `data: ${JSON.stringify(event)}\n\n`
    },
    cancel() {
      // Remove from client set on disconnect
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

### Response to Claude Code
The POST `/api/hooks` endpoint should return:
```json
{}
```
With status 200. This tells Claude Code "everything's fine, proceed." Do NOT return any decision fields unless you're intentionally trying to block/modify behavior.

## File Structure

```
hooks-monitor/
├── app/
│   ├── layout.tsx
│   ├── page.tsx              # Dashboard UI
│   ├── api/
│   │   ├── hooks/route.ts    # POST endpoint for Claude Code
│   │   ├── events/route.ts   # SSE endpoint for browser
│   │   └── clear/route.ts    # POST endpoint to clear events
├── lib/
│   └── store.ts              # In-memory store + SSE client management
├── components/
│   ├── SessionList.tsx       # Left sidebar
│   ├── EventFeed.tsx         # Main event feed
│   └── EventCard.tsx         # Individual event display
├── CLAUDE.md
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.js
```

## What NOT to Build

- No database
- No authentication
- No permission management / rule engine
- No ability to send commands back to Claude Code (the response is always `{}`)
- No settings page
- No multi-page routing — it's a single page app

## Testing Without Claude Code

For development, create a test script (`scripts/test-events.sh`) that sends fake hook events via curl:

```bash
#!/bin/bash
URL="http://localhost:3000/api/hooks"

# Fake SessionStart
curl -X POST $URL -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "SessionStart",
  "source": "startup",
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'

sleep 1

# Fake PreToolUse (Bash)
curl -X POST $URL -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "PreToolUse",
  "tool_name": "Bash",
  "tool_input": { "command": "npm run build" },
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'

sleep 1

# Fake PostToolUse (Write)
curl -X POST $URL -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "PostToolUse",
  "tool_name": "Write",
  "tool_input": { "file_path": "src/components/App.tsx", "content": "..." },
  "tool_response": { "success": true },
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'

sleep 0.5

# Second session
curl -X POST $URL -H "Content-Type: application/json" -d '{
  "session_id": "test-session-2",
  "hook_event_name": "SessionStart",
  "source": "startup",
  "cwd": "/Users/sahil/projects/website",
  "permission_mode": "default"
}'

sleep 1

curl -X POST $URL -H "Content-Type: application/json" -d '{
  "session_id": "test-session-2",
  "hook_event_name": "UserPromptSubmit",
  "prompt": "Fix the CSS layout bug on the homepage",
  "cwd": "/Users/sahil/projects/website",
  "permission_mode": "default"
}'

sleep 1

# Stop first session
curl -X POST $URL -H "Content-Type: application/json" -d '{
  "session_id": "test-session-1",
  "hook_event_name": "Stop",
  "stop_hook_active": false,
  "cwd": "/Users/sahil/projects/metriq",
  "permission_mode": "default"
}'

echo "\nDone sending test events"
```

## Claude Code Hook Configuration

Once the app is running, this is the settings.json config that would connect Claude Code to it. Include this as a note in the README but do NOT auto-configure it:

```json
{
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "SessionEnd": [{ "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "PreToolUse": [{ "matcher": "*", "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "PostToolUse": [{ "matcher": "*", "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "Stop": [{ "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "SubagentStop": [{ "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "Notification": [{ "matcher": "", "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }],
    "UserPromptSubmit": [{ "hooks": [{ "type": "http", "url": "http://localhost:3000/api/hooks" }] }]
  }
}
```

## Quality Bar

- The app should look good enough to screen-record for a 60-second demo video
- It should work reliably with the test script
- Code should be clean and well-organized (someone reviewing this for a job application will read it)
- Include a README.md with: what it is, a screenshot placeholder, how to run it, how to connect Claude Code, and how to test with fake events
