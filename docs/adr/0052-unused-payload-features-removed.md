# Unused Payload template features are removed

Decided while reviewing issue 01 (2026-12-10).

The Payload template switches on features this app doesn't use. Each one is something a reader has to puzzle over and, for an endpoint, something an attacker can probe. They are removed until a requirement needs them:

- **GraphQL API.** Server code reads and writes through Payload's Local API, and the admin panel talks to the REST API. `payload.config.ts` sets `graphQL: { disable: true }`, and the template's `/api/graphql` and `/api/graphql-playground` routes are deleted. The `graphql` package stays installed because Payload lists it as a peer dependency.
- **sharp in the Payload config.** Payload uses sharp to resize, crop and convert uploaded images. No requirement asks for that: library files are served as uploaded. The `sharp` config option and the direct dependency are removed. Next.js still installs sharp as an optional dependency for `next/image`, which the app doesn't use.
- **The template's `next/image` pattern** for `/api/media/file/**`. There is no Media collection.
- **Lexical rich text editor.** No collection has a `richText` field: tips, names and overlay texts are plain text. The `editor` setting and the `@payloadcms/richtext-lexical` package are removed. The deferred website and CMS content may bring it back as one package and one config line.

## Considered Options

- **Keep GraphQL, protected by the same access rules as REST.** Rejected: it is safe today, but it costs attention in every access-rule review for no benefit.
- **Also disable REST.** Rejected: the admin panel needs it.
- **Keep sharp for the library (issue 09).** Rejected: issue 09 decides whether it wants thumbnails, and adds sharp back if so.
- **Keep Lexical for later.** Rejected: re-adding it is cheap, and until then it is a heavy dependency nobody uses.
