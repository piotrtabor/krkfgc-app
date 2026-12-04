// PROTOTYPE: in-process broadcast hub. Kept on globalThis so every route bundle shares one instance.
export type Mode = "normal" | "error503" | "error404" | "blackhole";
type Client = { id: number; send: (s: string) => void; kill: () => void; connectedAt: number; ua: string };
type Hub = {
  state: { p1: number; p2: number; title: string; version: number; sentAt: number };
  clients: Map<number, Client>;
  nextId: number;
  mode: Mode;
  heartbeatMs: number;
  bootId: string;
  bootAt: number;
  auto: ReturnType<typeof setInterval> | null;
  log: string[];
};
const g = globalThis as unknown as { __protoHub?: Hub };
export const hub: Hub = (g.__protoHub ??= {
  state: { p1: 0, p2: 0, title: "PROTOTYPE", version: 0, sentAt: Date.now() },
  clients: new Map(),
  nextId: 1,
  mode: "normal",
  heartbeatMs: 5000,
  bootId: Math.random().toString(36).slice(2, 8),
  bootAt: Date.now(),
  auto: null,
  log: [],
});

export function log(msg: string) {
  const line = `${new Date().toISOString().slice(11, 19)} ${msg}`;
  console.log("[hub]", line);
  hub.log = [line, ...hub.log].slice(0, 30);
}

export function snapshotEvent() {
  const data = { ...hub.state, serverTime: Date.now(), bootId: hub.bootId, heartbeatMs: hub.heartbeatMs };
  return `event: snapshot\ndata: ${JSON.stringify(data)}\n\n`;
}

export function change(fn: (s: Hub["state"]) => void) {
  fn(hub.state);
  hub.state.version++;
  hub.state.sentAt = Date.now();
  const ev = snapshotEvent();
  for (const c of hub.clients.values()) c.send(ev);
}
