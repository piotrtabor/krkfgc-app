# Plan the KRK FGC event app: hosted overlay (v1)

You are planning, not building. Your output is a set of planning documents in this repo (`krkfgc-app`). Write app code only as throwaway prototypes.

## Background

KRK FGC is the Kraków fighting game community. We run offline events and stream them with OBS. In the long run this app will help with many tasks around those events. **v1 is a hosted rewrite of our existing overlay app.**

The existing app is at `../overlay` (`C:\Users\ptrtabor\roboczy\overlay`). It defines current behavior, so read it first. In short:

- It is Next.js plus PartyKit. Each streaming station runs it locally as two dev servers (`Start-Local.ps1`).
- It has three pages: `/gameScore` (the score overlay shown during matches), `/break` (the screen shown before the event and between games) and `/dashboard` (the control panel for both). OBS shows the overlays through its built-in browser source.
- State lives in memory in a single PartyKit room, `overlayRoom`, and changes reach the pages over websockets.
- The dashboard uses HTTP Basic auth, with credentials in `.env`. Requests from localhost skip the check.
- The break screen and the dashboard poll the foobar2000 **Beefweb** API on the streaming PC to show and control the music.
- Games, titles, logos and themes (bijatyki, krashout, kusoge) are hardcoded.

**The pain:** every streaming station has to clone the repo, install Node, write a `.env` file and start two servers.

**The goal:** one app hosted on a VPS. Only members we have accepted can log in. Members create **rooms**. A room is one overlay setup, usually one per streaming station, with its own customization and its own live state.

## v1 shape (decided)

| Page                           | Auth   | Purpose                                                                                                                        |
| ------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Login                          | –      | Members sign in.                                                                                                               |
| Rooms                          | member | Lists existing rooms; create a room; per-room **customization** view (setup-time choices such as theme, logos, games, titles). |
| `{baseUrl}/{roomId}/dashboard` | member | Live control during the event: score, players, break message.                                                                  |
| `{baseUrl}/{roomId}/score`     | public | Score overlay, loaded by OBS.                                                                                                  |
| `{baseUrl}/{roomId}/break`     | public | Break overlay, loaded by OBS.                                                                                                  |

Overlays are public and **read-only**. Every write to room state, over HTTP or realtime, requires an authenticated member. Note that today's PartyKit server applies a message from any connected client, so this is a change, not a port.

**Payload is the foundation.** v1 runs on Payload (v3) inside its Next.js app. Payload auth handles members, and Payload collections hold rooms and their customization, using Payload media uploads for logos. Payload's database is the app's **only** database; the future webpage and CMS share it. Still to decide: which database adapter to use (Postgres, or SQLite for a single VPS), and how to self-host it on the VPS.

**Music player: out of v1.** Record it as a deferred feature. When it returns, the leading idea is a hosted, in-browser player: an audio-only browser source in OBS (with "Control audio via OBS") plays tracks served by the app, and the break overlay shows "now playing" from the same room state. This replaces the dependency on foobar2000 and Beefweb.

## Hard spots

These are known risks. Each one needs a decision, or an explicit deferral, before the plan is done:

- **Persistence.** State is in memory today. Rooms, their customization and their live state must survive restarts and deploys.
- **Realtime on a VPS.** This is the biggest open technical question. PartyKit's hosting runs on Cloudflare, so keeping it would split the deployment, and its server would have to verify Payload sessions itself. The leading option is plain HTTP plus **Server-Sent Events (SSE)**, because the data only flows one way:
  - **Write:** the dashboard sends an authenticated HTTP request through Payload's API or a server action. The request is validated with zod and saved to the database.
  - **Broadcast:** the server publishes the change, in-process or through Postgres `LISTEN/NOTIFY` if there is more than one process.
  - **Read:** overlays and dashboards hold an SSE stream. They receive the full current state on connect, then each update after it. `EventSource` reconnects on its own, and the resend on connect resyncs the client.

  Weigh this against keeping PartyKit, WebSockets through a custom Next.js server, and hosted services (Pusher, Ably). Check the constraints: SSE needs a long-running Node server and a reverse proxy with response buffering off. Prove the chosen option in OBS with a `prototype`.

