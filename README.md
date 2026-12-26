# Kotoba

A small, browser-only Japanese flashcard app built with Vue 3, TypeScript and Vite. It starts with an empty library. Create your own deck, import a CSV or add one of the three optional starter decks.

## Run locally

Use Node.js 22.12+ in the 22.x line, Node 24 or Node 26 with npm. From the project directory run these commands.

```sh
npm ci
npm run dev
```

Open [Kotoba on localhost](http://localhost:5173/). To use a different port, run `npm run dev -- --port 5180` and open the URL Vite prints. Both dev and preview exit if the requested port is in use. Changing the port opens a separate browser library. Stop the server with Ctrl+C.

## Study

1. Choose one or more deck chips. **All decks** activates every deck. **New deck** also offers the remaining starter decks. Use **Settings → Manage decks** to rename or delete a deck.
2. Select individual rows, select all visible cards or open **Filters**. Search narrows the list used by filters. A changed search keeps existing checkmarks. Deselecting a deck removes that deck’s checkmarks.
3. Combine **Never seen** and **Previously studied** with an optional inclusive range on the last study date. Dates apply only to studied cards. Leave the limit empty or enter 0 for all matches. Otherwise take the first matches in list order, or sample without replacement with **Pick randomly**.
4. Applying filters replaces the checked set. Add or remove any cards by hand afterward, even beyond the automatic limit. The number on **Start study** includes every checked card.
5. Starting a session saves the current local date and increments each selected card’s count once, even if you stop early. Reveal the answer and advance with the button or Space. Rounds reshuffle until you stop. Press Escape or **Stop study** to return. With more than one card, adjacent rounds never repeat a card at the boundary.

## Storage and backups

The app keeps decks, cards, progress, selected decks and applied filter settings in `localStorage` under `kotoba.library.v1`. A reload ends the session and clears individual checkmarks. Each browser profile, device and site origin (scheme, host and port) has a separate library. Even localhost and 127.0.0.1 are separate. Use CSV to transfer data before changing addresses or clearing browser data. There is no account, sync service or database. The page requests Noto Sans and Noto Sans JP from Google Fonts.

**Settings → Reset all data** shows the scope of the reset. You can download a CSV first or cancel. **Delete all data** clears this app’s saved library and preferences, including progress, and ends open sessions in other tabs on the same origin. The action cannot be undone. Exported files and other sites are unaffected.

### CSV format

Use **Import CSV → Download template** or edit an export. Save as comma-separated UTF-8 text. The app previews additions and updates before saving and rejects invalid files as a whole. A minimal file looks like this.

```csv
deck_name,question,answer
Vocabulary,食べる,To eat
Kanji,山,Mountain
```

The export includes all nine columns.

```csv
deck_id,deck_name,card_id,question,front_note,answer,back_note,last_study_date,study_count
```

- Use one row per card. Quote fields containing commas, double quotes or line breaks. Double any quotes inside a quoted field.
- The three columns in the minimal example are required. New rows can omit IDs, notes and progress. Blank progress means never seen. Otherwise use a date like `2026-12-20` with a positive integer count.
- A matching card ID updates its question, answer and both notes. The existing deck and local progress stay intact. Keep the note columns when editing exports so omitted notes do not become blank.
- Rows without card IDs create new cards on every import. New cards use an existing deck by ID, then by name, or create one. Use unique card IDs within a file.
- Export includes all cards, their deck information and progress. Empty decks, filters and settings are excluded. For spreadsheet compatibility the export adds a UTF-8 byte order mark and escapes formula prefixes with an apostrophe.

## Build and deploy

```sh
npm run build
npm run preview
```

Open [the production preview](http://localhost:4173/). To use a different port, run `npm run preview -- --port 4180` and open the URL Vite prints. The default preview port has separate storage from the default dev port. Serve the contents of `dist/` from a static HTTP server or upload them to a static host. For a Git-based host, set the build command to `npm run build` and publish directory to `dist`. Asset paths are relative to support subdirectories. Use HTTP or HTTPS to load the app.

## Tests

- `npm test` runs the Vitest suite for selection, progress, shuffling, storage validation and CSV handling.
- `npm run build` type-checks the app and tests and generates the production bundle.

After `npm ci`, install Playwright's Chromium headless shell and run the browser suite.

```sh
npm run test:e2e:install
npm run build
npm run test:e2e
```

The install downloads the browser into `node_modules` by default, so run it again after a clean `npm ci`. Run the install and the tests inside the sandbox. The suite serves `dist/` on `127.0.0.1:4174`, blocks the Google Fonts stylesheet, and uses isolated browser contexts. It covers mobile and desktop views, editing, study, persistence, CSV download and import, failed storage writes, reset across tabs and restoring a backup. Screenshots are saved under `test-results/`.
