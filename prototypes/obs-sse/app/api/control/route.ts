// PROTOTYPE: buttons on /control call this. No auth: it is a prototype.
import { change, hub, log, type Mode } from "@/lib/hub";

export const dynamic = "force-dynamic";

function status() {
  return {
    state: hub.state, mode: hub.mode, bootId: hub.bootId, uptimeS: Math.round((Date.now() - hub.bootAt) / 1000),
    auto: !!hub.auto, heartbeatMs: hub.heartbeatMs, log: hub.log,
    clients: [...hub.clients.values()].map((c) => ({ id: c.id, ageS: Math.round((Date.now() - c.connectedAt) / 1000), ua: c.ua })),
  };
}

export async function GET() { return Response.json(status()); }

export async function POST(req: Request) {
  const { action, value } = (await req.json()) as { action: string; value?: string };
  switch (action) {
    case "p1": change((s) => { s.p1++; }); break;
    case "p2": change((s) => { s.p2++; }); break;
    case "reset": change((s) => { s.p1 = 0; s.p2 = 0; }); break;
    case "auto":
      if (hub.auto) { clearInterval(hub.auto); hub.auto = null; }
      else hub.auto = setInterval(() => change((s) => { s.p1 = (s.p1 + 1) % 100; }), 2000);
      break;
    case "mode":
      hub.mode = value as Mode;
      log(`mode -> ${value}`);
      // Error modes only show on a new request, so cut open connections to make the overlay reconnect into the error.
      if (value === "error503" || value === "error404") for (const c of [...hub.clients.values()]) c.kill();
      break;
    case "drop": log(`dropping ${hub.clients.size} connections`); for (const c of [...hub.clients.values()]) c.kill(); break;
    case "crash": log("crashing the server"); setTimeout(() => process.exit(1), 100); break;
  }
  return Response.json(status());
}