- **Membership.** Decide who accepts members, how they get accepted (allowlist, invites, Discord OAuth and so on), and whether a room belongs to one member or can be run by any member (volunteers swap stations mid-event).
- **Room IDs.** Overlay URLs are public, so decide whether room IDs should be unguessable or readable (easy to type into OBS).
- **Abuse.** Public overlays open websockets to the VPS. Decide on basic limits (rate limiting, connections per room, a reverse proxy) sized for a small community app.
- **Customization.** Decide what a room can change that is hardcoded today: games, titles, logos and themes, uploaded assets, layout.
- **Visual parity.** The overlays are what viewers see. Decide how closely v1 must match the current look.
- **Operations.** Plan deployment, TLS, backups, and what happens if the VPS goes down during an event.
- **Repo layout.** Decide how the v1 app leaves room for the future webpage: the same Next.js app or a separate app, and a monorepo or not.

## Future direction (out of v1 scope)

These are planned after v1. Do not plan them in detail. Use the list to keep v1's data model, auth and repo layout from blocking them, and record anything v1 must leave room for in an ADR.

- **Webpage.** A public site that promotes the community, publishes news and links to our Discord. Bold visuals, strong SEO.
- **CMS.** Payload, already in place from v1, also becomes the content source for the webpage.
- **Timetable creator.** A tool inside the CMS that builds an event's timetable. It feeds the webpage (the upcoming event's timetable) and renders a shareable PNG for Discord.
- **Music player.** The hosted in-browser player described above, part of the overlay.
- **Discord bot.** Pushes news about upcoming events across the fragmented FGC Discord ecosystem. Not LLM-based.
- **Info screen.** A public view of the key information about the ongoing event, shown on a screen at the venue.

An **event** is the likely shared entity: the timetable, webpage, Discord announcements and info screen all describe one. Decide whether v1 needs the concept at all, or only room for it.

## Process

Use the Matt Pocock skills in this order. Each step ends on its completion criterion. The step is not done until the criterion holds.

1. **Read `../overlay`.** Done when you can list every user-facing feature of the three pages, every field in their state, and every external dependency. Play this back to me in chat and get my confirmation.
2. **`grilling`.** Interview me about the v1 scope and every hard spot above. Done when every hard spot and every v1 feature is either _decided_ or _deferred_, with a one-line reason for each deferral.
3. **`research`.** Use it whenever a decision depends on facts we don't have (OBS browser source behavior, realtime and auth options, Payload's capabilities), including in the middle of step 2. Done when each such fact rests on a primary source.
4. **`domain-modeling`.** Write the glossary (room, customization, dashboard, overlay, break, score, member and so on) and one ADR per decision from step 2, each naming the options it rejected. Done when every decision has an ADR and every term used in the ADRs is in the glossary.
5. **`prototype`.** Use it only for a risk that research cannot settle. The prime candidate is a hosted overlay inside an OBS browser source: it should receive live updates and recover from a dropped connection. Done when the prototype answers its question yes or no, and the answer is recorded in the ADR it informs.
6. **`codebase-design`.** Propose the module map: deep modules, their interfaces and the seams between them. Done when every v1 feature maps to a module.
7. **Write the PRD and the issues.** Write `docs/PRD.md`. Then break the work into vertical-slice issues: tracer bullets, each one shippable and testable on its own, ordered so that the first slice puts a single room's score overlay on stream end to end. Done when every PRD requirement is covered by at least one issue.

## Working agreement

- I own product decisions. Ask me about them instead of assuming.
- On technical choices, recommend one option with your reasoning and let me confirm.
- Default to Payload, Next.js, React, Tailwind and zod unless a decision gives a reason to change.
- v1 scope is the overlay only. The future direction informs design choices, never the scope.
