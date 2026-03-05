"use client";

import { useState, useEffect, useRef } from "react";
import type { HookEvent } from "@/lib/store";
import SessionList from "@/components/SessionList";
import EventFeed from "@/components/EventFeed";

export default function Dashboard() {
  const [events, setEvents] = useState<HookEvent[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/events");
    eventSourceRef.current = es;

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);

        if (data.type === "init") {
          setEvents(data.events || []);
        } else if (data.type === "clear") {
          setEvents([]);
        } else {
          setEvents((prev) => [data, ...prev]);
        }
      } catch {
        // ignore parse errors
      }
    };

    es.onerror = () => {
      // EventSource auto-reconnects
    };

    return () => {
      es.close();
    };
  }, []);

  const handleClear = async () => {
    await fetch("/api/clear", { method: "POST" });
  };

  const activeSessions = new Set(
    events
      .filter(
        (e) =>
          e.eventName === "SessionStart" &&
          !events.some(
            (e2) =>
              e2.sessionId === e.sessionId &&
              (e2.eventName === "SessionEnd" || e2.eventName === "Stop")
          )
      )
      .map((e) => e.sessionId)
  ).size;

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-700/50 bg-gray-800/50">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-white">
            Claude Code Monitor
          </h1>
          <span className="text-xs bg-gray-700/50 text-gray-400 px-2 py-0.5 rounded">
            {activeSessions} active
          </span>
          <span className="text-xs text-gray-600">
            {events.length} total events
          </span>
        </div>
        <button
          onClick={handleClear}
          className="text-xs px-3 py-1.5 rounded bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
        >
          Clear All
        </button>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        <SessionList
          events={events}
          selectedSession={selectedSession}
          onSelectSession={setSelectedSession}
        />
        <EventFeed events={events} selectedSession={selectedSession} />
      </div>
    </div>
  );
}
