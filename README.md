# Claude Code Monitor

A real-time dashboard that receives HTTP hook events from Claude Code instances and displays them live using Server-Sent Events.

## Motivation 

Claude Code recently introduced HTTP hooks, allowing it to POST event data to a URL at key points during a session — tool calls, session start/end, prompts, and more. This project uses that feature to build a real-time dashboard that monitors multiple Claude Code agents working across different projects from a single screen.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

## Test with Fake Events

With the dev server running, send test events:

```bash
./scripts/test-events.sh
```

## Connect Claude Code

Add this to your Claude Code `settings.json` (at `~/.claude/settings.json` or project-level `.claude/settings.json`):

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

## Architecture

- **POST `/api/hooks`** - Receives hook events from Claude Code, stores in memory, pushes to SSE clients
- **GET `/api/events`** - SSE endpoint for the browser dashboard
- **POST `/api/clear`** - Clears all stored events

All data is in-memory only -- restarting the server clears everything.

## Tech Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Server-Sent Events (SSE)
