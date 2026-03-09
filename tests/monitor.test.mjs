import test from "node:test";
import assert from "node:assert/strict";

import {
  deriveSessions,
  encodeSSEMessage,
  formatRelativeTime,
  getEventSummary,
  groupSessions,
  isValidHookPayload,
} from "../lib/monitor.ts";

test("validates required hook payload fields", () => {
  assert.equal(
    isValidHookPayload({
      session_id: "session-1",
      hook_event_name: "SessionStart",
      cwd: "/Users/sahil/projects/monitor",
    }),
    true
  );

  assert.equal(
    isValidHookPayload({
      session_id: "",
      hook_event_name: "SessionStart",
      cwd: "/Users/sahil/projects/monitor",
    }),
    false
  );

  assert.equal(
    isValidHookPayload({
      session_id: "session-2",
      cwd: "/Users/sahil/projects/monitor",
    }),
    false
  );
});

test("derives active and inactive sessions from the latest event per session", () => {
  const events = [
    {
      id: "evt-3",
      receivedAt: "2026-03-09T10:05:00.000Z",
      sessionId: "session-2",
      eventName: "PreToolUse",
      cwd: "/Users/sahil/projects/site",
      payload: { hook_event_name: "PreToolUse" },
    },
    {
      id: "evt-2",
      receivedAt: "2026-03-09T10:04:00.000Z",
      sessionId: "session-1",
      eventName: "Stop",
      cwd: "/Users/sahil/projects/monitor",
      payload: { hook_event_name: "Stop" },
    },
    {
      id: "evt-1",
      receivedAt: "2026-03-09T10:00:00.000Z",
      sessionId: "session-1",
      eventName: "SessionStart",
      cwd: "/Users/sahil/projects/monitor",
      payload: { hook_event_name: "SessionStart" },
    },
  ];

  const sessions = deriveSessions(events);

  assert.equal(sessions.length, 2);
  assert.equal(sessions[0].sessionId, "session-2");
  assert.equal(sessions[0].isActive, true);
  assert.equal(sessions[1].sessionId, "session-1");
  assert.equal(sessions[1].isActive, false);
  assert.equal(sessions[1].eventCount, 2);
});

test("groups sessions by workspace directory", () => {
  const sessions = deriveSessions([
    {
      id: "evt-2",
      receivedAt: "2026-03-09T10:02:00.000Z",
      sessionId: "session-2",
      eventName: "SessionStart",
      cwd: "/Users/sahil/projects/site",
      payload: { hook_event_name: "SessionStart" },
    },
    {
      id: "evt-1",
      receivedAt: "2026-03-09T10:01:00.000Z",
      sessionId: "session-1",
      eventName: "SessionStart",
      cwd: "/Users/sahil/projects/monitor",
      payload: { hook_event_name: "SessionStart" },
    },
  ]);

  const groups = groupSessions(sessions);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].groupLabel, "/Users/sahil/projects");
  assert.equal(groups[0].sessionCount, 2);
});

test("builds concise summaries for tool events", () => {
  const summary = getEventSummary({
    id: "evt-1",
    receivedAt: "2026-03-09T10:01:00.000Z",
    sessionId: "session-1",
    eventName: "PostToolUse",
    cwd: "/Users/sahil/projects/monitor",
    payload: {
      tool_name: "Bash",
      tool_input: { command: "npm run build" },
    },
  });

  assert.equal(summary, "Bash: npm run build");
});

test("formats relative time and SSE payloads", () => {
  assert.equal(
    formatRelativeTime("2026-03-09T10:00:00.000Z", Date.parse("2026-03-09T10:01:00.000Z")),
    "1m ago"
  );

  const chunk = encodeSSEMessage(
    {
      type: "heartbeat",
      timestamp: "2026-03-09T10:00:00.000Z",
    },
    { retryMs: 3000 }
  );

  assert.equal(
    new TextDecoder().decode(chunk),
    'retry: 3000\ndata: {"type":"heartbeat","timestamp":"2026-03-09T10:00:00.000Z"}\n\n'
  );
});
