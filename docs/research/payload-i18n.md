# Payload CMS v3: i18n and localization research

Researched 2026-12-07. Payload sources are from the `3.x` branch of payloadcms/payload, commit `d75d0a7` (2026-12-06), where `packages/payload/package.json` says **3.94.2**. **No citation below is from `main`**, which is 4.0 beta. Payload docs are cited from payloadcms.com/docs, which documents 3.x (the docs pages link to `blob/3.x/docs/...`). I read the same pages as raw `.mdx` from the `3.x` branch. Next.js docs: the Internationalization guide (last updated 2026-10-30, it uses `proxy.ts`, the Next.js 16 name for middleware). next-intl docs: next-intl.dev; the pages do not state a version (the version toggle offers v3 and v4).

GitHub issues and PRs are cited as **issue** or **PR**. They show reported behavior, not documented behavior.

---

## Answers

1. **Admin i18n and content localization are independent.** `i18n` (with `@payloadcms/translations`) translates the admin panel and API error messages. `localization` translates the stored data, field by field, with `localized: true`. The docs say so on both pages. One small link: a locale's `label` can be an object keyed by i18n language.
2. **Postgres storage:** localized scalar fields move out of the main table into `<table>_locales`, one row per document per locale, keyed by `_locale` and `_parent_id` (unique together). Localized arrays and blocks get a `_locale` column on their own tables. Localized `hasMany` and relationship fields get a `locale` column in `_rels`, `_texts` or `_numbers`. **Turning `localized: true` on for a field with data loses that data.** The docs warn about this. The generated migration creates the `_locales` table and drops the old column, with no copy step (issue reports; I did not run it on Postgres). You must write the copy yourself, in raw SQL. With drafts and localization, version tables get `snapshot` and `published_locale` columns. Per-locale publishing status (`localizeStatus`) is experimental and off by default in 3.x. The docs say nothing about changing `defaultLocale` later.
3. **Yes, a little.** With `localization` set and no localized field, the Postgres adapter still defines a `_locales` enum type with the locale codes. Every collection with `versions.drafts` also gets the `snapshot` and `published_locale` version columns. No `_locales` tables are created. This comes from reading the 3.x source; I did not run `migrate:create` to confirm it.
4. **Reading content:** pass `locale` and `fallbackLocale` to the Local API, or `?locale=` and `?fallback-locale=` to REST. GraphQL takes `locale` and `fallbackLocale` arguments. `locale: 'all'` (or `'*'`) returns every locale as an object. **Static UI strings belong in a Next.js i18n library or dictionary**, not in Payload. That is how Payload's official localization example works (next-intl). A `[locale]` segment works next to `(payload)`; the official example has `app/(frontend)/[locale]` beside `app/(payload)/admin` and `app/(payload)/api`. Its middleware matcher excludes `api`, `admin`, `_next`, `_vercel`, `next` and dotted paths. This app would also have to exclude `r`, `rooms` and `login`. **The 3.x website template has no localization.** The only official reference is `examples/localization`, and its README says it may be out of date.
5. **Recommendation (not a fact):** do nothing in v1 that touches the database. Do not enable `localization` and do not mark any v1 field `localized`. The cost of i18n comes from converting fields that already hold data, and the webpage collections will be new, so they can start localized. Keep v1 collections Polish or language-neutral as ADR 0017 says. If the webpage later needs translated text about a game, add a new localized field rather than converting `name`. Keep room and member routes as static top-level folders in their own route group, and do not use `pl` or `en` as a top-level route name.

---

## 1. Admin i18n vs content localization

