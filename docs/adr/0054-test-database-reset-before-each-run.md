# The test database is reset before each run

Decided while reviewing issue 01 (2026-12-12). Changes 0039, which said nothing is wiped.

Integration tests left every room they made in `krkfgc_test`, which lives in a Docker volume: 106 rooms after a few days. The results were still right, because each test makes rooms with unique slugs, but the database only ever grew.

Now a Vitest global setup (`tests/int/reset-database.ts`) drops and recreates the `public` schema of the test database at the **start** of every run. Payload recreates the tables when it starts, and each test file seeds what it needs. Within a run, tests still use unique slugs and never share rooms (0039).

The reset refuses any database whose name doesn't end in `_test`, so a wrong URL can never empty the development database. The development database is never reset: end-to-end tests and manual checks leave rooms there, and the user manages it by hand.

## Considered Options

- **Keep growing (0039 as it was).** Rejected: harmless to results, but the test database is a mess nobody chose.
- **Clean up after the run (global teardown, or `afterAll` per file).** Rejected: a crash, a Ctrl+C or a hung test skips it, and the next run inherits the leftovers. A reset at the start holds whatever happened last time.
- **Delete only rooms.** Rejected: resetting the whole schema also catches tables added later, and it's one statement.
- **Reset the development database too, for end-to-end leftovers.** Rejected by the user: they manage that database themselves.
