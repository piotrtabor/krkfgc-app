# Dashboard dropdowns follow remote updates

The dashboard's dropdowns (game, title preset) are controlled inputs. Each one shows the tab's draft value when there is an open draft, and the latest saved value otherwise, including saves made by someone else. This is the same rule as every other dashboard field (D5, 0009): a remote update never overwrites an open draft.

This fixes bug 6 in `docs/current-overlay.md`. There the selects use `defaultValue`, which React reads only once, so a remote change never showed up and a later save could put the old value back without anyone noticing.

This is PRD requirement D11.

## Considered Options

- **Keep uncontrolled selects (`defaultValue`) and remount them on remote updates.** Rejected: remounting would also throw away a value the member had just picked but not saved, and it is a separate code path from the other fields.