**Admin i18n.** The i18n docs say: "With I18n, editors can navigate the interface and read API error messages in their preferred language. This is similar to Localization, but instead of managing translations for the data itself, you are managing translations for your application's interface." (https://payloadcms.com/docs/configuration/i18n)

- It needs the `@payloadcms/translations` package. You configure it under the `i18n` key with `supportedLanguages` and `fallbackLanguage`, which defaults to `'en'`.
- Languages are "automatically detected based on the request". English is used if no language is detected or the language is not supported.
- The docs describe no database effect.

**Content localization.** The localization docs say: "This is similar to I18n, but instead of managing translations for your application's interface, you are managing translations for the data itself." (https://payloadcms.com/docs/configuration/localization)

- Configure it under `localization` with `locales` (required), `defaultLocale` (required), `fallback` (default `true`) and `filterAvailableLocales`.
- "Payload Localization works on a **field** level—not a document level." Each field to translate needs `localized: true`.
- Field docs say `localized` "Requires localization to be enabled in the Base config" (for example https://payloadcms.com/docs/fields/relationship, https://payloadcms.com/docs/fields/array). The drizzle schema builder checks `config.localization` before it treats a field as localized (https://github.com/payloadcms/payload/blob/3.x/packages/drizzle/src/schema/traverseFields.ts, around lines 141-150). So `localized: true` without a `localization` config has no effect on the schema.

**They are independent.** Each page points to the other as a separate feature. The localization page has the tip "Localization works very well alongside I18n". The only link is cosmetic: a locale object's `label` can be "a string ... or an object keyed on the i18n keys for different languages in use" (https://payloadcms.com/docs/configuration/localization). For this project, the admin UI language (English, ADR 0017) and the webpage content languages can be chosen separately.

---

## 2. How Postgres stores localized fields, and what changing it costs

### Storage

The Postgres docs only name the suffixes: `localesSuffix` defaults to `_locales`, `relationshipsSuffix` to `_rels` and `versionsSuffix` to `_v` (https://payloadcms.com/docs/database/postgres). The rest comes from the 3.x drizzle source.

- **Scalar fields** (text, number, select, upload, a single relationship, groups of them): if `localization` is on and the field is localized, the column goes to the locales table instead of the main table (https://github.com/payloadcms/payload/blob/3.x/packages/drizzle/src/schema/traverseFields.ts, lines 141-150).
- **The locales table** `<table>_locales` is created only if the collection has a localized field. It has `id` (serial), `_locale` (enum), `_parent_id` (foreign key to the main table), a unique index on `(_locale, _parent_id)` and an index on `_parent_id` (https://github.com/payloadcms/payload/blob/3.x/packages/drizzle/src/schema/build.ts, lines 191-251).
- **Arrays and blocks** keep their own tables. When localized, or when inside a localized parent, those tables get a `_locale` column (traverseFields.ts, lines 237-245). The docs say a localized array or blocks field keeps "a separate, localized set of all data within this field", so nested fields need no flag (https://payloadcms.com/docs/fields/array, https://payloadcms.com/docs/fields/blocks).
- **hasMany relationships, hasMany text and hasMany number** live in `_rels`, `_texts` and `_numbers`. These tables get a `locale` enum column when they hold a localized field (build.ts, lines 357-421, 463-521 and 586-613).
- **The enum type** is created as `_locales` from `localization.locales` (https://github.com/payloadcms/payload/blob/3.x/packages/drizzle/src/postgres/init.ts, lines 26-31). Issue https://github.com/payloadcms/payload/issues/17736 (open) reports that `generate:db-schema` names it `enum__locales`, which does not match. That matters only if you use the generated Drizzle schema in your own code.
- A Payload 3.0 change: Payload "automatically removes `localized: true` property from sub-fields if a parent is localized" (https://payloadcms.com/docs/migration-guide/overview).

### Turning `localized: true` on for a field that holds data

**The docs warn about it:** "When converting an existing field to or from `localized: true` the data structure in the document will change for this field and so existing data for this field will be lost. Before changing the Localization setting on fields with existing data, you may need to consider a field migration strategy." (https://payloadcms.com/docs/configuration/localization)

**What `migrate:create` generates.** It diffs the Drizzle schema. The column disappears from the main table and appears in `<table>_locales`, so the SQL creates the locales table and drops the old column. Nothing copies the values.

- **Issue** https://github.com/payloadcms/payload/issues/16644 (open, `db-sqlite` 3.83.0): enabling localization made `migrate:create` produce a migration that "creates the `*_locales` tables and rebuilds the base tables _without_ the now-localized columns, but never copies existing row data across. All pre-existing meta/title content is silently dropped on apply." The issue is about SQLite. It also reports SQLite-only errors about index names and foreign keys.
- **Issue** https://github.com/payloadcms/payload/issues/14461 (closed as not planned, SQLite): a user made `title` localized and tried to copy the old titles into `'en'` with the Local API inside the migration. It failed with `no such table: posts_locales`, because the Local API uses the new schema. The maintainer recommended raw SQL: create the `_locales` table, insert each row's old value as the default locale, then drop the old column. They said Drizzle "also relies on the runtime schema". They closed the issue saying "I don't think we can do something to support using the Local API without any issues in cases like this."
- **PR** https://github.com/payloadcms/payload/pull/16595 (open draft, against `main`, "Experimental PR"): it would "move the field's data into the default locale" automatically. It describes today's behavior: "You enable localization on a field and the data for that field now also disappears." It is not in 3.x.
- **Unverified:** I found no Postgres-specific report and did not run `migrate:create` on Postgres. The behavior should be the same, because both adapters build their migrations from the same Drizzle schema diff. In dev, push mode warns before changes that "entail data loss" (https://payloadcms.com/docs/database/postgres).

**Turning `localization` on for an existing project** is the same case for every field you mark localized. Fields you leave unlocalized do not move, so their data stays (see section 3).

### Versions and drafts

- If a collection has `versions.drafts` and the config has `localization`, the version collection gets a `snapshot` checkbox and a `publishedLocale` select with one option per locale. Both are indexed (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/versions/buildCollectionFields.ts, lines 46-65). Globals work the same way (`buildGlobalFields.ts`).
- The source explains the snapshot: "When publishing a specific locale, we need to create a new draft which acts as a 'snapshot' to retain all existing draft data. This field will be used to exclude any snapshot versions from the admin Versions list" (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/versions/baseFields.ts). The Local API `update` takes `publishSpecificLocale?: string` ("Publish the document / documents with a specific locale") (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/collections/operations/local/update.ts, lines 101-112). The docs pages I read do not describe `publishSpecificLocale`.
- **Per-locale status** (`localizeStatus`) is "**experimental** and currently in beta". It needs `experimental.localizeStatus: true` in the config and `versions.drafts.localizeStatus: true` on the collection. Then `_status` is stored per locale. By default `status` is one string "representing the latest document status across all locales" (https://payloadcms.com/docs/configuration/localization, https://payloadcms.com/docs/versions/drafts). In 3.x, sanitize sets it to `false` when it is undefined, and turns it off with a warning if the experimental flag is missing (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/collections/config/sanitize.ts, lines 248-262). `publishAllLocales` and `unpublishAllLocales` require it (local/update.ts).
- For a later upgrade: **issue** https://github.com/payloadcms/payload/issues/20034 (open, 4.0.0-beta.12) quotes v4 sanitize code that turns `localizeStatus` on automatically when localization and localized fields exist. **Issue** https://github.com/payloadcms/payload/issues/19405 reports that the v4 `localize-status` migration unpublishes some documents. That is v4 behavior, not 3.x.

### Changing `defaultLocale` later

The docs only say that `defaultLocale` is the locale returned "if no locale is specified" (https://payloadcms.com/docs/configuration/localization). Fallback reads the fallback locale when a value is missing. **Unverified:** the docs say nothing about migrating when `defaultLocale` changes. From the storage model, stored rows are keyed by locale code, so changing the default should change which rows are read by default and used as fallback, without moving data. Removing a locale changes the `_locales` enum, and I did not check what migration that produces.

---

## 3. `localization` with no localized fields

The docs are silent. From the 3.x source:

- **An enum type.** `init.ts` adds the `_locales` enum to the schema whenever `config.localization` is set, whether or not a field uses it (https://github.com/payloadcms/payload/blob/3.x/packages/drizzle/src/postgres/init.ts, lines 26-31). The adapter puts its enums into `adapter.schema`, and migrations are generated from that schema with drizzle-kit's `generateDrizzleJson` and `generateMigration` (https://github.com/payloadcms/payload/blob/3.x/packages/drizzle/src/postgres/predefinedMigrations/v2-v3/index.ts, line 53). So a migration would probably contain `CREATE TYPE "_locales"`. **Not tested.**
- **No `_locales` tables.** They are created only when `hasLocalizedField || localizedRelations.size` (build.ts, line 191).
- **Version columns.** Every drafts-enabled collection or global gets `snapshot` and `published_locale` on its `_v` table (buildCollectionFields.ts, lines 46-65). Collections without drafts are not affected.
- No built-in Payload collection marks fields as localized. A search of `packages/payload/src` on 3.x for `localized: true` found only comments.

---

## 4. Reading localized content from Next.js, and routing

### Reading content

Source: https://payloadcms.com/docs/configuration/localization ("Retrieving Localized Docs").

- **Local API:** `payload.find({ collection, locale: 'es', fallbackLocale: false })`. `fallbackLocale` accepts a locale, an array of locales, or `'null'`, `'false'`, `false` and `'none'`. https://payloadcms.com/docs/local-api/overview lists the same options.
- **REST:** `?locale=es&fallback-locale=none`. `fallback-locale` accepts a locale or `'null'`, `'false'` and `'none'`.
- **GraphQL:** `locale` and `fallbackLocale` arguments. Locales become enum values, and a locale set at the top of a query also applies to nested relationships.
- **All locales:** "The REST and Local APIs can return all Localization data in one request by passing 'all' or '*' as the **locale** parameter." Values then come back as objects keyed by locale.
- The official example reads the locale from the route params and passes it to `payload.find` (https://github.com/payloadcms/payload/blob/3.x/examples/localization/src/app/(frontend)/[locale]/[slug]/page.tsx). It uses the generated `TypedLocale` type from `payload`.

### Static UI strings

- **Next.js:** localization "is not something specific to Next.js". The guide keeps strings in per-locale JSON "dictionaries" loaded with a server-only `getDictionary(locale)`. It puts every page under `app/[lang]` and can use `generateStaticParams` for static locales. It lists libraries including `next-intl`, `next-international`, `paraglide-next` and `lingui` (https://nextjs.org/docs/app/guides/internationalization).
- **Payload's official example** uses next-intl. Its messages live in `src/i18n/messages/{en,es,de,ja,ar}.json`, and the next-intl routing config reads its locales from the same object passed to Payload's `localization` (https://github.com/payloadcms/payload/tree/3.x/examples/localization/src/i18n). Its README says "this example uses the next-intl library" (https://github.com/payloadcms/payload/blob/3.x/examples/localization/README.md).
- So the pattern is: editorial content in localized Payload fields, fixed interface strings in the Next.js i18n library. Payload docs do not state this as a rule. It is what the example does.

### Does `[locale]` clash with Payload or this app's routes?

- Payload's routes live in the `(payload)` route group: "This creates a boundary between the Admin Panel and the rest of your application by scoping all layouts and styles." The `(payload)/layout.tsx` sets the `html` `lang` and `dir` (https://payloadcms.com/docs/admin/overview). So the website needs its own root layout in another route group. Next.js allows "multiple root layouts" through route groups. Navigating between them causes a full page reload, and routes in different groups must not resolve to the same URL (https://nextjs.org/docs/app/api-reference/file-conventions/route-groups).
- The official example has exactly this layout: `app/(frontend)/[locale]/...` next to `app/(payload)/admin/[[...segments]]` and `app/(payload)/api/[...slug]` (https://github.com/payloadcms/payload/tree/3.x/examples/localization/src/app). Static folders like `admin` therefore coexist with a sibling dynamic `[locale]`. **Unverified in the Next.js App Router docs:** the routing pages I read do not state that static segments win over dynamic ones. The example depends on it working.
- **Middleware/proxy.** The example's next-intl middleware matcher is `'/((?!api|_next|_vercel|admin|next|.*\\..*).*)'` (https://github.com/payloadcms/payload/blob/3.x/examples/localization/src/middleware.ts). next-intl says to exclude any path the middleware must not rewrite, and says the file is `proxy.ts` from Next.js 16 (https://next-intl.dev/docs/routing/middleware). For this app the matcher would also need to exclude `r`, `rooms` and `login` (ADR 0020). Otherwise next-intl would redirect or rewrite them into a locale.
- **Locale prefix.** next-intl's `localePrefix` is `'always'` by default (`/en/about`). `'as-needed'` leaves the default locale unprefixed (`/about`) and redirects a redundant prefix. `'never'` hides the prefix. Pages still "inside a `[locale]` folder" in every mode (https://next-intl.dev/docs/routing/configuration). With `'as-needed'`, a Polish default would use the top-level URL space directly, which ADR 0020 already keeps free for the webpage.

### Official template

- The 3.x `templates/website` has no localization. A search for `localization` and `localized` in `templates/` finds nothing (https://github.com/payloadcms/payload/tree/3.x/templates/website).
- The only official reference is `examples/localization` (https://github.com/payloadcms/payload/tree/3.x/examples/localization). Its README says: "This example is built based on an old version of the website template ... There is no guarantee that it will be kept up to date." It uses MongoDB, `next ^15.4.10` and `next-intl ^3.23.2`, routes under `app/(frontend)/[locale]` with next-intl `defineRouting` and `createNavigation`, and puts the locale in live-preview URLs.

---

## 5. Recommendation for this project

**This is a recommendation, not a sourced fact.** It builds on the facts above.

**The cost to avoid is converting fields that already hold data** (section 2). Adding locales, or adding a new localized field to an existing collection, needs no data migration, because there is nothing to move. So the cheap path is to make sure the fields the webpage needs in several languages are created localized from the start.

1. **Do not enable `localization` in v1.** It gives v1 nothing: overlays are Polish customization fields and the admin panel is English (ADR 0017). It would still add the `_locales` enum, and `snapshot` and `published_locale` columns to any drafts-enabled collection (section 3). Members might also see a locale selector in the admin panel for no reason (unverified whether it shows when no field is localized). Turning it on later, when the webpage collections arrive, costs one generated migration.
2. **Do not mark any v1 field `localized`.** Without `localization` the flag does nothing today, and it would surprise someone later.
   - **Members:** nothing to translate.
   - **Rooms and themes:** the overlay texts are deliberately Polish values of one theme or room (ADR 0017, 0022). If an English stream is ever needed, the existing design already covers it: an English theme. Payload localization would be the wrong tool, because an overlay shows one language at a time, chosen by the room, not by the viewer.
   - **Library:** game names and short codes are proper nouns and identical in every language. If the webpage later shows a translated game description or image alt text, **add a new localized field** (for example `description`). Do not convert `name`.
3. **Put webpage content in new collections and globals** (pages, posts, navigation, footer), created with `localized: true` from the first migration. Then turning localization on never touches v1 data. Set `defaultLocale: 'pl'` from the start if Polish is the main audience. The docs do not cover changing it later.
4. **Keep static website UI strings in a Next.js i18n library** (next-intl, as in Payload's example) or in Next.js dictionaries, not in Payload. Use a localized Payload global only for text that editors must change, like menu labels.
5. **Routing choices for v1, which cost nothing now:**
   - Put v1's routes (`/r/...`, `/rooms`, `/login`) in their own route group with their own root layout, as Payload's `(payload)` group does. The webpage can then add `app/(site)/[locale]/...` without moving them.
   - Do not create a top-level v1 route named like a locale code (`pl`, `en`).
   - Keep room URLs unlocalized. When the webpage adds a next-intl proxy, its matcher must exclude `admin`, `api`, `r`, `rooms`, `login` and `_next` (section 4).
6. **If a field with data ever has to be converted,** write the migration by hand in raw SQL: create `<table>_locales`, copy the old column into it as the default locale, then drop the column. Run it against a restored copy of the weekly backup (ADR 0012) first. Do not use the Local API in that migration (issue 14461).
7. **Admin translation stays a separate decision.** Adding Polish to the admin panel later is only an `i18n.supportedLanguages` change, and the docs describe no database effect.
