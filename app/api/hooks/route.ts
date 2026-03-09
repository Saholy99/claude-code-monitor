import { NextRequest, NextResponse } from "next/server";
import { type HookEvent, isValidHookPayload } from "@/lib/monitor";
import { addEvent } from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!isValidHookPayload(body)) {
      return NextResponse.json({}, { status: 400 });
    }

    const event: HookEvent = {
      id: crypto.randomUUID(),
      receivedAt: new Date().toISOString(),
      sessionId: body.session_id,
      eventName: body.hook_event_name,
      cwd: body.cwd,
      payload: body,
    };

    addEvent(event);

    return NextResponse.json({});
  } catch {
    return NextResponse.json({}, { status: 400 });
  }
}
