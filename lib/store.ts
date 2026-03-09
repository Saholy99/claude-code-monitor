import { encodeSSEMessage, type HookEvent, type MonitorStreamMessage } from "@/lib/monitor";

type SSEClient = {
  id: string;
  controller: ReadableStreamDefaultController<Uint8Array>;
};

type Store = {
  events: HookEvent[];
  sseClients: SSEClient[];
  clientIdCounter: number;
};

// Use globalThis to survive Next.js dev mode HMR
const globalStore = globalThis as unknown as { __hooksMonitorStore?: Store };
if (!globalStore.__hooksMonitorStore) {
  globalStore.__hooksMonitorStore = {
    events: [],
    sseClients: [],
    clientIdCounter: 0,
  };
}
const store = globalStore.__hooksMonitorStore;

export function getEvents(): HookEvent[] {
  return store.events;
}

export function addEvent(event: HookEvent): void {
  store.events.unshift(event); // newest first
  if (store.events.length > 1000) {
    store.events = store.events.slice(0, 1000);
  }
  broadcast({ type: "event", event });
}

export function clearEvents(): void {
  store.events = [];
  broadcast({ type: "clear" });
}

export function addSSEClient(controller: ReadableStreamDefaultController<Uint8Array>): string {
  const id = String(++store.clientIdCounter);
  store.sseClients.push({ id, controller });
  return id;
}

export function removeSSEClient(id: string): void {
  store.sseClients = store.sseClients.filter((c) => c.id !== id);
}

export function createSSEChunk(
  message: MonitorStreamMessage,
  options: { retryMs?: number } = {}
): Uint8Array {
  return encodeSSEMessage(message, options);
}

function broadcast(message: MonitorStreamMessage): void {
  const encoded = createSSEChunk(message);
  store.sseClients = store.sseClients.filter((client) => {
    try {
      client.controller.enqueue(encoded);
      return true;
    } catch {
      return false;
    }
  });
}
