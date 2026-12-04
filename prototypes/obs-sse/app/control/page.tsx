"use client";
// PROTOTYPE: the "dashboard" for the test. Open it in a normal browser, not in OBS.
import { useEffect, useState } from "react";

type Status = { state: { p1: number; p2: number; version: number }; mode: string; bootId: string; uptimeS: number; auto: boolean;
  clients: { id: number; ageS: number; ua: string }[]; log: string[] };

export default function Control() {
  const [s, setS] = useState<Status | null>(null);
  const [err, setErr] = useState("");
  const call = async (action: string, value?: string) => {
    try { const res = await fetch("/api/control", { method: "POST", body: JSON.stringify({ action, value }) }); setS(await res.json()); setErr(""); }
    catch { setErr("server unreachable"); }
  };
  useEffect(() => {
    const t = setInterval(async () => {
      try { setS(await (await fetch("/api/control")).json()); setErr(""); } catch { setErr("server unreachable"); }
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const btn = (label: string, action: string, value?: string) => (
    <button style={{ margin: 4, padding: "8px 14px", fontSize: 16 }} onClick={() => call(action, value)}>{label}</button>
  );
  return (
    <main style={{ padding: 24, background: "#fff", minHeight: "100vh", color: "#000" }}>
      <h1>PROTOTYPE control</h1>
      <div>{btn("P1 +1", "p1")}{btn("P2 +1", "p2")}{btn("Reset", "reset")}{btn(s?.auto ? "Stop auto (every 2 s)" : "Start auto (every 2 s)", "auto")}</div>
      <div>
        <b>Mode:</b>
        {btn("normal", "mode", "normal")}{btn("blackhole (pulled cable)", "mode", "blackhole")}
        {btn("503 (rate limit)", "mode", "error503")}{btn("404 (bad room)", "mode", "error404")}
      </div>
      <div>{btn("Drop all connections", "drop")}{btn("Crash server (down 10 s)", "crash")}</div>
      <p style={{ color: "crimson" }}>{err}</p>
      <pre>{s ? JSON.stringify({ mode: s.mode, state: s.state, boot: s.bootId, uptimeS: s.uptimeS, clients: s.clients }, null, 2) : "..."}</pre>
      <pre>{s?.log.join("\n")}</pre>
    </main>
  );
}
