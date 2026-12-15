# Realtime updates for OBS overlays: SSE, proxies, Postgres, alternatives

Researched 2026-12-04 from primary sources. Every claim cites its source URL inline. Anything I could not confirm from a primary source is marked **UNVERIFIED**. Code-level findings link to the GitHub file they came from (on the default branch as of today).

## Answers

1. **OBS browser source**
   - a. OBS Studio 33.0.3 (22 Nov 2026) is the current release. The 33.0 line ships CEF 150/7871, which is Chromium 150 (`150.0.7871.290`).
   - b. Yes, it supports both EventSource and WebSocket. Both are Baseline web APIs, and Chromium 150 supports them.
   - c. "Shutdown source when not visible" destroys the page when the source is hidden or off-scene, and reloads it when it becomes visible again. "Refresh browser when scene becomes active" calls `ReloadIgnoreCache()` every time the source goes live on program output.
   - d. Probably yes. Hidden sources get `WasHidden(true)`, which in Chromium means 1 s timer throttling and, after 5 minutes, intensive throttling (UNVERIFIED for CEF off-screen rendering specifically). The network connection itself stays open.
   - e. Yes. Custom CSS is a setting, and the default CSS already makes the background transparent.
   - f. I found no primary-source bug about EventSource or WebSocket dropping. The overlay should reconnect on its own and resync from a snapshot.
2. **EventSource (WHATWG)**
   - a. The browser reconnects automatically. `retry:` sets the reconnect delay, and `Last-Event-ID` is sent on reconnect.
   - b. A non-200 status (including 204) or a wrong Content-Type fails the connection permanently. A plain network error or a cleanly ended body triggers a reconnect.
   - c. Send a `:` comment line about every 15 s as a heartbeat.
   - d. Browsers allow about 6 connections per browser+host over HTTP/1.1, and about 100 streams over HTTP/2.
3. **Next.js route handlers**
   - a. Returning `new Response(readableStream)` is the documented way to stream.
   - b. Use `dynamic='force-dynamic'`, unless Cache Components is enabled, where that export is removed. GET handlers are already dynamic by default.
   - c. `request.signal` aborts when the client socket closes.
   - d. Next flushes gzip after every chunk. The self-hosting docs explicitly recommend `X-Accel-Buffering: no` behind nginx.
4. **Reverse proxy**
   - a. Caddy flushes `text/event-stream` immediately, without needing `flush_interval`, and handles HTTPS automatically.
   - b. nginx needs `proxy_buffering off` or `X-Accel-Buffering: no`. Its `proxy_read_timeout` defaults to 60 s, so heartbeats or a longer timeout are needed.
   - c. nginx has `limit_conn` and `limit_req` built in. Caddy needs the third-party `mholt/caddy-ratelimit` plugin, built with xcaddy.
5. **Postgres LISTEN/NOTIFY**
   - a. The payload limit is under 8000 bytes by default.
   - b. Notifications go only to sessions currently listening, and are delivered on commit.
   - c. node-postgres needs a dedicated `pg.Client`. pg-listen reconnects and re-runs LISTEN.
   - d. With a single Node process it is not needed. An in-process emitter is enough.
6. **Alternatives**
   - a. Hosted PartyKit shut down on 23 Oct 2026. PartyServer is Cloudflare Durable Objects only, with no Node adapter, so it cannot be self-hosted off Cloudflare. Auth goes in `onBeforeConnect`.
   - b. Next.js has no WebSocket upgrade in route handlers yet (only a draft RFC), so WebSockets need a custom server, which can't be used with standalone output.
   - c. Socket.IO works through a custom `server.js`.
   - d. Pusher Sandbox allows 100 connections and 200k messages/day. Ably Free allows 6M messages/month, 500 connections and 500 MAU. Both authorize private channels with a server-signed token.

---

## 1. OBS Studio browser source

### 1a. CEF/Chromium version

