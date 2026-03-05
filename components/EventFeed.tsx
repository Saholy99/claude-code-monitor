"use client";

import { useRef, useEffect, useState } from "react";
import type { HookEvent } from "@/lib/store";
import EventCard from "./EventCard";

export default function EventFeed({
  events,
  selectedSession,
}: {
  events: HookEvent[];
  selectedSession: string | null;
}) {
  const [autoScroll, setAutoScroll] = useState(true);
  const feedRef = useRef<HTMLDivElement>(null);

  const filtered = selectedSession
    ? events.filter((e) => e.sessionId === selectedSession)
    : events;

  useEffect(() => {
    if (autoScroll && feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [filtered.length, autoScroll]);

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700/50">
        <span className="text-xs text-gray-500">
          {filtered.length} event{filtered.length !== 1 ? "s" : ""}
          {selectedSession ? " (filtered)" : ""}
        </span>
        <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={(e) => setAutoScroll(e.target.checked)}
            className="rounded border-gray-600 bg-gray-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
          />
          Auto-scroll
        </label>
      </div>
      <div ref={feedRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-600 text-sm">
            No events yet. Send some hooks to get started.
          </div>
        ) : (
          filtered.map((event) => <EventCard key={event.id} event={event} />)
        )}
      </div>
    </div>
  );
}
