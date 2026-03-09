import { createSSEChunk, addSSEClient, removeSSEClient, getEvents } from "@/lib/store";

export const dynamic = "force-dynamic";

const HEARTBEAT_INTERVAL_MS = 20000;
const RETRY_MS = 3000;

export async function GET(request: Request) {
  let clientId = "";
  let heartbeatId: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const close = () => {
    if (closed) {
      return;
    }

    closed = true;
    if (heartbeatId) {
      clearInterval(heartbeatId);
      heartbeatId = null;
    }

    if (clientId) {
      removeSSEClient(clientId);
    }
  };

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      clientId = addSSEClient(controller);
      request.signal.addEventListener("abort", close, { once: true });

      try {
        controller.enqueue(
          createSSEChunk({ type: "init", events: getEvents() }, { retryMs: RETRY_MS })
        );
      } catch {
        close();
        return;
      }

      heartbeatId = setInterval(() => {
        try {
          controller.enqueue(
            createSSEChunk({
              type: "heartbeat",
              timestamp: new Date().toISOString(),
            })
          );
        } catch {
          close();
        }
      }, HEARTBEAT_INTERVAL_MS);
    },
    cancel() {
      close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
