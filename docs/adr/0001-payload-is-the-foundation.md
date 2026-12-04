# Payload is the foundation and its database is the only database

v1 is a Payload v3 app running inside its own Next.js app. It replaces the Next.js + PartyKit overlay that every station had to run locally. Payload auth handles members. Payload collections hold rooms and their customization, and Payload upload collections store uploaded assets. Payload's database is the app's only database, and the future webpage and CMS will share it. That is why Payload was chosen over a bare Next.js app with a separate auth library and ORM: the CMS we will need later is already in place.

## Considered Options

- **Keep Next.js + PartyKit and add hosting.** Rejected: PartyKit's hosting runs on Cloudflare, which would split the deployment, and we would still need auth, persistence and a CMS.
- **Bare Next.js + an auth library (e.g. Auth.js) + an ORM.** Rejected: it rebuilds what Payload gives us (auth, admin UI, uploads) and still leaves the CMS to add later.
