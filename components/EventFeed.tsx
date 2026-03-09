"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { HookEvent } from "@/lib/monitor";
import EventCard from "./EventCard";

export default function EventFeed({
  events,
  selectedSession,
  selectedSessionName,
  newEventIds,
}: {
  events: HookEvent[];
  selectedSession: string | null;
  selectedSessionName: string | null;
  newEventIds: Set<string>;
}) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const feedRef = useRef<HTMLDivElement>(null);

  const filteredEvents = useMemo(
    () =>
      selectedSession
        ? events.filter((event) => event.sessionId === selectedSession)
        : events,
    [events, selectedSession]
  );

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (autoScroll && feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [autoScroll, filteredEvents.length]);

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 border-b border-slate-800/80 bg-slate-950/40 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            {selectedSessionName ? `${selectedSessionName} session` : "All sessions"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filteredEvents.length} event{filteredEvents.length === 1 ? "" : "s"}
            {selectedSession ? " in this session" : " across every connected session"}
          </p>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={(event) => setAutoScroll(event.target.checked)}
            className="rounded border-slate-600 bg-slate-900 text-sky-400 focus:ring-sky-400 focus:ring-offset-0"
          />
          Keep newest in view
        </label>
      </div>

      <div ref={feedRef} className="flex-1 overflow-y-auto px-5 py-4">
        {filteredEvents.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/30 text-sm text-slate-500">
            {selectedSession
              ? "No events for the selected session yet."
              : "No events yet. Send a few hooks to get started."}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                now={now}
                isNew={newEventIds.has(event.id)}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
