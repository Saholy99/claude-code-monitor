"use client";

import { useState } from "react";
import {
  formatRelativeTime,
  getEventSummary,
  type HookEvent,
} from "@/lib/monitor";

const EVENT_COLORS: Record<string, string> = {
  SessionStart: "border-emerald-400/25 bg-emerald-500/10 text-emerald-200",
  SessionEnd: "border-slate-400/25 bg-slate-500/10 text-slate-300",
  PreToolUse: "border-sky-400/25 bg-sky-500/10 text-sky-200",
  PostToolUse: "border-indigo-400/25 bg-indigo-500/10 text-indigo-200",
  Stop: "border-orange-400/25 bg-orange-500/10 text-orange-200",
  SubagentStop: "border-amber-400/25 bg-amber-500/10 text-amber-200",
  Notification: "border-yellow-400/25 bg-yellow-500/10 text-yellow-100",
  UserPromptSubmit: "border-fuchsia-400/25 bg-fuchsia-500/10 text-fuchsia-200",
};

export default function EventCard({
  event,
  now,
  isNew,
}: {
  event: HookEvent;
  now: number;
  isNew: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const colorClasses =
    EVENT_COLORS[event.eventName] ||
    "border-slate-400/20 bg-slate-500/10 text-slate-300";

  return (
    <article
      className={`overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-950/55 shadow-[0_12px_40px_rgba(15,23,42,0.24)] ${
        isNew ? "animate-slide-in" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        className="w-full px-4 py-4 text-left transition hover:bg-slate-900/60"
      >
        <div className="flex items-start gap-3">
          <span className="w-16 flex-shrink-0 pt-0.5 font-mono text-xs text-slate-500">
            {formatRelativeTime(event.receivedAt, now)}
          </span>

          <span
            className={`flex-shrink-0 rounded-full border px-2 py-1 text-[11px] font-medium ${colorClasses}`}
          >
            {event.eventName}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-sm text-slate-200">
              {getEventSummary(event)}
            </p>
            <p className="mt-1 truncate font-mono text-xs text-slate-500">
              {event.cwd}
            </p>
          </div>

          <span className="flex-shrink-0 text-xs text-slate-500">
            {expanded ? "Hide" : "Show"}
          </span>
        </div>
      </button>

      {expanded ? (
        <div className="border-t border-slate-800/80 px-4 py-4">
          <div className="mb-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
            <span className="rounded-full bg-slate-900 px-2 py-1 font-mono">
              {event.sessionId}
            </span>
            <span className="rounded-full bg-slate-900 px-2 py-1 font-mono">
              {new Date(event.receivedAt).toLocaleString()}
            </span>
          </div>

          <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950 p-4 text-xs text-slate-300">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>
      ) : null}
    </article>
  );
}
