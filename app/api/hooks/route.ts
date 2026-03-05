import { NextRequest, NextResponse } from "next/server";
import { addEvent, generateId, type HookEvent } from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const event: HookEvent = {
      id: generateId(),
      receivedAt: new Date().toISOString(),
      sessionId: body.session_id || "unknown",
      eventName: body.hook_event_name || "Unknown",
      cwd: body.cwd || "",
      payload: body,
    };

    addEvent(event);

    return NextResponse.json({});
  } catch {
    return NextResponse.json({}, { status: 400 });
  }
}
