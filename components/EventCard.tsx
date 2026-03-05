"use client";

import { useState } from "react";
import type { HookEvent } from "@/lib/store";

const EVENT_COLORS: Record<string, string> = {
  SessionStart: "bg-green-500/20 text-green-400 border-green-500/30",
  SessionEnd: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  PreToolUse: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  PostToolUse: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
  Stop: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  SubagentStop: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  Notification: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  UserPromptSubmit: "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

function getRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function getSummary(event: HookEvent): string {
  const p = event.payload;
  switch (event.eventName) {
    case "SessionStart":
      return `Session started (${p.source || "unknown"})`;
    case "SessionEnd":
      return `Session ended (${p.reason || "unknown"})`;
    case "PreToolUse":
    case "PostToolUse": {
      const tool = p.tool_name || "unknown";
      const input = p.tool_input || {};
      let detail = "";
      if (input.file_path) detail = input.file_path;
      else if (input.command) detail = input.command;
      else if (input.pattern) detail = input.pattern;
      if (detail.length > 60) detail = detail.substring(0, 57) + "...";
      return detail ? `${tool}: ${detail}` : tool;
    }
    case "Stop":
      return "Agent stopped";
    case "SubagentStop":
      return "Subagent stopped";
    case "Notification":
      return p.message || "Notification";
    case "UserPromptSubmit": {
      const prompt = p.prompt || "";
      return prompt.length > 80 ? prompt.substring(0, 77) + "..." : prompt;
    }
    default:
      return event.eventName;
  }
}

export default function EventCard({ event }: { event: HookEvent }) {
  const [expanded, setExpanded] = useState(false);
  const colorClasses = EVENT_COLORS[event.eventName] || "bg-gray-500/20 text-gray-400 border-gray-500/30";

  return (
    <div
      className="animate-slide-in border border-gray-700/50 rounded-lg p-3 hover:border-gray-600/50 transition-colors cursor-pointer bg-gray-800/50"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 pt-0.5">
          <span className="text-xs text-gray-500 font-mono whitespace-nowrap">
            {getRelativeTime(event.receivedAt)}
          </span>
        </div>
        <div className="flex-shrink-0">
          <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded border ${colorClasses}`}>
            {event.eventName}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-300 font-mono truncate">
            {getSummary(event)}
          </p>
        </div>
        <div className="flex-shrink-0 text-gray-600 text-xs">
          {expanded ? "▲" : "▼"}
        </div>
      </div>
      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-700/50">
          <pre className="text-xs text-gray-400 font-mono overflow-x-auto whitespace-pre-wrap break-all bg-gray-900/50 rounded p-3">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
