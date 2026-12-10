<!-- cspell:ignore colours centre grey labelled cancelled -->

# American English spelling, checked by cspell

Decided while reviewing issue 01 (2026-12-10).

Code, docs and UI text use American English: `color`, `center`, `behavior`, `license`. CSS and the browser APIs are American (`color`, `stopColor`), so one spelling avoids mixing `colors.text` and `colours.text` in the same file. British spellings had crept in and were renamed.

`pnpm lint` runs cspell (`pnpm spell`) with the `en-US` dictionary, so CI fails on a misspelled or British word. The en-US dictionary accepts some British variants (centre, grey, labelled, cancelled), so `cspell.json` lists them under `flagWords`. Project terms, names and Polish overlay text go in its `words` list.

## Considered Options

- **British English everywhere.** Rejected: it fights every CSS property and DOM API name.
- **Fixing spelling by hand in review.** Rejected: it relies on the reviewer noticing, and the old spellings came in unnoticed.
- **Adding a Polish dictionary to cspell.** Not chosen: only a handful of Polish words appear, and listing them is simpler.
