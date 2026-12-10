# Payload's GraphQL API is disabled

Decided while reviewing issue 01 (2026-12-10).

Nothing in the app uses GraphQL. Server code reads and writes through Payload's Local API, and the admin panel talks to the REST API. So `payload.config.ts` sets `graphQL: { disable: true }`, and the template's `/api/graphql` and `/api/graphql-playground` routes are deleted. An endpoint nobody uses is still one more surface to probe and one more place access rules must cover, and it confuses readers about how the app talks to its data.

The `graphql` package stays installed because Payload lists it as a peer dependency.

## Considered Options

- **Keep GraphQL, protected by the same access rules as REST.** Rejected: it is safe today, but it costs attention in every access-rule review for no benefit.
- **Also disable REST.** Rejected: the admin panel needs it.