- The latest GitHub release is **OBS Studio 33.0.3**, dated 22 Nov. 33.0.0 was released 23 Oct 2026 ([releases](https://github.com/obsproject/obs-studio/releases), [latest](https://github.com/obsproject/obs-studio/releases/latest)).
- The 33.0 release notes say: "Updated CEF from 127/6533 to 150/7871". They also call it "a massive update to the underlying framework used for browser sources and docks" ([releases](https://github.com/obsproject/obs-studio/releases)).
- CEF branch 7871 is Chromium milestone 150. CEF's `CHROMIUM_BUILD_COMPATIBILITY.txt` on branch 7871 pins `refs/tags/150.0.7871.290` ([CEF 7871](https://raw.githubusercontent.com/chromiumembedded/cef/7871/CHROMIUM_BUILD_COMPATIBILITY.txt)). Chromium Dash maps milestone 150 to branch 7871 ([chromiumdash milestones API](https://chromiumdash.appspot.com/fetch_milestones?only_branched=true)).
- Browser-source fixes since 33.0:
  - 33.0 RC1 fixed "local network requests failing in browser sources" ([releases](https://github.com/obsproject/obs-studio/releases)).
  - 33.0.2 enabled WebGPU on Windows and fixed several browser-source crashes ([releases](https://github.com/obsproject/obs-studio/releases)).
- The OBS KB page gives no version number. It only says the source "is based on Chrome Embedded Framework" ([KB](https://obsproject.com/kb/browser-source)).
- The exact Chromium patch level inside the shipped OBS binary is **UNVERIFIED**. The branch/milestone (150/7871) is confirmed.

### 1b. EventSource and WebSocket

- MDN lists EventSource as Baseline "Widely available… since January 2020" ([MDN EventSource](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)). It lists WebSocket as Baseline since July 2015 ([MDN WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)). Chromium 150 is far newer than both dates.
- obs-browser disables some Chromium features: `LocalNetworkAccessChecksWebSockets`, `MediaRouter`, `WebBluetooth` and others ([browser-app.cpp](https://github.com/obsproject/obs-browser/blob/master/browser-app.cpp)). None of these affect EventSource or WebSocket to a public HTTPS origin. Disabling Local Network Access checks for WebSockets actually relaxes restrictions for LAN servers.
- No OBS document says "EventSource is supported" in so many words. This conclusion is inferred from the Chromium version (**UNVERIFIED** as an explicit OBS statement).

### 1c. "Shutdown source when not visible" and "Refresh browser when scene becomes active"

- **KB wording:**
  - Shutdown: "Unloads the page when the source is no longer visible (by clicking the eye icon to hide, or not in the active scene)." Default Off ([KB](https://obsproject.com/kb/browser-source)).
  - Refresh: "Refresh the page when it becomes active (scene is switched to)." Default Off ([KB](https://obsproject.com/kb/browser-source)).
- **Code: shutdown.** `BrowserSource::SetShowing()` has two branches ([obs-browser-source.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-source.cpp)):
  - With `shutdown_on_invisible` on, it calls `DestroyBrowser()` when hidden and `Update()` (recreate) when shown. The page is fully torn down, so any SSE or WebSocket connection closes.
  - Otherwise it keeps the page alive. It calls `WasHidden(true)` on the CEF host and dispatches the JS event `obsSourceVisibleChanged`.
- **Code: refresh.** The `activate` callback calls `bs->Refresh()` when `restart` is set. `Refresh()` runs `cefBrowser->ReloadIgnoreCache()` ([obs-browser-plugin.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-plugin.cpp), [obs-browser-source.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-source.cpp)). It then fires the JS event `obsSourceActiveChanged`.
- **"Visible" vs "active" in OBS terms** ([reference-sources.rst](https://github.com/obsproject/obs-studio/blob/master/docs/sphinx/reference-sources.rst)):
  - `show`/`hide`: the source "is visible on any display and/or on the main view". This includes preview and projectors.
  - `activate`/`deactivate`: the source is "activated in the main view (visible on stream/recording)".
- **Design implication.** Either setting forces a full page load, so the overlay must render correctly from a fresh snapshot on load. Don't rely only on deltas received since the page opened.
- **JS events.** The page can listen for `obsSourceVisibleChanged` and `obsSourceActiveChanged` via `window.addEventListener`. The old `obsstudio.onVisibilityChange`/`onActiveChange` callbacks are legacy ([obs-browser README](https://github.com/obsproject/obs-browser)).

### 1d. Timer throttling for hidden/inactive sources

- When a source is hidden and shutdown is off, obs-browser calls `browser->GetHost()->WasHidden(true)` ([obs-browser-source.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-source.cpp), `SendBrowserVisibility`). That is the CEF signal that the page is hidden.
- In Chromium, hidden pages get **basic throttling**: timers are checked "once per second". After the page "has been hidden for more than 5 minutes", has a timer chain count of 5 or more, and has been silent for 30 s, it gets **intensive throttling**: timers are checked once per minute ([Chrome timer throttling](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)). Pages that made sound in the last 30 s get only minimal throttling.
- **UNVERIFIED:** whether `WasHidden(true)` in CEF off-screen rendering produces exactly these Chromium throttling tiers. It is the standard hidden-page path, but I found no OBS or CEF document that states it.
- _Active_ state (program vs. preview) does **not** call `WasHidden`. `SetActive` only dispatches a JS event ([obs-browser-source.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-source.cpp)). A source that is visible in preview but not live is therefore not "hidden".
- **Implications:**
  - An open EventSource socket keeps receiving data while hidden, because network events are not timers.
  - The browser's internal reconnect delay may be stretched. Any JS watchdog based on `setTimeout`/`setInterval`, such as "no heartbeat for 30 s → reconnect", may fire late, by up to about 1 minute after 5 minutes hidden.
  - Because the page re-syncs when it becomes visible, that delay is acceptable.

### 1e. Custom CSS and transparent background

- Custom CSS is a source property (`css`, multiline text) ([obs-browser-plugin.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-plugin.cpp)).
- The default CSS is `body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }` ([obs-browser-plugin.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-plugin.cpp)).
- The KB says the default CSS "sets the background to be transparent, removes margins on the body, and hides the scroll bar" ([KB](https://obsproject.com/kb/browser-source)).
- The overlay page should therefore leave `html`/`body` without a background.

### 1f. Known issues with long-lived connections and reconnects

- I found **no** obs-browser or obs-studio GitHub issue, and no KB article, documenting EventSource or WebSocket connections that fail to recover after a network drop.
- OBS forum threads describe browser-source sockets dying and overlays "stopping updating after a while" until refreshed. These are user reports, not primary sources, so they are **UNVERIFIED** (e.g. https://obsproject.com/forum/threads/browser-source-stops-updating-after-a-while.180554/).
- The 33.0 beta had a regression where local network requests failed in browser sources, fixed in RC1 ([releases](https://github.com/obsproject/obs-studio/releases)).
- **Design takeaways:**
  - Rely on EventSource's built-in reconnect.
  - Add an app-level heartbeat watchdog that closes and recreates the EventSource if no message or heartbeat arrives within N seconds.
  - Always send a full state snapshot on (re)connect.
- **Shared connection pool.** All browser sources are created with `CreateBrowserSync(..., nullptr)`, i.e. the global request context ([obs-browser-source.cpp](https://github.com/obsproject/obs-browser/blob/master/obs-browser-source.cpp)). They likely share one connection pool, so several overlays from the same host count toward one per-host limit (see 2d). This is **UNVERIFIED** beyond the code reading. Serving over HTTPS with HTTP/2, which Caddy does by default, avoids the 6-connection limit.

## 2. EventSource semantics (WHATWG HTML)

All quotes are from https://html.spec.whatwg.org/multipage/server-sent-events.html.

### 2a. Reconnection, `retry:` and `Last-Event-ID`

- "Clients will reconnect if the connection is closed."
- The reconnection time "must initially be an implementation-defined value, probably in the region of a few seconds."
- `retry:` sets the reconnection time when its value is all ASCII digits; otherwise it is ignored.
- **Reestablish steps:**
  - Set `readyState` to CONNECTING and fire `error`.
  - Wait the reconnection time.
  - "Optionally, wait some more". User agents "might introduce an exponential backoff delay" and may wait for network connectivity to return.
- **`Last-Event-ID`:** if the last event ID string is non-empty, the reconnect request sets the `Last-Event-ID` header.
  - The `id:` field sets the last event ID buffer unless it contains U+0000 NULL.
  - Servers can use this to replay missed events. For a scoreboard, sending a full snapshot is simpler.
- The stream must be UTF-8 with MIME type `text/event-stream`. `withCredentials: true` sends cookies cross-origin (CORS credentials mode "include").

### 2b. Responses that stop reconnection permanently

- "if res's status is not 200, or if res's Content-Type is not `text/event-stream`, then **fail the connection**."
- An aborted network error also fails the connection.
- "Once the user agent has failed the connection, it does **not** attempt to reconnect." `readyState` becomes CLOSED and `error` fires.
- A (non-aborted) network error leads to "reestablish the connection, unless the user agent knows that to be futile". A response body that ends cleanly also leads to reestablishing.
- The introduction notes a client "can be told to stop reconnecting using the HTTP 204 No Content response code". In the normative algorithm this is simply a non-200 status.
- **Server design consequences:**
  - Any 4xx/5xx from the SSE endpoint permanently kills the EventSource. This includes nginx `limit_conn`/`limit_req` 503s, 502/504 from the proxy while Next restarts, and 401 auth failures.
  - The client page must handle `error` events where `readyState === EventSource.CLOSED` by recreating the EventSource itself after a backoff.
  - To shed load _without_ killing clients, return 200 `text/event-stream` with a `retry:` value and then end the body. Use 204 or 4xx only when you really want the client to stop, such as an invalid overlay token.

### 2c. Heartbeats and comments

- Lines beginning with `:` are comments and are ignored.
- The spec recommends: "authors can include a comment line (one starting with a ':' character) every 15 seconds or so", because "Legacy proxy servers are known to, in certain cases, drop HTTP connections after a short timeout."
- The spec also warns that "HTTP chunking can have unexpected negative effects on the reliability of this protocol" when another layer is unaware of timing needs.

### 2d. Per-domain connection limits

- The spec notes only that "Clients that support HTTP's per-server connection limitation might run into trouble", and suggests sharing one EventSource via a shared worker.
- MDN gives the numbers. "When **not used over HTTP/2**, SSE suffers from a limitation to the maximum number of open connections… (6)… per browser + domain." Chrome and Firefox marked this "Won't fix". "When using HTTP/2, the maximum number of simultaneous HTTP streams is negotiated between the server and the client (defaults to 100)" ([MDN EventSource](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)).

## 3. SSE in Next.js App Router route handlers (self-hosted)

Current versions on the npm registry: `next` 16.5.0 (2026-12-02) and `payload` 3.94.2 (2026-11-24) ([registry.npmjs.org/next](https://registry.npmjs.org/next), [registry.npmjs.org/payload](https://registry.npmjs.org/payload)).

### 3a. Streaming a `ReadableStream`

- The route.js reference says: "You can also stream responses directly using the Web Streams API. Pass a `ReadableStream` to the `Response` constructor". The example is `return new Response(stream)` ([route.js docs](https://nextjs.org/docs/app/api-reference/file-conventions/route)).
- For SSE, set `Content-Type: text/event-stream` and `Cache-Control: no-cache`, and enqueue encoded `data: …\n\n` frames.
- The same page warns: "A streamed response ends when the request reaches its `maxDuration` … and a client that disconnects loses the rest of the response" ([route.js docs](https://nextjs.org/docs/app/api-reference/file-conventions/route)).
- `maxDuration` is something "Deployment platforms can use" ([maxDuration](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/maxDuration)). That it is not enforced on plain `next start` is **UNVERIFIED**; the page doesn't say.

### 3b. `export const dynamic = 'force-dynamic'`

- Without Cache Components, `'force-dynamic'` will "Force dynamic rendering, which will result in routes being rendered for each user at request time" ([Caching (Previous Model)](https://nextjs.org/docs/app/guides/caching-without-cache-components)).
- Since v15, "The default caching for `GET` handlers was changed from static to dynamic" ([route.js version history](https://nextjs.org/docs/app/api-reference/file-conventions/route)). The export is therefore belt-and-braces.
- In v16, "`dynamic`, `dynamicParams`, `revalidate`, and `fetchCache` [are] removed when Cache Components is enabled" ([route segment config](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config)). Don't add it if the project enables `cacheComponents`.

### 3c. Detecting client disconnect

- The handler receives a `NextRequest`, which extends Web `Request` ([route.js docs](https://nextjs.org/docs/app/api-reference/file-conventions/route)). The docs don't describe `request.signal`, but the source code shows how it works.
- `signalFromNodeResponse()`/`createAbortController()` create an AbortController that aborts with `ResponseAborted` "If the `close` event is fired before the `finish` event" on the Node response. That signal is passed into the `NextRequest` ([next-request.ts adapter](https://github.com/vercel/next.js/blob/canary/packages/next/src/server/web/spec-extension/adapters/next-request.ts)).
- `pipeToNodeResponse` also pipes the body with `readable.pipeTo(writer, { signal })`, which cancels the ReadableStream on client disconnect ([pipe-readable.ts](https://github.com/vercel/next.js/blob/canary/packages/next/src/server/pipe-readable.ts)).
- **Cleanup pattern:** use `request.signal.addEventListener('abort', cleanup)` and/or the ReadableStream `cancel()` callback to unsubscribe and clear the heartbeat interval. Doing both is safest.

### 3d. Gotchas: compression, proxies, X-Accel-Buffering

- **Compression.** "By default, Next.js uses `gzip` to compress rendered content and static files when using `next start` or a custom server", and it can be disabled with `compress: false` ([compress](https://nextjs.org/docs/app/api-reference/config/next-config-js/compress)).
  - Next's stream writer calls `res.flush()` after every `res.write(chunk)`: "Added by the `compression` middleware, this is a function that will flush the partially-compressed response to the client" ([pipe-readable.ts](https://github.com/vercel/next.js/blob/canary/packages/next/src/server/pipe-readable.ts)). Gzip therefore should not hold back SSE events.
  - If compression is offloaded to Caddy or nginx, set `compress: false`.
  - Sending `Cache-Control: no-cache, no-transform` to keep intermediaries from compressing or buffering is common advice but **UNVERIFIED** in Next docs.
- **nginx and streaming.** The self-hosting guide says: "If you are using nginx or a similar proxy, you will need to configure it to disable buffering to enable streaming." It shows a `headers()` config that sets `X-Accel-Buffering: no` for all paths ([self-hosting](https://nextjs.org/docs/app/guides/self-hosting)). It also says load balancers and reverse proxies "must also pass through chunked responses without buffering".
- The guide talks about "streaming responses" generally (Suspense/PPR). It does **not** mention SSE or `text/event-stream` by name. A route handler can also set `X-Accel-Buffering: no` directly on its SSE `Response`.
- **Process model.** The guide recommends a reverse proxy in front of `next start` ([self-hosting](https://nextjs.org/docs/app/guides/self-hosting)). It also says a graceful shutdown via SIGTERM "will finish in-flight requests". Open SSE streams are never "finished", so the drain step should close them explicitly, or deploys will hang until the drain timeout (**UNVERIFIED** behavior; inferred).

## 4. Reverse proxy

### 4a. Caddy

- **Flushing.** `reverse_proxy` `flush_interval` has no periodic flushing by default. However, the option "is ignored and responses are flushed immediately" when the response has `Content-Type: text/event-stream`, `Incremental: ?1`, or an unknown Content-Length ([reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)). `flush_interval -1` gives low-latency mode for other cases.
- **Long-lived streams on reload.** `stream_timeout` has no default, and `stream_close_delay` defaults to none. "By default, WebSocket connections are forcibly closed" on config reload ([reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)).
- **`encode` (compression).** Its default match includes `text/*`. SSE responses are not held back: "headers are sent to the client immediately" and "the body is streamed as it is written" ([encode](https://caddyserver.com/docs/caddyfile/directives/encode)).
- **Automatic HTTPS.** It is on whenever a site address has a domain. Requirements: DNS A/AAAA records point to the server, ports 80/443 are reachable, and a persistent writable data directory. Caddy redirects HTTP to HTTPS and "keeps all managed certificates renewed" ([automatic HTTPS](https://caddyserver.com/docs/automatic-https)).
- HTTP/2 to browsers comes with HTTPS, which removes the 6-connection SSE limit. That HTTP/2 is on by default is **UNVERIFIED** here; the automatic HTTPS page doesn't state it.

### 4b. nginx

- **Buffering.** `proxy_buffering` defaults to `on`. "Buffering can also be enabled or disabled by passing 'yes' or 'no' in the 'X-Accel-Buffering' response header field", unless `proxy_ignore_headers X-Accel-Buffering` is set ([proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)).
- **Read timeout.** `proxy_read_timeout` defaults to 60s. It is the timeout "between two successive read operations… If the proxied server does not transmit anything within this time, the connection is closed" ([proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)). A heartbeat comment every 15 s keeps the connection alive; alternatively, raise the timeout for the SSE location.
- **HTTP version.** `proxy_http_version` defaults to 1.1 since nginx 1.29.7 (1.0 before) ([proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)). On older nginx, set `proxy_http_version 1.1;` and `proxy_set_header Connection "";` for streaming/keepalive (**UNVERIFIED** as an SSE requirement).

### 4c. Rate limiting and connection limiting

- **nginx `limit_conn`.** It counts a connection "only if it has a request being processed by the server and the whole request header has already been read" ([limit_conn](https://nginx.org/en/docs/http/ngx_http_limit_conn_module.html)).
  - An SSE stream counts for its entire life, so `limit_conn` is a natural per-IP cap on concurrent streams.
  - The example uses `limit_conn_zone $binary_remote_addr zone=addr:10m;`. Rejections default to **503** (`limit_conn_status`).
- **nginx `limit_req`.** It uses the "leaky bucket" method, e.g. `rate=1r/s` with `burst=5 [nodelay]`. Rejections default to **503** ([limit_req](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)).
- **Warning:** per 2b, a 503 permanently stops a native EventSource, so the client must recreate it.
- **Caddy.** I found no built-in rate limiter in the official docs (**UNVERIFIED** absence). The `rate_limit` directive comes from the third-party plugin [mholt/caddy-ratelimit](https://github.com/mholt/caddy-ratelimit):
  - It is "not an official repository of the Caddy Web Server organization" and is built with `xcaddy build --with github.com/mholt/caddy-ratelimit`.
  - It uses a sliding window, configured with `zone { key {remote_host}; events N; window D }`.
- I did not find a concurrent-connection limiter for Caddy in primary sources (**UNVERIFIED**). Cap concurrent SSE streams per overlay token in the app if needed.

## 5. Postgres LISTEN/NOTIFY

Quotes are from the NOTIFY reference for PostgreSQL 19 (current docs) at https://www.postgresql.org/docs/current/sql-notify.html.

### 5a. Payload limit

- The payload "must be shorter than 8000 bytes" in the default configuration.
- Send IDs or small diffs and re-read state from the database, rather than whole documents.

### 5b. Delivery semantics

- NOTIFY is delivered to "each client application that has previously executed `LISTEN channel`". There is no persistence for sessions that aren't connected; a listener that is down misses messages.
- Inside a transaction, "the notify events are not delivered until and unless the transaction is committed."
- Identical channel+payload notifications in the same transaction are folded into one.
- Ordering: notifications within a transaction arrive in send order. Notifications from different transactions arrive "in the order in which the transactions committed".
- The queue is "8GB in a standard installation".
- `pg_notify(text, text)` is the function form.

### 5c. node-postgres usage and reconnects

- node-postgres shows LISTEN on a standalone `new pg.Client()`, with `client.query('LISTEN foo')` and `client.on('notification', msg => …)`; `msg` has `channel`, `payload` and `processId` ([pg Client API](https://node-postgres.com/apis/client)).
- The client "maintains a long-lived connection" and can be disconnected while idle, so attach an `error` listener. `end` is emitted once on disconnect ([pg Client API](https://node-postgres.com/apis/client)).
- Use a dedicated Client, not a pooled one, because a pool returns clients and LISTEN is per session. The pool-specific statement is **UNVERIFIED** in the docs I read; the Client page simply uses a standalone Client.
- `pg` latest is 8.23.1 ([registry.npmjs.org/pg](https://registry.npmjs.org/pg)).
- **pg-listen pattern** ([source](https://github.com/andywer/pg-listen/blob/master/src/index.ts)):
  - Defaults: `retryInterval` 500 ms (or a function of the attempt), `retryLimit` Infinity, `retryTimeout` 3000 ms, `paranoidChecking` every 30000 ms (a periodic health-check query), and JSON `parse`/`serialize`.
  - On failure it tears down the client, reconnects, and **re-runs `LISTEN`** for every subscribed channel. It emits `reconnect`, `connected` and `error` events.
  - The package's last npm release was 1.7.0 in Dec 2020 ([registry.npmjs.org/pg-listen](https://registry.npmjs.org/pg-listen)), so treat it as a reference pattern rather than a maintained dependency.
- Because notifications sent while disconnected are lost (5b), after a reconnect the app should re-read current state and push a snapshot to SSE clients.

### 5d. Needed with a single Node process?

- If every write goes through the same Node process that holds the SSE connections, an in-process `EventEmitter` is enough. That covers Payload admin edits and API routes calling Payload's local API or hooks. This is an inference; LISTEN/NOTIFY exists to cross process boundaries (5b).
- LISTEN/NOTIFY becomes useful when there is more than one process. Examples:
  - pm2 cluster or multiple `next start` instances
  - a blue/green deploy overlap
  - a separate worker or cron job
  - writes made directly in SQL or by another app
- **UNVERIFIED gotcha:** Next.js may bundle route handlers and Payload hooks into separate module graphs. Keep the emitter on `globalThis` so both sides see the same instance.

## 6. Alternatives

### 6a. PartyKit / PartyServer

- **The hosted PartyKit platform is gone.** The PartyKit docs banner says: "The hosted PartyKit platform is shutting down. Deploys stop on 16 October and the platform shuts down on 23 October 2026", and links a migration guide ([docs.partykit.io](https://docs.partykit.io/)).
- The original repo says: "Current development of this project is in cloudflare/partykit" ([partykit/partykit](https://github.com/partykit/partykit)).
- **PartyServer** (npm `partyserver` 0.5.10, Aug 2026) is described as "PartyKit, for Workers… Powered by Durable Objects" ([cloudflare/partykit](https://github.com/cloudflare/partykit), [npm](https://registry.npmjs.org/partyserver)). `Server` "extends `DurableObject`". It is deployed with `wrangler` and a Durable Object binding ([partyserver README](https://github.com/cloudflare/partykit/tree/main/packages/partyserver)).
- The migration guide says it "runs as a plain Cloudflare Worker with Durable Objects in **your own Cloudflare account**" ([migrate to PartyServer](https://docs.partykit.io/guides/migrate-to-partyserver/)).
- **No Node adapter or self-hosting path is documented.** Running it off Cloudflare, e.g. on self-hosted `workerd`, is **UNVERIFIED**.
- **Auth:**
  - Legacy PartyKit: a `static onBeforeConnect` reads a token from the query string, verifies it, and returns a 401 `Response` to reject. It can pass user info to `onConnect` via request headers ([PartyKit auth guide](https://docs.partykit.io/guides/authentication/)).
  - PartyServer: these become options to `routePartykitRequest()` ([migration guide](https://docs.partykit.io/guides/migrate-to-partyserver/)). `onBeforeConnect` returning a `Response` "short-circuits" the request, e.g. "a 404 or 403", and returning a `Request` swaps in a modified request ([partyserver README](https://github.com/cloudflare/partykit/tree/main/packages/partyserver)).
- **Verdict:** PartyServer doesn't fit "self-hosted on one VPS".

### 6b. WebSockets with Next.js

- **No WebSocket upgrade in route handlers.** RFC #95514 (Tim Neutkens, 6 Jul 2026, status _Draft_, target _Experimental_) states Next.js "currently has no first-class way for an App Route Handler to accept an incoming WebSocket connection". It notes the router closes upgrade requests that resolve to app routes, and proposes `NextResponse.upgrade()` behind `experimental.webSocketRouteHandlers` ([RFC](https://github.com/vercel/next.js/discussions/95514)).
- That flag is not in `config-shared.ts` on canary as of today ([config-shared.ts](https://github.com/vercel/next.js/blob/canary/packages/next/src/server/config-shared.ts)), so it has not shipped.
- **Custom server docs** ([custom server](https://nextjs.org/docs/app/guides/custom-server)):
  - A custom server "should only be used when the integrated router of Next.js can't meet your app requirements."
  - "When using standalone output mode, it does not trace custom server files… These cannot be used together."
  - `server.js` "does not run through the Next.js Compiler or bundling process."
- The **current** Next.js docs do **not** contain the older wording that custom servers remove optimizations; it is absent from both the app and pages guides ([pages version](https://nextjs.org/docs/pages/guides/custom-server)). The Socket.IO guide still repeats it (6c).

### 6c. Socket.IO with a custom Next server

- Socket.IO's official guide uses a root `server.js`: `const httpServer = createServer(handler); const io = new Server(httpServer);`. The Socket.IO server "can share the same underlying HTTP server with Next.js" ([Socket.IO + Next.js](https://socket.io/how-to/use-with-nextjs)).
- Scripts change to `node server.js`, and the client goes in a `"use client"` module.
- The guide says you can't deploy this to Vercel. It also repeats the caveat that a custom server loses "serverless functions and automatic static optimization" ([Socket.IO + Next.js](https://socket.io/how-to/use-with-nextjs)).
- `socket.io` latest is 4.8.4 (Sep 2026) ([npm](https://registry.npmjs.org/socket.io)).
- **Trade-off:** you give up `output: 'standalone'` and gain bidirectional transport plus built-in reconnection. SSE needs none of this, because score pushes are one-directional.

### 6d. Pusher Channels and Ably

- **Pusher Channels Sandbox (free):** "100" concurrent connections and "200k" messages per day. The cheapest paid plan is Startup at $49/month, with about 1M messages/day and 500 connections ([Pusher pricing](https://pusher.com/channels/pricing/)).
  - Event data limit: "should not be larger than 10KB" (413 if larger) ([Pusher REST API](https://pusher.com/docs/channels/library_auth_reference/rest-api/)).
- **Pusher private channel auth:**
  - The client library calls your endpoint (default `/pusher/auth`) with `socket_id` and `channel_name`. Your server signs an auth string with a server library and returns `200 {"auth": "..."}`, or `403` to deny ([Pusher authorizing users](https://pusher.com/docs/channels/server_api/authorizing-users/)).
  - The signature algorithm is on the [auth signatures](https://pusher.com/docs/channels/library_auth_reference/auth-signatures) page, which I did not read (HMAC-SHA256 is **UNVERIFIED** here).
- **Ably Free:**
  - Pricing is MAU-based: "Includes 500 MAUs each month, with no credit card required" ([Ably pricing docs](https://ably.com/docs/platform/pricing), [ably.com/pricing](https://ably.com/pricing)).
  - The limits page lists 6,000,000 messages/month (about 200k/day), 500 peak connections, 500 peak channels, 50 msg/s per connection and per channel, and 64 KiB max message size ([Ably limits](https://ably.com/docs/platform/pricing/limits)).
  - The cheapest paid plan is Pro, $29/month billed annually ([ably.com/pricing](https://ably.com/pricing)).
- **Ably auth:**
  - Browsers use token auth via `authUrl`/`authCallback`. Your server issues a JWT or TokenRequest signed with the API key, with _capabilities_ that restrict channels and operations.
  - Token auth is "the recommended authentication method to use client-side" so the API key isn't exposed ([Ably token auth](https://ably.com/docs/auth/token)).
- **Fit:** both free tiers comfortably cover a handful of overlays plus admin screens. Both add an external dependency and a second auth flow. For read-only public overlays, a public channel plus server-side publishing would be enough.

## Implications for the SSE design (synthesis, not sourced claims)

- **Server:**
  - Always answer the SSE endpoint with `200` + `text/event-stream`, plus `Cache-Control: no-cache` and `X-Accel-Buffering: no`.
  - Send a full snapshot first, a `retry:` value, and a `:` heartbeat every 15 s or less.
  - Clean up on `request.signal` abort.
  - Return 204/4xx only to deliberately stop a client, e.g. a revoked overlay token.
- **Client (overlay):**
  - Handle `error` with `readyState === CLOSED` by recreating the EventSource with backoff.
  - Add a heartbeat watchdog.
  - Render from the snapshot so OBS reloads ("Shutdown when not visible" / "Refresh when active") are harmless.
- **Proxy:** Caddy needs no SSE-specific config. With nginx, use `proxy_buffering off` (or the header) and keep the heartbeat under `proxy_read_timeout`.
- **Fan-out:** start with an in-process emitter (single `next start`). Add LISTEN/NOTIFY only if a second process appears.
