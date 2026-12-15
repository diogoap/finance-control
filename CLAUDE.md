# CLAUDE.md

Guidelines for AI agents working in this repo. Read [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for full context.

## Privacy (public repo)

This repository is **public**. Treat everything you write here as published.

- **Never put personal or environment-specific information** in code, comments, docs, commit messages, PR titles/descriptions, screenshots or test data. That includes:
  - real names, emails, usernames;
  - where the user lives or travels;
  - real financial data (account and bank names, merchants, amounts, record counts or dates taken from the real database);
  - hostnames, domains, IPs, server paths, local machine paths, and which deployment tools are used.
- **Use made-up demo data** for screenshots, examples and fixtures (e.g. "Alex Morgan", `demo@example.com`, "Main checking"). Seed a throwaway database for UI checks; never point tools at the real one.
- **`backups/` contains real data dumps** and is git-ignored. Never copy anything from it into the repo, a PR or a screenshot.
- **Secrets live only in environment variables** (`.env` is git-ignored and must never be committed). If you need to look at `.env`, read variable names only, never print values.

## Workflow

- **Never commit directly to `master`.** Always create a feature/chore branch (e.g. `feat/x`, `chore/x`, `fix/x`) from the latest `origin/master`, push it, and open a PR via `gh pr create`. The user merges.
- **Delete the branch after merge.** Suggest merges as `gh pr merge <n> --merge --delete-branch`, and remove the local branch afterwards (`git branch -d <branch>`).
- Don't push branches with `--force` to shared refs, and don't push to `master` even with confirmation — use a PR.
- Run `npx vue-tsc --noEmit` from `web/` before committing changes that touch the Vue app.
- **Each commit should build on its own.** Stage files explicitly and check `git diff --cached --stat` before committing, so changes staged earlier (e.g. by `git rm`) don't land in the wrong commit.
- Commit messages: short imperative subject, no body unless the *why* is non-obvious. Match the existing log style (`git log --oneline`).
- **Every new UI string goes into both `web/src/i18n/locales/en.ts` and `pt.ts`.**
- **Check UI changes visually** before opening the PR: run the app against a throwaway MongoDB with fake data and look at desktop and phone widths, in light and dark mode.
- **One-off data scripts** (migrations, clean-ups):
  - Default to a dry run, with a flag to write.
  - Never run them against production yourself: the user runs them on the server after reviewing the dry run.
  - Delete the script once it has been applied.

## Project shape

- Vue 3 + Vite + PrimeVue (Aura) + Tailwind v4 + TypeScript SPA served from `/` (source: `web/src/`). All screens — including Login/Logoff — live here. Signed-in screens sit in an app shell (`web/src/components/layout/`): a sidebar on desktop, a bottom tab bar on phones.
- Node/Express backend in `api/` (api → service → model layers) with MongoDB via Mongoose. Auth is Google OAuth2 producing an opaque token in `Authorization`, with `User-Id` alongside.
- OAuth callback redirects to `/#id=...&token=...`; `consumeOAuthHash()` (defined in `web/src/lib/session.ts`) is invoked at the top of `web/src/router.ts`, before `createWebHistory` — Vue Router snapshots `window.location` on history creation, so the hash must be parsed and stripped first. It writes the `loggedUser*` keys to `localStorage`. The router's `beforeEach` guard then sends unauthenticated requests to `/login` (routes flagged `meta.public: true` are exempt).
- Legacy `/app/*` URLs (the prefix used during the AngularJS → Vue migration) 302-redirect to `/*` so old bookmarks keep working.

## Gotchas

- **JSON schema on edit/PATCH:** `api/services/*Service.js` validators require the full document (e.g. `user_id` is mandatory on edit). Form dialogs must overlay edited fields onto the originally-fetched document — sending only form fields returns 400.
- **Incomes/Expenses with details:** the schema's `anyOf` allows omitting `account_id`/`category_id`/`currency_id` when `detail.length > 0`. Set them to `undefined` (not `null` or `""`) on submit so `JSON.stringify` drops them.
- **Expenses status:** schema's `oneOf` requires `amountPaid > 0` whenever `status === 'Pago'` and there's no detail array. Mirror this check in forms.
- **Calendar dates are midnight UTC:** expense/income `dueDate`, transfer `date` and loan `transactionDate`/`dueDate` are calendar days with no time zone. Never read them in the browser's local time: use `toApiDate`, `fromApiDate`, `buildDateRangeQuery` and `formatShortDate` from `web/src/lib/dateUtils.ts`. The services truncate incoming values with `api/services/calendarDate.js`. Reading them in local time makes records jump to another day or month when the user travels.
- **Design system:** the brand theme is a PrimeVue preset in `web/src/theme/preset.ts` (forest green built around the icon's `#004A32`). Style with `tailwindcss-primeui` utilities (`bg-surface-*`, `text-muted-color`, `bg-primary`, `bg-highlight`) and the money tokens `text-positive` / `text-negative` from `web/src/style.css`, not raw Tailwind colours, and reuse the pieces in `web/src/components/ui/` (`PageHeader`, `PeriodSwitcher`, `StatusTag`, `MoneyAmount`, `RowActions`, `ListCard`, and for accounts `AccountIcon`, `AccountIcons`, `AccountSelect`). PrimeVue styles live in a `primevue` CSS layer below Tailwind utilities, so utility classes on PrimeVue components work without `!`.
- **Account images:** uploaded logos are served by `GET /api/accounts/:id/image`, which needs the login headers, so a plain `<img src>` gets a 401. Load them with `loadAccountImage` in `web/src/lib/accountImages.ts` (or just use `AccountIcon`). `imageVersion` belongs to the server: the account endpoints ignore it, and only the image endpoints change it.
- **Lockfile:** `web/.npmrc` has `package-lock=false` because Tailwind v4's native bindings hit npm bug #4828 with platform-pinned lockfiles. Don't add a `package-lock.json` under `web/`.
- **Node version:** 20.19+ for both the Vue build and the Express server (Mongoose 9 and the MongoDB driver 7 require it).
- **Shared dropdowns:** module-singleton cache in `web/src/composables/useReferenceData.ts` (currencies, accounts, categories-by-type). Defer Pinia until cross-screen reactive invalidation is actually needed.
- **Logoff does a full reload:** `LogoffView` calls `window.location.assign('/login')` after the API call so the shell's user menus (`UserMenu` in the sidebar, the "More" sheet in `AppBottomNav`; both read the session once at setup) re-render with cleared state. Don't replace this with `router.push` unless you also make those reactive to session changes.

## Local dev

- Full stack: `docker compose -f docker-compose.yml up` (Express on `:8500`, Vite hot-reload on `:5173`, Mongo).
- Web only: `cd web && npm install && npm run dev`.
- Build: `npm --prefix web run build` (also runs from `package.json` root via `npm run build:web`).
- `docker-compose.yml` keeps Linux-installed deps in named volumes over `node_modules`, so the host's `web/node_modules` can look empty. If the containers' deps break: `docker compose down && docker volume rm finance-control_web_frontend_node_modules && docker compose up --build`.

## Production

The server runs `docker compose -f docker-compose-server.yml up`. `docker/web/Dockerfile` is multi-stage and builds `web/dist` itself in a `web-builder` stage — no separate build step needed before deploy.
