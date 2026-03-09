export type HookPayload = Record<string, unknown>;

export type HookEvent = {
  id: string;
  receivedAt: string;
  sessionId: string;
  eventName: string;
  cwd: string;
  payload: HookPayload;
};

export type MonitorStreamMessage =
  | { type: "init"; events: HookEvent[] }
  | { type: "event"; event: HookEvent }
  | { type: "clear" }
  | { type: "heartbeat"; timestamp: string };

export type SessionSummary = {
  sessionId: string;
  cwd: string;
  projectName: string;
  groupKey: string;
  groupLabel: string;
  eventCount: number;
  isActive: boolean;
  lastEventAt: string;
  lastEventName: string;
};

export type SessionGroup = {
  groupKey: string;
  groupLabel: string;
  sessionCount: number;
  activeCount: number;
  lastEventAt: string;
  sessions: SessionSummary[];
};

const TERMINAL_EVENT_NAMES = new Set(["SessionEnd", "Stop"]);
const SUMMARY_INPUT_KEYS = [
  "file_path",
  "command",
  "pattern",
  "url",
  "query",
  "path",
  "prompt",
] as const;
const encoder = new TextEncoder();

export function encodeSSEMessage(
  message: MonitorStreamMessage,
  options: { retryMs?: number } = {}
): Uint8Array {
  const retry = typeof options.retryMs === "number" ? `retry: ${options.retryMs}\n` : "";
  return encoder.encode(`${retry}data: ${JSON.stringify(message)}\n\n`);
}

export function isRecord(value: unknown): value is HookPayload {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isHookEvent(value: unknown): value is HookEvent {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.receivedAt) &&
    isNonEmptyString(value.sessionId) &&
    isNonEmptyString(value.eventName) &&
    typeof value.cwd === "string" &&
    isRecord(value.payload)
  );
}

export function isValidHookPayload(
  value: unknown
): value is HookPayload & {
  session_id: string;
  hook_event_name: string;
  cwd: string;
} {
  return (
    isRecord(value) &&
    isNonEmptyString(value.session_id) &&
    isNonEmptyString(value.hook_event_name) &&
    isNonEmptyString(value.cwd)
  );
}

export function deriveSessions(events: HookEvent[]): SessionSummary[] {
  const sessions = new Map<string, SessionSummary>();

  for (const event of events) {
    const existing = sessions.get(event.sessionId);
    if (existing) {
      existing.eventCount += 1;
      continue;
    }

    sessions.set(event.sessionId, {
      sessionId: event.sessionId,
      cwd: event.cwd,
      projectName: getProjectName(event.cwd),
      groupKey: getProjectGroupLabel(event.cwd),
      groupLabel: getProjectGroupLabel(event.cwd),
      eventCount: 1,
      isActive: !TERMINAL_EVENT_NAMES.has(event.eventName),
      lastEventAt: event.receivedAt,
      lastEventName: event.eventName,
    });
  }

  return Array.from(sessions.values()).sort(compareSessions);
}

export function groupSessions(sessions: SessionSummary[]): SessionGroup[] {
  const groups = new Map<string, SessionGroup>();

  for (const session of sessions) {
    const existing = groups.get(session.groupKey);
    if (existing) {
      existing.sessions.push(session);
      existing.sessionCount += 1;
      existing.activeCount += session.isActive ? 1 : 0;
      if (toTimestamp(session.lastEventAt) > toTimestamp(existing.lastEventAt)) {
        existing.lastEventAt = session.lastEventAt;
      }
      continue;
    }

    groups.set(session.groupKey, {
      groupKey: session.groupKey,
      groupLabel: session.groupLabel,
      sessionCount: 1,
      activeCount: session.isActive ? 1 : 0,
      lastEventAt: session.lastEventAt,
      sessions: [session],
    });
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      sessions: [...group.sessions].sort(compareSessions),
    }))
    .sort((left, right) => {
      if ((left.activeCount > 0) !== (right.activeCount > 0)) {
        return left.activeCount > 0 ? -1 : 1;
      }

      const timeDiff = toTimestamp(right.lastEventAt) - toTimestamp(left.lastEventAt);
      if (timeDiff !== 0) {
        return timeDiff;
      }

      return left.groupLabel.localeCompare(right.groupLabel);
    });
}

export function getProjectName(cwd: string): string {
  const normalized = normalizePath(cwd);
  if (!normalized) {
    return "Unknown Project";
  }

  const parts = normalized.split("/").filter(Boolean);
  return parts[parts.length - 1] || normalized;
}

export function getProjectGroupLabel(cwd: string): string {
  const normalized = normalizePath(cwd);
  if (!normalized) {
    return "Unknown Directory";
  }

  const parts = normalized.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return normalized.startsWith("/") ? "/" : normalized;
  }

  return `${normalized.startsWith("/") ? "/" : ""}${parts.slice(0, -1).join("/")}`;
}

export function getEventSummary(event: HookEvent): string {
  const payload = event.payload;

  switch (event.eventName) {
    case "SessionStart":
      return `Session started (${stringValue(payload.source) || "unknown"})`;
    case "SessionEnd":
      return `Session ended (${stringValue(payload.reason) || "unknown"})`;
    case "PreToolUse":
    case "PostToolUse": {
      const toolName = stringValue(payload.tool_name) || "unknown";
      const toolInput = isRecord(payload.tool_input) ? payload.tool_input : {};
      const detail = getToolDetail(toolInput);
      return detail ? `${toolName}: ${detail}` : toolName;
    }
    case "Stop":
      return "Agent stopped";
    case "SubagentStop":
      return "Subagent stopped";
    case "Notification":
      return stringValue(payload.message) || stringValue(payload.notification_type) || "Notification";
    case "UserPromptSubmit":
      return truncate(stringValue(payload.prompt) || "User prompt", 100);
    default:
      return event.eventName;
  }
}

export function formatRelativeTime(
  isoString: string,
  now: number = Date.now()
): string {
  const diff = Math.max(0, now - toTimestamp(isoString));
  const seconds = Math.floor(diff / 1000);

  if (seconds < 5) {
    return "just now";
  }

  if (seconds < 60) {
    return `${seconds}s ago`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function compareSessions(left: SessionSummary, right: SessionSummary): number {
  if (left.isActive !== right.isActive) {
    return left.isActive ? -1 : 1;
  }

  const timeDiff = toTimestamp(right.lastEventAt) - toTimestamp(left.lastEventAt);
  if (timeDiff !== 0) {
    return timeDiff;
  }

  return left.projectName.localeCompare(right.projectName);
}

function getToolDetail(toolInput: HookPayload): string {
  for (const key of SUMMARY_INPUT_KEYS) {
    const preview = previewValue(toolInput[key]);
    if (preview) {
      return preview;
    }
  }

  for (const value of Object.values(toolInput)) {
    const preview = previewValue(value);
    if (preview) {
      return preview;
    }
  }

  return "";
}

function previewValue(value: unknown): string {
  if (typeof value === "string") {
    return truncate(value, 80);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return "";
}

function normalizePath(value: string): string {
  return value.replace(/\\/g, "/").replace(/\/+$/, "");
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value;
}

function toTimestamp(value: string): number {
  return new Date(value).getTime();
}
