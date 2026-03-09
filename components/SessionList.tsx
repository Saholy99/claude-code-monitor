"use client";

import type { SessionGroup } from "@/lib/monitor";

export default function SessionList({
  sessionGroups,
  selectedSession,
  onSelectSession,
}: {
  sessionGroups: SessionGroup[];
  selectedSession: string | null;
  onSelectSession: (sessionId: string | null) => void;
}) {
  const totalSessions = sessionGroups.reduce(
    (count, group) => count + group.sessionCount,
    0
  );
  const activeSessions = sessionGroups.reduce(
    (count, group) => count + group.activeCount,
    0
  );

  return (
    <aside className="flex h-full w-80 flex-col border-r border-slate-800/80 bg-slate-950/70">
      <div className="border-b border-slate-800/80 px-4 py-4">
        <h2 className="text-sm font-semibold text-slate-200">Sessions</h2>
        <p className="mt-1 text-xs text-slate-500">
          {activeSessions} active / {totalSessions} total
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <button
          type="button"
          onClick={() => onSelectSession(null)}
          className={`flex w-full items-center justify-between border-b border-slate-800/70 px-4 py-3 text-left transition ${
            selectedSession === null
              ? "bg-slate-900 text-slate-50"
              : "text-slate-400 hover:bg-slate-900/70 hover:text-slate-200"
          }`}
        >
          <span className="text-sm font-medium">All Sessions</span>
          <span className="text-xs text-slate-500">{totalSessions}</span>
        </button>

        {sessionGroups.length === 0 ? (
          <div className="px-4 py-6 text-sm text-slate-500">
            No sessions yet. Send a few hooks to populate the dashboard.
          </div>
        ) : (
          sessionGroups.map((group) => (
            <section key={group.groupKey} className="border-b border-slate-900/80">
              <div className="border-b border-slate-900/80 bg-slate-950/90 px-4 py-2">
                <p className="truncate text-[11px] uppercase tracking-[0.18em] text-slate-500">
                  Workspace
                </p>
                <p className="mt-1 truncate font-mono text-xs text-slate-400">
                  {group.groupLabel}
                </p>
              </div>

              {group.sessions.map((session) => (
                <button
                  key={session.sessionId}
                  type="button"
                  onClick={() => onSelectSession(session.sessionId)}
                  className={`w-full border-b border-slate-900/70 px-4 py-3 text-left transition last:border-b-0 ${
                    selectedSession === session.sessionId
                      ? "bg-slate-900/90 text-slate-50"
                      : "text-slate-400 hover:bg-slate-900/60 hover:text-slate-200"
                  }`}
                  title={session.cwd}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        session.isActive ? "bg-emerald-400" : "bg-slate-600"
                      }`}
                    />
                    <span className="truncate text-sm font-medium">
                      {session.projectName}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 pl-4">
                    <span className="truncate font-mono text-xs text-slate-500">
                      {session.sessionId.slice(0, 12)}...
                    </span>
                    <span className="text-xs text-slate-500">
                      {session.eventCount} events
                    </span>
                  </div>
                </button>
              ))}
            </section>
          ))
        )}
      </div>
    </aside>
  );
}
