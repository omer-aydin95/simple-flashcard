# Kotoba contributor guide

This file applies to the entire repository. Kotoba is a browser-only Japanese flashcard app built with Vue 3, strict TypeScript and Vite. Keep it deployable as static files, including under a subdirectory. Keep user content and study progress in the browser.

## Run and verify

Use npm from the repository root. See [README.md](README.md) for supported Node versions, setup and CSV examples.

- Run `npm ci` for a clean checkout. Keep `package-lock.json` in sync with dependency changes.
- Run `npm run dev` at `http://localhost:5173/` or `npm run preview` at `http://localhost:4173/` after building. Override either default with `-- --port <port>`. Changing the host or port opens a separate library.
- Run `npm test` for Vitest and `npm run build` for type checking and the production bundle.
- Run `npm run test:e2e:install` after `npm ci` to install Playwright's Chromium headless shell into the workspace. Run both the browser install and the tests inside the sandbox.
- For UI, storage or CSV changes, run `npm run test:e2e` **after rebuilding**. Playwright serves the existing `dist/` on port 4174 and launches the workspace browser headlessly.
- Use isolated browser contexts and sample data for destructive tests. Never reset a user's library to verify a change.

## Where to make changes

- `src/App.vue` coordinates the library, selection, dialogs and session lifecycle. Use Vue's Composition API and `<script setup lang="ts">` for components.
- `src/library.ts` owns types, selection rules, dates, shuffling and progress. Keep these rules independent of the UI and cover them in `src/library.test.ts`.
- `src/storage.ts` validates saved data and guards writes. `src/useLibrary.ts` handles reactive state, failures and cross-tab updates.
- `src/csv.ts` handles CSV parsing, validation and export. Keep the template, parser, export and README consistent.
- `src/style.css` holds responsive styles. Preserve compact rows, text and color cues for study status, and Noto Sans and Noto Sans JP. Check long Japanese text on narrow screens.
- Add browser regression cases to `e2e/app.spec.ts`. Leave generated bundles and test output out of commits.

## Behavior to preserve

- **Storage.** The library is a shallow ref. Modify a copy and await `save` before reporting success or entering study mode. Preserve existing `kotoba.library.v1` data when changing the schema. Test migrations and failed writes. Keep selected decks and applied filters across visits. Clear individual checks and active sessions on reload.
- **Selection.** Apply one limit across the matching cards from all selected decks. Blank or zero means unlimited. Dates are inclusive and apply only to previously studied cards. Random picks are unique. Manual additions can exceed the limit.
- **Study.** Record the local calendar date and increment every checked card exactly once on Start, including cards the user never reaches. Shuffle each round independently of the selection method. Avoid consecutive repeats across rounds when possible.
- **CSV.** Validate the entire import before saving. Matching card IDs update content while preserving the local deck and progress. Test Japanese text, multiline notes, quotes, commas and spreadsheet formula escaping.
- **Reset.** Keep confirmation and optional CSV export. Remove only the app's storage key. Never call `localStorage.clear()`. Verify that another open tab cannot restore deleted data.
