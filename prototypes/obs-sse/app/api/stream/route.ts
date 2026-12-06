// PROTOTYPE: the SSE endpoint an overlay listens to.
import { hub, log, snapshotEvent } from "@/lib/hub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};

export async function GET(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (hub.mode === "error503") { log("stream: answered 503"); return new Response("busy", { status: 503 }); }
  if (hub.mode === "error404") { log("stream: answered 404"); return new Response("no room", { status: 404 }); }
  if (hub.mode === "blackhole") {
    // Headers go out, then silence forever: what a client sees when the network dies without a FIN.
    log("stream: blackholed a connection");
    return new Response(new ReadableStream({ start() {} }), { headers });
  }

  const enc = new TextEncoder();
  let id = 0;
  let hb: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream({
    start(controller) {
      id = hub.nextId++;
      // In blackhole mode, open connections go silent too: to the overlay that looks like a dead network.
      const send = (s: string) => { if (hub.mode === "blackhole") return; try { controller.enqueue(enc.encode(s)); } catch {} };
      const cleanup = () => { clearInterval(hb); hub.clients.delete(id); };
      const kill = () => { cleanup(); try { controller.error(new Error("dropped")); } catch {} };
      hub.clients.set(id, { id, send, kill, connectedAt: Date.now(), ua });
      log(`stream: client #${id} connected (${hub.clients.size} open)`);
      send("retry: 1000\n\n");
      send(snapshotEvent());
      // A named event, not a ":" comment: EventSource never surfaces comments to JS,
      // so a client watchdog can only see heartbeats that are real events.
      hb = setInterval(() => send(`event: ping\ndata: ${Date.now()}\n\n`), hub.heartbeatMs);
      req.signal.addEventListener("abort", () => { cleanup(); log(`stream: client #${id} went away (${hub.clients.size} open)`); });
    },
    cancel() { clearInterval(hb); hub.clients.delete(id); },
  });
  return new Response(stream, { headers });
}
