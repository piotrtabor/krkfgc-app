# Database calls time out instead of waiting forever

Decided while reviewing issue 01 (2026-12-10).

node-postgres has no timeouts by default. If Postgres stalls, or the network connection to it dies without closing, a query waits forever. A stuck snapshot read would then hold its room's broadcast queue, and every later save on that room would hang with it.

So the Payload database pool sets three limits (`src/payload.config.ts`):

- `connectionTimeoutMillis: 5000`: waiting for a free connection from the pool.
- `statement_timeout: 10000`: Postgres cancels a statement that runs longer.
- `query_timeout: 15000`: the client gives up even when Postgres never answers, such as on a dead network. It is longer than the statement timeout, so a slow statement normally gets Postgres's own clear error first.

A stuck query now fails. The broadcast queue moves on to its next task, and the member sees a normal save error. Our queries take milliseconds, so the limits only ever stop something that is truly stuck. A future long job, such as a data migration, sets its own longer limit.

## Considered Options

- **A timeout per task in the broadcast queue.** Rejected: the query keeps running after the timeout, and its late result would be sent after newer ones, bringing back stale snapshots. It would also protect only broadcasts, not every other database call.
- **No timeouts.** Rejected: one stuck connection could freeze a room's overlay and saves until a restart.
