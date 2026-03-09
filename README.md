# Claude Code Monitor

Claude Code Monitor is a single-page dashboard for Claude Code HTTP hooks. It receives hook payloads over HTTP, keeps them in memory, and streams them to the browser with Server-Sent Events so you can watch multiple sessions live from one screen.

## Screenshot

Screenshot placeholder: add a dashboard capture here before recording the demo video.

## What It Does

- Accepts hook payloads at `POST /api/hooks`
- Stores recent events in memory inside the Next.js server process
- Streams updates to the dashboard over `GET /api/events`
- Lets you clear the current in-memory history with `POST /api/clear`
- Shows grouped sessions on the left and a live event feed on the right

## Architecture

```text
Claude Code instances
  -> POST /api/hooks
  -> in-memory store
  -> SSE broadcast to /api/events
  -> dashboard at /
```

Important limitation: this project is intentionally in-memory only. Restarting the Next.js server clears all stored events and connected SSE clients.

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful validation commands:

```bash
npm run test
npm run typecheck
npm run build
```

## Test With Fake Events

With the dev server running in one terminal:

```bash
./scripts/test-events.sh
```

Expected result in the UI:

- Two sessions appear in the sidebar
- The sessions are grouped under the same workspace parent path
- The first session eventually turns inactive after the `Stop` event
- The feed updates in real time without reloading the page

## Connect Claude Code

Add the following to your Claude Code `settings.json`:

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

## Notes

- `POST /api/hooks` returns `200 {}` for valid events and `400 {}` for malformed payloads.
- `GET /api/events` sends an initial snapshot, live events, clear events, and keepalive heartbeats.
- The dashboard keeps newest events at the top and can filter the feed to a single session.
- This project does not include a database, authentication, settings UI, or any ability to send commands back to Claude Code.
