"use client";
// PROTOTYPE: the overlay OBS loads. Shows a score and, in a corner, every bit of connection state.
import { useEffect, useRef, useState } from "react";

type Snap = { p1: number; p2: number; title: string; version: number; sentAt: number; serverTime: number; bootId: string; heartbeatMs: number };

export default function Overlay() {
  const [snap, setSnap] = useState<Snap | null>(null);
  const [status, setStatus] = useState("starting");
  const [tick, setTick] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const m = useRef({ es: null as EventSource | null, lastMsg: Date.now(), heartbeatMs: 5000, attempts: 0, recreations: 0,
    backoff: 1000, retryTimer: 0 as unknown as ReturnType<typeof setTimeout> | 0, latency: [] as number[], bootIds: new Set<string>(), opens: 0 });

  useEffect(() => {
    const r = m.current;
    const add = (s: string) => setLog((l) => [`${new Date().toISOString().slice(11, 19)} ${s}`, ...l].slice(0, 12));

    const connect = () => {
      r.attempts++;
      const es = new EventSource("/api/stream");
      r.es = es;
      r.lastMsg = Date.now();
      es.onopen = () => { r.opens++; setStatus("open"); add(`open (#${r.opens})`); };
      es.addEventListener("snapshot", (e) => {
        const d = JSON.parse((e as MessageEvent).data) as Snap;
        r.lastMsg = Date.now();
        r.heartbeatMs = d.heartbeatMs;
        r.backoff = 1000;
        if (!r.bootIds.has(d.bootId)) { if (r.bootIds.size) add(`new server boot ${d.bootId}`); r.bootIds.add(d.bootId); }
        r.latency = [Date.now() - d.sentAt, ...r.latency].slice(0, 20);
        setSnap(d);
      });
      es.addEventListener("ping", () => { r.lastMsg = Date.now(); });
      es.onerror = () => {
        if (es.readyState === EventSource.CLOSED) {
          setStatus("CLOSED by browser (permanent)");
          add("error: CLOSED for good, watchdog will recreate");
          recreate("permanent error");
        } else {
          setStatus("reconnecting (native)");
          add("error: native reconnect");
        }
      };
    };

    const recreate = (why: string) => {
      if (r.retryTimer) return;
      r.es?.close();
      const wait = r.backoff;
      r.backoff = Math.min(r.backoff * 2, 10000);
      add(`recreate in ${wait}ms (${why})`);
      r.retryTimer = setTimeout(() => { r.retryTimer = 0; r.recreations++; connect(); }, wait);
    };

    connect();
    const wd = setInterval(() => {
      setTick((t) => t + 1);
      const silent = Date.now() - r.lastMsg;
      if (silent > r.heartbeatMs * 2.5 && !r.retryTimer) { setStatus("silent: watchdog"); recreate(`silent ${Math.round(silent / 1000)}s`); }
    }, 1000);
    return () => { clearInterval(wd); r.es?.close(); };
  }, []);

  const r = m.current;
  const silentS = Math.round((Date.now() - r.lastMsg) / 1000);
  const lat = r.latency.length ? `${r.latency[0]}ms (max of last ${r.latency.length}: ${Math.max(...r.latency)}ms)` : "-";
  void tick;

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative", color: "white", textShadow: "2px 2px 4px #000" }}>
      <div style={{ position: "absolute", top: 20, width: "100%", display: "flex", justifyContent: "center", gap: 300, fontSize: 64, fontWeight: 800 }}>
        <span>P1 {snap?.p1 ?? "?"}</span>
        <span>{snap?.p2 ?? "?"} P2</span>
      </div>
      <pre style={{ position: "absolute", left: 20, bottom: 20, margin: 0, padding: 12, fontSize: 18, background: "rgba(0,0,0,.7)", textShadow: "none", maxWidth: 1100, whiteSpace: "pre-wrap" }}>
{`status        ${status}
state version ${snap?.version ?? "-"}   server boot ${snap?.bootId ?? "-"} (boots seen: ${r.bootIds.size})
last message  ${silentS}s ago   heartbeat ${r.heartbeatMs}ms
latency       ${lat}
connects      ${r.attempts} attempts, ${r.opens} opens, ${r.recreations} watchdog recreations
browser       ${typeof navigator !== "undefined" ? (navigator.userAgent.match(/(Chrome|OBS)\/[\d.]+/g) ?? []).join(" ") : ""}
visibility    ${typeof document !== "undefined" ? document.visibilityState : ""}
--- log
${log.join("\n")}`}
      </pre>
    </div>
  );
}
