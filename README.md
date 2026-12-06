# CodeAlpha FAQ Chatbot

A responsive chatbot for questions about the CodeAlpha AI internship. The app combines a React and TypeScript interface, an Express API, Gemini answer generation, Firebase Authentication, and PostgreSQL chat history.

The signed-out screen includes clearly labeled sample analytics alongside the sign-in form on wider screens and below it on small screens, so the animated charts can be previewed without an account. Signed-in users see an animated seven-day message trend graph and topic breakdown based only on their own saved chat history. The sign-in screen has a softly moving background accent. Motion effects respect the operating system's reduced-motion preference.

## Features

- Sign in with Google or email through Firebase Authentication. Email and phone local-account flows are also available.
- Ask CodeAlpha internship and LinkedIn requirement questions, browse sample questions, and clear saved history.
- Preview sample activity graphs before sign-in, then see account-specific activity in the sample-questions sidebar after sign-in.
- Use a Gemini model to evaluate questions and draft answers grounded in the FAQ data.

## Requirements

- Node.js 20.19+ or 22.12+
- npm (or Bun)
- PostgreSQL
- A Gemini API key
- Firebase Authentication configured for the project in `firebase-applet-config.json`

## Local setup

1. Copy `.env.example` to `.env` and set the required values below.
2. Install dependencies with `npm install` or `bun install`.
3. Create/update the database tables with `npm run db:push`.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API access for question evaluation and answer generation. |
| `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` | PostgreSQL connection used by the running app. |
| `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` | Database credentials used by Drizzle Kit for `db:push`. |
| `SESSION_SECRET` | Persistent signing key for local email/phone sessions. Use a random value of at least 32 characters. |
| `APP_URL` | Public app URL used by the hosting environment. |

Generate a local secret with `openssl rand -hex 32`. Keep the same value across production restarts and instances; changing it invalidates local-account sessions. Production startup fails when the secret is missing, too short, or still set to the example placeholder.

## Production

Build the frontend with `npm run build`, then run `npm start` with `NODE_ENV=production`. The Express server serves the built frontend and API on the configured `PORT`. `tsx` is a production dependency so the TypeScript server entry point works after production-only dependency installation.

Configure all required environment variables in the hosting platform. For Google sign-in, enable the Google provider in Firebase Authentication and add the deployed hostname to Firebase's authorized domains. Configure the hosting service identity with Firebase Admin credentials through Application Default Credentials; do not place Admin credentials in the frontend or commit them.

## Security notes

- The API requires a Firebase ID token or a signed local session token for chat and history routes.
- Local passwords are stored as `scrypt` hashes; local session tokens are HMAC-signed and expire after 24 hours.
- Authentication requests have an in-memory per-IP rate limit, and chat generation is limited to 30 messages per account per minute. These limits are bounded to 10,000 tracked keys per process; deployments with multiple server instances should use a shared rate-limit store for consistent enforcement.
- API responses are marked `no-store`; baseline anti-framing, MIME-sniffing, referrer, and permissions headers are set by Express.
- The Firebase web config contains public client settings. Never add service-account keys, database passwords, Gemini keys, or `SESSION_SECRET` to tracked files.
- Chat history is persisted in PostgreSQL and sent to Gemini to generate answers. The activity graphs are derived from that account's loaded chat history.

## Useful commands

- `npm run dev` — run the app locally with Vite middleware.
- `npm run build` — build the production frontend.
- `npm start` — serve the production build and API.
- `npm run lint` — run the TypeScript compiler without emitting files.
- `npm run db:push` — apply the Drizzle schema to the configured PostgreSQL database.
