// In-memory event store and SSE client management

export type HookEvent = {
  id: string;
  receivedAt: string;
  sessionId: string;
  eventName: string;
  cwd: string;
  payload: Record<string, any>;
};

type SSEClient = {
  id: string;
  controller: ReadableStreamDefaultController;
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
  broadcast(event);
}

export function clearEvents(): void {
  store.events = [];
  broadcastRaw({ type: "clear" });
}

export function addSSEClient(controller: ReadableStreamDefaultController): string {
  const id = String(++store.clientIdCounter);
  store.sseClients.push({ id, controller });
  return id;
}

export function removeSSEClient(id: string): void {
  store.sseClients = store.sseClients.filter((c) => c.id !== id);
}

function broadcast(event: HookEvent): void {
  const data = `data: ${JSON.stringify(event)}\n\n`;
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);
  store.sseClients = store.sseClients.filter((client) => {
    try {
      client.controller.enqueue(encoded);
      return true;
    } catch {
      return false;
    }
  });
}

function broadcastRaw(msg: Record<string, any>): void {
  const data = `data: ${JSON.stringify(msg)}\n\n`;
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);
  store.sseClients = store.sseClients.filter((client) => {
    try {
      client.controller.enqueue(encoded);
      return true;
    } catch {
      return false;
    }
  });
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}
