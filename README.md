# CodeAlpha FAQ Chatbot

A full-stack FAQ chatbot for questions about the CodeAlpha AI internship. It provides a responsive React interface, an Express API, Gemini-powered FAQ responses, Firebase sign-in, local email/phone accounts, and PostgreSQL persistence.

The signed-out screen shows clearly labeled sample analytics. After sign-in, the sidebar charts use messages returned from that account's saved history. The charts and interface transitions animate while respecting the operating system's reduced-motion preference.

## Contents

- [Features](#features)
- [How the app works](#how-the-app-works)
- [Technology](#technology)
- [Requirements](#requirements)
- [Local setup](#local-setup)
- [Environment variables](#environment-variables)
- [Authentication setup](#authentication-setup)
- [Database](#database)
- [Run and build](#run-and-build)
- [API reference](#api-reference)
- [FAQ matching and AI responses](#faq-matching-and-ai-responses)
- [Data handling and privacy](#data-handling-and-privacy)
- [Security](#security)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Project structure](#project-structure)

## Features

- Sign in with Google or email using Firebase Authentication.
- Create local accounts with an email address or phone number and password. Phone sign-in is password-based; it does not send an SMS verification code.
- Ask questions about CodeAlpha AI internship tasks, GitHub submissions, certificates, support, and LinkedIn requirements.
- Pick sample questions, see suggested questions for uncertain matches, and clear saved chat history.
- View a sample seven-day activity graph and topic chart before signing in. Signed-in users see charts calculated from their own loaded conversation.
- Switch between Fast and Standard response modes.
- Use responsive layouts, animated interactions, and reduced-motion support.

## How the app works

1. The browser signs the user in with Firebase or receives a signed local session from the Express API.
2. The API verifies the bearer token and maps the identity to a PostgreSQL user record.
3. The FAQ matcher ranks the closest questions from `src/data/faqs.ts` using token normalization and TF-IDF cosine similarity.
4. Gemini evaluates whether the question is in scope, assigns a topic and clarity score, and drafts a concise answer using the matched FAQ references.
5. User and assistant messages, match metadata, and suggestions are saved in PostgreSQL and returned to the browser.

Simple greetings and thanks receive a fixed reply. Questions classified as out of scope receive a short explanation and, when available, suggested FAQ questions.

## Technology

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Motion, and Lucide icons
- **API:** Node.js, Express, and `tsx`
- **Authentication:** Firebase Authentication and Firebase Admin token verification; local accounts use Node.js `scrypt` and HMAC-signed tokens
- **AI:** Google GenAI SDK and Gemini models
- **Database:** PostgreSQL with Drizzle ORM and Drizzle Kit

## Requirements

- Node.js 20.19+ or 22.12+
- npm (the checked-in `package-lock.json` is the recommended installer lockfile)
- PostgreSQL
- A Gemini API key
- A Firebase project with Authentication configured

## Local setup

1. Clone this repository and open its folder.
2. Create a local environment file:

   **PowerShell**

   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS/Linux**

   ```sh
   cp .env.example .env
   ```

3. Fill in `.env` using the [environment variable reference](#environment-variables). Generate a session secret with:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Create the PostgreSQL database named in `SQL_DB_NAME` if it does not already exist.
5. Install packages:

   ```sh
   npm ci
   ```

6. Create or update the database tables:

   ```sh
   npm run db:push
   ```

7. Start the development server:

   ```sh
   npm run dev
   ```

8. Open `http://localhost:3000`.

`npm run db:push` applies the Drizzle schema directly to the configured database. Check the target database and back it up before applying schema changes to an important environment.

## Environment variables

| Variable | Required | Used for |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI answers | Server-side Gemini question evaluation and answer generation. |
| `SQL_HOST` | Yes | PostgreSQL host used by both the app and Drizzle Kit. Local default: `127.0.0.1`. |
| `SQL_DB_NAME` | Yes | PostgreSQL database name. |
| `SQL_USER` | Yes at runtime | PostgreSQL user used by the running app. |
| `SQL_PASSWORD` | Yes at runtime | Password for `SQL_USER`. |
| `SQL_ADMIN_USER` | For `db:push` | Database user used by Drizzle Kit. |
| `SQL_ADMIN_PASSWORD` | For `db:push` | Password for `SQL_ADMIN_USER`. |
| `SESSION_SECRET` | Required in production | Persistent HMAC key for local-account session tokens; at least 32 characters. |
| `PORT` | No | HTTP port. Defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` to serve `dist/`; otherwise Express uses Vite middleware. |
| `DISABLE_HMR` | No | Set to `true` to disable Vite HMR and file watching. |
| `APP_URL` | Hosting-dependent | Included for AI Studio hosting integrations. The app itself uses relative API URLs and does not read this variable directly. |

Keep the production `SESSION_SECRET` unchanged across restarts and instances. Changing it invalidates existing local-account sessions. Production startup rejects a missing secret, a secret shorter than 32 characters, or the example placeholder. In development, the server generates an ephemeral secret if none is supplied; local sessions then become invalid after a restart.

The `.env` file is ignored by Git. Do not put real credentials in `.env.example`, source files, or `firebase-applet-config.json`.

## Authentication setup

### Firebase

1. Create or select the Firebase project whose public web configuration is in `firebase-applet-config.json`.
2. In Firebase Authentication, enable the Google provider. Enable Email/Password too if Firebase should manage email accounts and password-reset emails.
3. Add `localhost` for local development and the deployed hostname to Firebase Authentication's authorized domains.
4. Configure Firebase Admin credentials for the server through Application Default Credentials or the hosting platform's service identity. The server uses the configured project ID to verify Firebase ID tokens.

The Firebase web configuration is public client configuration. Never put a Firebase Admin service-account key in the browser bundle or commit one to the repository.

### Local accounts

Phone accounts are always stored locally. Email accounts use Firebase when Email/Password authentication is enabled; if Firebase reports that the provider is disabled or unavailable, the interface falls back to the local account API. Local passwords are hashed with `scrypt`. Local phone numbers are normalized but are not verified by SMS.

The password-reset link uses Firebase's email reset flow. There is no local-account password-reset or account-deletion endpoint in this version.

## Database

The schema is defined in `src/db/schema.ts`:

| Table | Purpose |
| --- | --- |
| `users` | Firebase and local user IDs, email/phone, display name, provider, and local password hash. |
| `chat_messages` | User/assistant message text, topic, matched FAQ, clarity and confidence metadata, suggestions, and creation time. Rows cascade-delete when a user row is deleted. |
| `unanswered_questions` | Questions classified as out of scope, with topic, confidence, and top suggestion. The user reference becomes null if its user row is deleted. |

The PostgreSQL connection pool is configured in `src/db/index.ts` with a maximum of 10 connections and a 15-second connection timeout. Drizzle Kit currently sets `ssl: false`; a database provider that requires TLS needs corresponding configuration changes.

## Run and build

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Express with Vite middleware for local development. |
| `npm run build` | Build the frontend into `dist/`. |
| `npm start` | Start the Express server. Set `NODE_ENV=production` to serve the production frontend from `dist/`. |
| `npm run preview` | Preview the frontend build with Vite only; it does not provide the Express API. |
| `npm run lint` | Run `tsc --noEmit` for a TypeScript check. |
| `npm run db:push` | Synchronize the Drizzle schema with the configured PostgreSQL database. |
| `npm run clean` | Remove generated build files (the current script uses `rm -rf`, which is intended for Unix-like shells). |

For production, build first, set the required environment variables, set `NODE_ENV=production`, then run `npm start`. The server binds to `0.0.0.0` and uses the `PORT` environment variable when present.

## API reference

All endpoints are served from the same origin. Protected endpoints require:

```http
Authorization: Bearer <Firebase ID token or local session token>
```

API responses include `Cache-Control: no-store`. Request JSON is limited to 1 MB.

| Method and path | Auth | Request | Successful response |
| --- | --- | --- | --- |
| `POST /api/auth/signup` | No | `{ "mode": "email", "email": "...", "password": "...", "displayName": "..." }` or `{ "mode": "phone", "phone": "...", "password": "...", "displayName": "..." }` | `201` with `{ token, user }`. Passwords must be 8–128 characters; name is optional and limited to 80 characters. |
| `POST /api/auth/login` | No | Same mode-specific fields, without `displayName` | `200` with `{ token, user }`. |
| `GET /api/auth/me` | Yes | None | `{ user }` with the current account profile. |
| `GET /api/history` | Yes | None | `{ messages }`. The query returns up to 100 message rows ordered by ascending ID. |
| `DELETE /api/history` | Yes | None | `{ "ok": true }` after deleting that user's chat-message rows. |
| `POST /api/chat` | Yes | `{ "message": "...", "fastMode": true }` | `{ userMessage, assistantMessage }`. Message length is 1–1,000 characters. `fastMode` defaults to `true`. |

Authentication validation errors generally return `400`, duplicate sign-up returns `409`, invalid credentials/tokens return `401`, and rate limits return `429`. Chat processing can return `400`, `401`, `429`, `500`, or `502`, depending on validation, authentication, database, and Gemini outcomes. Error responses use an `{ "error": "..." }` shape.

## FAQ matching and AI responses

- The FAQ content and paraphrases are in `src/data/faqs.ts`.
- Before matching, the app lowercases text, expands common contractions, removes punctuation and stop words, lightly normalizes suffixes, and creates unigram/bigram terms.
- Each FAQ receives a TF-IDF vector. The top three cosine-similarity matches become candidate references.
- The `gemini-decision-1` evaluator classifies scope, topic, and clarity using the recent context and current question.
- Questions classified as out of scope receive a fixed response. In-scope questions are answered with the matched FAQ references and recent conversation context. The answer prompt asks Gemini to keep replies concise and avoid inventing unspecified policies or deadlines.
- Fast mode uses `gemini-3.1-flash-lite`; Standard mode uses `gemini-4-hydrogen`. Model access depends on the configured Gemini API and account.
- Normal AI answers require `GEMINI_API_KEY`. Simple greetings, thanks, and goodbyes use fixed replies but still require a working database to save messages.

## Data handling and privacy

- Chat messages and unanswered-question records are stored in PostgreSQL.
- The server sends the current question, up to four recent messages for intent evaluation, and up to ten alternating recent messages for answer generation to Gemini.
- The history endpoint returns up to 100 rows. The activity charts are computed in the browser from the messages returned for the signed-in account.
- `DELETE /api/history` clears `chat_messages` only. It does not clear `unanswered_questions`.
- The signed-out chart uses fixed illustrative sample data; it is not collected from or attributed to a visitor.
- There is no account deletion endpoint or local-account password-reset flow in this version.

## Security

- Protected API routes validate Firebase ID tokens with Firebase Admin or verify HMAC-signed local tokens.
- Local passwords are hashed with `scrypt`; local session tokens expire after 24 hours.
- Production requires a persistent `SESSION_SECRET` of at least 32 characters.
- Sign-up and login are limited to 15 attempts per IP per 15-minute window. Chat generation is limited to 30 requests per account per minute.
- The in-memory rate limits are bounded to 10,000 tracked keys per server process. They are not shared across multiple instances; use a shared rate-limit store when scaling horizontally.
- Express disables `X-Powered-By` and sets MIME-sniffing, anti-framing, referrer, and permissions headers.
- Keep Gemini keys, database passwords, service-account credentials, and `SESSION_SECRET` in the deployment secret store, not in Git.
- Use HTTPS in production and restrict database access to the application environment.

## Deployment

1. Provision PostgreSQL and create the database.
2. Configure the required environment variables and a persistent production `SESSION_SECRET`.
3. Configure the runtime identity for Firebase Admin token verification.
4. Install dependencies with `npm ci` and build with `npm run build`.
5. Apply the schema with `npm run db:push` from a trusted deployment or administration environment.
6. Set `NODE_ENV=production` and start with `npm start`.
7. Configure the platform's public port to match `PORT`, and authorize the deployed domain in Firebase Authentication.

The app serves both the production frontend and `/api` endpoints from Express. Do not deploy only the `vite preview` server if the app needs its API.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Production exits with a `SESSION_SECRET` error | Set a persistent random secret of at least 32 characters; replace the example placeholder. |
| Database connection errors | Check `SQL_HOST`, `SQL_DB_NAME`, runtime `SQL_USER`/`SQL_PASSWORD`, network access, and that PostgreSQL is running. |
| Drizzle Kit reports missing database settings | Set `SQL_HOST`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, and `SQL_ADMIN_PASSWORD`, then rerun `npm run db:push`. |
| Tables are missing | Create the database, then run `npm run db:push`. |
| Chat returns “Server Gemini API key is not configured” | Set `GEMINI_API_KEY` in the server environment and restart. |
| Gemini returns model or API errors | Confirm the API key is valid and that the configured Gemini models are available to the project. |
| Google sign-in is rejected | Check the Firebase project config, enable the Google provider, authorize the current hostname, and configure Firebase Admin credentials on the server. |
| Email sign-in does not use Firebase | Enable Firebase Email/Password authentication. If it is disabled, the UI may use the local-account fallback. |
| API requests return `401` after restart | Local tokens expire after 24 hours; if the secret changed or was ephemeral, sign in again. |

## Project structure

```text
src/
  components/       Login form and animated chat-insights charts
  data/faqs.ts      FAQ content, paraphrases, and TF-IDF matching
  db/               Drizzle schema, PostgreSQL connection, and data access
  lib/              Firebase clients and local password/session crypto
  middleware/       Firebase/local bearer-token verification
  App.tsx           Authenticated chat interface and API interactions
  main.tsx          React entry point
server.ts           Express API and Vite/production server
vite.config.ts      Vite, React, Tailwind, and asset handling
firebase-applet-config.json
.env.example        Environment variable template
```

