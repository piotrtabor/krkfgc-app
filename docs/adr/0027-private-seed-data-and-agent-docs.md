# Private content stays out of the public repo; agent docs are committed

The first deploy seeds the library and the two themes from seed data:
- `seed/seed-data.example.json` is committed and holds placeholder tips.
- `seed/seed-data.local.json` is gitignored and holds the community's real tips. The seed script prefers it when it exists.

After seeding, the tips live only in the database and its backups.

Agent instructions are committed as `AGENTS.md`, with a one-line `CLAUDE.md` that points to it. The planning docs (glossary, ADRs, PRD, research) are public. Local agent settings (`.claude/settings.local.json`) are gitignored. When the PRD is written, `initialPrompt.md` moves to `docs/brief.md`.

## Considered Options

- **A private repo to protect the tips.** Rejected: see 0023; only the seed data needs protecting.
- **Seed data in a private git submodule.** Rejected: more complicated than one gitignored file used once.
- **Gitignoring agent docs.** Rejected: contributors' agents would work without the project's conventions.
