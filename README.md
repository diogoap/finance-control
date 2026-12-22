<img src="web/public/pwa-icon-192x192.png" alt="" width="64" align="left">

# Finance Control

<br clear="left">

A personal finance web app for tracking expenses, incomes, transfers and loans across several bank accounts and currencies. It shows, month by month, what is planned and what has actually been paid, so you always know the balance you will end the period with. Sign-in is with Google, and each user only sees their own data.

<p>
  <img src="docs/screenshots/after-home-desktop.jpg" alt="Overview dashboard on desktop" width="640">
  <img src="docs/screenshots/after-expenses-phone.jpg" alt="Expenses list on a phone" width="150">
</p>

<sub>Screenshots use made-up demo data. More in [docs/screenshots](docs/screenshots).</sub>

## Features

- **Expenses and incomes** with due dates, paid/received status and split lines across categories or accounts. Pay or receive a single line straight from the list of lines.
- **Installments**: add a set number of monthly entries at once (a laptop in 12 parts, with or without split lines), either from scratch or by repeating an existing entry every month.
- **Recurring expenses and incomes**: save a monthly bill or income once, split into lines if needed, and create its entries for the rest of the year, next year or any range. When the amount or due day changes, update it once and choose which of the coming entries get the change.
- **Transfers** between accounts and **loans** you gave or took.
- **Overview dashboard**: income, expenses, period and final balance, spending by category and balance per account, as a forecast (all entries) or actual (only paid ones).
- **Multiple accounts and currencies** (EUR, USD, BRL, …).
- English and Portuguese, light and dark mode, three row densities for long lists, and a phone layout that can be installed as a home-screen app.

## Tech stack

| Part     | Technology                                                       |
| -------- | ---------------------------------------------------------------- |
| Frontend | Vue 3, Vite, PrimeVue 4, Tailwind CSS v4, TypeScript (`web/`)     |
| Backend  | Node.js, Express, Mongoose (`server.js`, `api/`)                 |
| Database | MongoDB                                                          |
| Auth     | Google OAuth 2.0                                                 |

## Run locally

### 1. Prerequisites

- **Docker** with Docker Compose. Alternatively, Node.js 20+ and a MongoDB instance.
- **A Google OAuth client** (Google Cloud Console → APIs & Services → Credentials → OAuth client ID, type "Web application"). Add this authorised redirect URI:
  `http://localhost:5173/auth/google/callback`

### 2. Create a `.env` file in the project root

```sh
# MongoDB: the container started by docker-compose.yml
MONGO_ATLAS_URI=mongodb://mongodb:27017/finance-control
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5173/auth/google/callback
# The one account allowed to manage users through /api/users
USERS_API_ADMIN_EMAIL=you@example.com
# Optional: npm registry for Docker builds, if the public one is unreachable from containers
# NPM_CONFIG_REGISTRY=https://your-registry.example/api/npm/
```

`.env` is git-ignored. Never commit it.

### 3. Start everything

```sh
docker compose up --build
```

- **App:** http://localhost:5173 (Vite, reloads on save).
- **API:** http://localhost:8500 (Express).
- **MongoDB:** `localhost:27017`.

If the build hangs on `npm install`, Docker probably can't reach the public npm registry (common on company networks). Set `NPM_CONFIG_REGISTRY` in `.env` to a registry it can reach, for example the one `npm config get registry` shows on your machine.

### 4. Allow your Google account

Sign-in only works for emails already registered in the `users` collection. Add yours once:

```sh
docker compose exec mongodb mongosh finance-control \
  --eval 'db.users.insertOne({ emailAuthorized: "you@example.com", userEnabled: true, accessTokens: [] })'
```

Then open http://localhost:5173 and sign in with Google.

### Without Docker

In `.env`, point `MONGO_ATLAS_URI` at your own MongoDB (for example `mongodb://localhost:27017/finance-control`), then:

```sh
npm install && npm --prefix web install
set -a && source .env && set +a     # the server reads plain environment variables
npm start                           # API on :8500

# in a second terminal: the app on :5173
VITE_API_TARGET=http://localhost:8500 npm --prefix web run dev
```

Add your email to the `users` collection as in step 4, using `mongosh` against your MongoDB.

## Production

`docker compose -f docker-compose-server.yml up --build` builds the web app inside the image and runs the API, which serves the app on port 8500, plus MongoDB. It reads the same environment variables as above, plus `MONGO_DATA_DIR`, the host folder where MongoDB keeps its files. Set `GOOGLE_CALLBACK_URL` to your public domain.

## Project layout

```
server.js        Express entry point (API + serves web/dist)
api/             Backend: apis/ (routes) → services/ (logic, validation) → models/ (Mongoose)
web/src/         Frontend: views/, components/, composables/, lib/, i18n/
docker/          Dockerfile
docs/            Architecture notes and screenshots
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (system design and data model) and [CLAUDE.md](CLAUDE.md) (conventions, gotchas and contributor/AI-agent guidelines).

## Contributing

Work on a branch and open a pull request. Don't push to `master`. Before committing frontend changes, run `npx vue-tsc --noEmit` in `web/`.

## License

MIT
