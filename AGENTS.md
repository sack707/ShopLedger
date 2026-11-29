# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js/Express POS, inventory, Khata ledger, and GST invoicing app. `server.js` wires the app and routes; `config.js` holds shop, tax, inventory, and coupon settings. HTTP handlers live in `routes/`, business logic in `lib/`, browser assets in `public/`, and the JSON data store in `data/db.json`. `docs/architecture.svg` diagrams the main modules and order flow. There is no separate test directory in the repository.

## Build, Test, and Development Commands

- `npm start` starts the Express server at the configured port (default `3000`).
- `node server.js` is an equivalent direct start command.
- `npm test` currently runs a placeholder that exits with an error; no test framework or build script is configured.

Do not treat a successful install or server start as a substitute for tests. When changing behavior, describe the checks you performed and any coverage gap.

## Coding Style & Naming Conventions

Match the existing CommonJS JavaScript style: `var`, `require`, `module.exports`/`exports`, two-space indentation, and semicolons. Use lower camel case for functions and variables, descriptive filenames such as `inventory.js`, and route paths under `/api`. Keep business rules in `lib/` and request/response handling in `routes/`. No formatter or linter is configured; keep edits consistent with neighboring code.

## Testing Guidelines

There is no configured automated test suite or coverage requirement. If adding tests, introduce and document the chosen runner and test command. For changes to order handling, cover validation, stock updates, persistence, and cancellation effects; for ledger changes, cover balances and credit limits.

## Commit & Pull Request Guidelines

Recent commit subjects are short, lowercase summaries (for example, `invoice page for accountant` and `support hsn gst slabs and coupon maxDiscount caps`). Follow that descriptive style. Pull requests should explain the behavior change, note relevant routes and data effects, list checks run, and include UI screenshots when browser-facing behavior changes. Link related issues when available; no repository-specific PR template was found.

## Security & Data Handling

`data/db.json` is the application’s live file-backed data store; avoid committing real customer or transaction data. Keep credentials and deployment-specific settings out of source control. Changes to its structure should preserve compatibility with existing records or explain any required migration.
