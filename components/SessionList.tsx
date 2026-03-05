"use client";

import type { HookEvent } from "@/lib/store";

type Session = {
  sessionId: string;
  cwd: string;
  projectName: string;
  eventCount: number;
  isActive: boolean;
};

function buildSessions(events: HookEvent[]): Session[] {
  const map = new Map<string, Session>();

  for (const event of events) {
    let session = map.get(event.sessionId);
    if (!session) {
      const parts = event.cwd.split("/");
      session = {
        sessionId: event.sessionId,
        cwd: event.cwd,
        projectName: parts[parts.length - 1] || event.cwd,
        eventCount: 0,
        isActive: true,
      };
      map.set(event.sessionId, session);
    }
    session.eventCount++;
    if (event.eventName === "SessionEnd" || event.eventName === "Stop") {
      session.isActive = false;
    }
  }

  return Array.from(map.values());
}

export default function SessionList({
  events,
  selectedSession,
  onSelectSession,
}: {
  events: HookEvent[];
  selectedSession: string | null;
  onSelectSession: (sessionId: string | null) => void;
}) {
  const sessions = buildSessions(events);
  const activeSessions = sessions.filter((s) => s.isActive).length;

  return (
    <div className="w-72 border-r border-gray-700/50 flex flex-col h-full bg-gray-850">
      <div className="p-3 border-b border-gray-700/50">
        <h2 className="text-sm font-semibold text-gray-300">Sessions</h2>
        <p className="text-xs text-gray-500 mt-1">
          {activeSessions} active / {sessions.length} total
        </p>
      </div>
      <div className="flex-1 overflow-y-auto">
        <button
          onClick={() => onSelectSession(null)}
          className={`w-full text-left px-3 py-2.5 text-sm border-b border-gray-700/30 transition-colors ${
            selectedSession === null
              ? "bg-gray-700/50 text-white"
              : "text-gray-400 hover:bg-gray-800/50"
          }`}
        >
          All Sessions
        </button>
        {sessions.map((session) => (
          <button
            key={session.sessionId}
            onClick={() => onSelectSession(session.sessionId)}
            className={`w-full text-left px-3 py-2.5 border-b border-gray-700/30 transition-colors ${
              selectedSession === session.sessionId
                ? "bg-gray-700/50 text-white"
                : "text-gray-400 hover:bg-gray-800/50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                  session.isActive ? "bg-green-400" : "bg-gray-600"
                }`}
              />
              <span className="text-sm font-medium truncate">
                {session.projectName}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1 ml-4">
              <span className="text-xs font-mono text-gray-600 truncate">
                {session.sessionId.substring(0, 12)}...
              </span>
              <span className="text-xs text-gray-600">
                {session.eventCount} events
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
