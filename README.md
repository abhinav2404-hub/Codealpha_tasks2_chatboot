<div align="center">

# CodeAlpha FAQ Bot

### Clear answers for the CodeAlpha AI internship

An AI-assisted FAQ chatbot that helps interns find practical guidance on projects, GitHub submissions, certificates, and LinkedIn requirements.

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/API-Express-111827?logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/Data-PostgreSQL-4169e1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)

</div>

## See it in action

<table>
  <tr>
    <td width="50%"><img src="docs/images/faq-bot-sign-in.png" alt="CodeAlpha FAQ Bot sign-in screen" width="100%"></td>
    <td width="50%"><img src="docs/images/faq-bot-chat.png" alt="CodeAlpha FAQ Bot answering an internship question" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><b>1. Sign in</b><br>Choose email, phone, or Google authentication.</td>
    <td align="center"><b>2. Ask a question</b><br>Pick a sample question or type your own.</td>
  </tr>
</table>

## What it does

- Answers questions about internship tasks, submissions, certificates, and LinkedIn requirements.
- Finds the closest FAQ entries and uses Gemini to assess the question and write a concise, grounded response.
- Offers sample questions, follow-up suggestions, and Fast or Standard response modes.
- Supports Firebase Google and email sign-in, plus local email or phone accounts.
- Saves conversations in PostgreSQL and shows activity and topic charts.
- Adapts to mobile screens and respects reduced-motion preferences.

## Chat insights

The app includes an animated seven-day activity graph and topic bars. Signed-in charts summarize the messages loaded for the current account; the sign-in screen uses clearly labeled illustrative sample data.

<p align="center"><img src="docs/images/activity-graph.svg" alt="Animated illustrative activity and topic graph" width="760"></p>
## How an answer is made

```mermaid
flowchart LR
    A[Intern asks a question] --> B[Express API verifies session]
    B --> C[FAQ matcher ranks likely answers]
    C --> D[Gemini checks scope and drafts a grounded reply]
    D --> E[Save conversation in PostgreSQL]
    E --> F[Show answer and topic insights]
```

FAQ similarity uses normalized words, unigram and bigram terms, TF-IDF weighting, and cosine similarity. The top matches are provided as references for the answer. Out-of-scope questions receive a clear response and suggested related questions when available. Greetings and thanks use fixed replies.

## Technology

| Part | Tools |
| --- | --- |
| Web app | React, TypeScript, Vite, Tailwind CSS, Motion, Lucide |
| API | Node.js, Express, TypeScript |
| AI | Google GenAI SDK and Gemini |
| Sign-in | Firebase Authentication; local accounts use scrypt password hashing and signed sessions |
| Storage | PostgreSQL, Drizzle ORM |

## Run locally

### You’ll need

- Node.js **20.19+** or **22.12+**
- PostgreSQL
- A Gemini API key
- A Firebase project for Google sign-in (and Firebase email sign-in, if desired)

### Setup

1. Clone the repository and enter the project:

   ```sh
   git clone https://github.com/abhinav2404-hub/Codealpha_tasks2_chatboot.git
   cd Codealpha_tasks2_chatboot
   ```

2. Create your environment file:

   ```sh
   cp .env.example .env
   ```

   On PowerShell, use `Copy-Item .env.example .env`.

3. Set the values described below. Generate a local session secret with:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Create the PostgreSQL database named by `SQL_DB_NAME`, then install dependencies and apply the schema:

   ```sh
   npm ci
   npm run db:push
   ```

5. Start the app and open [http://localhost:3000](http://localhost:3000):

   ```sh
   npm run dev
   ```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI answers | Gemini access for question evaluation and answer generation. |
| `VITE_FIREBASE_API_KEY` | For Firebase sign-in | Firebase web API key read at build time and included in the browser bundle. Restrict it to your app domains and required APIs in Google Cloud; it is public client configuration, not a server secret. |
| `SQL_HOST` | Yes | PostgreSQL host; local default is `127.0.0.1`. |
| `SQL_DB_NAME` | Yes | Database name. |
| `SQL_USER`, `SQL_PASSWORD` | Yes at runtime | App database credentials. |
| `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` | For `db:push` | Credentials Drizzle Kit uses to update the schema. |
| `SESSION_SECRET` | Production | Persistent random secret of at least 32 characters for local-account sessions. |
| `PORT` | No | HTTP port; defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` to serve the built frontend. |
| `DISABLE_HMR` | No | Set to `true` to disable Vite hot reload and file watching. |

Keep server credentials in `.env` or your hosting provider’s secret store. Set `VITE_FIREBASE_API_KEY` in the local `.env` before starting or building. It is public in the browser bundle, so restrict its allowed domains and APIs in Google Cloud; do not commit its value.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API and Vite development server. |
| `npm run build` | Build the frontend into `dist/`. |
| `npm start` | Start Express; use with `NODE_ENV=production` after building. |
| `npm run lint` | Run the TypeScript check (`tsc --noEmit`). |
| `npm run db:push` | Apply the Drizzle schema to the configured database. |
| `npm run preview` | Preview the frontend build only; it does not serve the API. |

## Data and privacy notes

- Chat messages are stored in PostgreSQL. The history endpoint returns up to 100 messages for the signed-in account.
- The activity chart uses messages loaded for that account. Before sign-in, the chart uses illustrative sample data.
- Clearing chat deletes that account’s chat messages; unanswered-question analytics are stored separately.
- Questions and recent conversation context are sent to Gemini to generate answers.
- Local phone accounts use password sign-in; the app does not send SMS verification codes.
- Firebase password reset applies to Firebase email accounts. Local-account password reset and account deletion are not available in this version.

## API at a glance

Protected routes use `Authorization: Bearer <token>`. Firebase ID tokens and local session tokens are supported.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create a local email or phone account. |
| `POST` | `/api/auth/login` | Sign in to a local account. |
| `GET` | `/api/auth/me` | Return the signed-in account profile. |
| `GET` | `/api/history` | Load saved chat messages. |
| `DELETE` | `/api/history` | Clear saved chat messages. |
| `POST` | `/api/chat` | Match a question and generate a response. |

## Project layout

```text
src/
  components/   Login form and animated chat insight charts
  data/         FAQ content and matching logic
  db/           PostgreSQL connection, schema, and queries
  lib/          Firebase clients and local session utilities
  middleware/   Authentication checks
  App.tsx       Chat interface and API interactions
server.ts       Express API and development/production server
.env.example   Environment variable template
```

## Troubleshooting

| Issue | Try this |
| --- | --- |
| Database connection fails | Check PostgreSQL is running and verify the host, database, and app credentials. |
| Tables are missing | Create the database, then run `npm run db:push`. |
| Chat says the Gemini key is missing | Set `GEMINI_API_KEY` in the server environment and restart. |
| Google sign-in fails | Enable Google in Firebase Authentication and authorize your current domain. |
| Production rejects the session secret | Set a persistent random `SESSION_SECRET` with at least 32 characters. |
| API is unavailable in preview | Run `npm run dev`, or build and start the Express server with `NODE_ENV=production`. |

## Internship task

Built as a CodeAlpha AI internship FAQ chatbot project. Answers are based on the FAQ content in this repository; confirm time-sensitive or official requirements with CodeAlpha.


