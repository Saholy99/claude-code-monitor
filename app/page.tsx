"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  deriveSessions,
  groupSessions,
  isHookEvent,
  type HookEvent,
} from "@/lib/monitor";
import SessionList from "@/components/SessionList";
import EventFeed from "@/components/EventFeed";

type ConnectionState = "connecting" | "connected" | "reconnecting" | "disconnected";

const CONNECTION_STYLES: Record<ConnectionState, string> = {
  connecting: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  connected: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  reconnecting: "bg-amber-500/15 text-amber-200 border-amber-400/30",
  disconnected: "bg-slate-500/15 text-slate-300 border-slate-400/30",
};

export default function Dashboard() {
  const [events, setEvents] = useState<HookEvent[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const [newEventIds, setNewEventIds] = useState<Set<string>>(() => new Set());
  const timeoutIdsRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const eventSource = new EventSource("/api/events");
    let didUnmount = false;

    const clearAnimatedEvents = () => {
      timeoutIdsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
      timeoutIdsRef.current.clear();
      setNewEventIds(new Set());
    };

    eventSource.onopen = () => {
      if (!didUnmount) {
        setConnectionState("connected");
      }
    };

    eventSource.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data) as Record<string, unknown>;

        if (data.type === "init" && Array.isArray(data.events)) {
          const nextEvents = data.events.filter(isHookEvent);
          setEvents(nextEvents);
          setSelectedSession((current) =>
            current && nextEvents.some((event) => event.sessionId === current) ? current : null
          );
          clearAnimatedEvents();
          return;
        }

        if (data.type === "clear") {
          setEvents([]);
          setSelectedSession(null);
          clearAnimatedEvents();
          return;
        }

        if (data.type === "heartbeat") {
          return;
        }

        const nextEvent = data.type === "event" ? data.event : data;
        if (!isHookEvent(nextEvent)) {
          return;
        }

        setEvents((current) => [nextEvent, ...current]);
        setNewEventIds((current) => {
          const next = new Set(current);
          next.add(nextEvent.id);
          return next;
        });

        const existingTimeout = timeoutIdsRef.current.get(nextEvent.id);
        if (existingTimeout) {
          window.clearTimeout(existingTimeout);
        }

        const timeoutId = window.setTimeout(() => {
          setNewEventIds((current) => {
            const next = new Set(current);
            next.delete(nextEvent.id);
            return next;
          });
          timeoutIdsRef.current.delete(nextEvent.id);
        }, 450);

        timeoutIdsRef.current.set(nextEvent.id, timeoutId);
      } catch {
        // Ignore malformed SSE payloads and keep the stream alive.
      }
    };

    eventSource.onerror = () => {
      if (!didUnmount) {
        setConnectionState("reconnecting");
      }
    };

    return () => {
      didUnmount = true;
      setConnectionState("disconnected");
      eventSource.close();
      clearAnimatedEvents();
    };
  }, []);

  const sessions = useMemo(() => deriveSessions(events), [events]);
  const sessionGroups = useMemo(() => groupSessions(sessions), [sessions]);
  const selectedSessionSummary = sessions.find(
    (session) => session.sessionId === selectedSession
  );
  const activeSessions = sessions.filter((session) => session.isActive).length;

  const handleClear = async () => {
    setSelectedSession(null);
    await fetch("/api/clear", { method: "POST" });
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="border-b border-slate-800/80 bg-slate-950/80 px-5 py-4 backdrop-blur">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="text-lg font-semibold text-slate-50">Claude Code Monitor</h1>
              <p className="text-xs text-slate-500">
                Live hook events across active sessions and workspaces
              </p>
            </div>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200">
              {activeSessions} active
            </span>
            <span
              className={`rounded-full border px-2.5 py-1 text-xs ${CONNECTION_STYLES[connectionState]}`}
            >
              {connectionState}
            </span>
            <span className="text-xs text-slate-500">{events.length} total events</span>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            Clear all
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <SessionList
          sessionGroups={sessionGroups}
          selectedSession={selectedSession}
          onSelectSession={setSelectedSession}
        />
        <EventFeed
          events={events}
          selectedSession={selectedSession}
          selectedSessionName={selectedSessionSummary?.projectName ?? null}
          newEventIds={newEventIds}
        />
      </div>
    </div>
  );
}
