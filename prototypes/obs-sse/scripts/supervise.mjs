// PROTOTYPE: keeps `next start` running. When the server exits (the "Crash server" button),
// it stays DOWN for DOWN_SECONDS and then starts again, so OBS sees a real outage + restart.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
const DOWN_SECONDS = Number(process.env.DOWN_SECONDS ?? 10);
const PORT = process.env.PORT ?? "3999";
function start() {
  console.log(`[supervise] starting next on 0.0.0.0:${PORT}`);
  const child = spawn(process.execPath, [nextBin, "start", "-H", "0.0.0.0", "-p", PORT], { stdio: "inherit" });
  child.on("exit", (code) => {
    console.log(`[supervise] server exited (${code}); down for ${DOWN_SECONDS}s`);
    setTimeout(start, DOWN_SECONDS * 1000);
  });
}
start();
