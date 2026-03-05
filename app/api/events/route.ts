import { addSSEClient, removeSSEClient, getEvents } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  let clientId: string;

  const stream = new ReadableStream({
    start(controller) {
      clientId = addSSEClient(controller);

      // Send all existing events as initial payload
      const encoder = new TextEncoder();
      const existing = getEvents();
      const initData = `data: ${JSON.stringify({ type: "init", events: existing })}\n\n`;
      controller.enqueue(encoder.encode(initData));
    },
    cancel() {
      if (clientId) {
        removeSSEClient(clientId);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
