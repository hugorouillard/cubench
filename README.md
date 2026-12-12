# Cubench

A web-based speedcubing timer inspired by [Monkeytype](https://monkeytype.com/).

csTimer is powerful, but getting the experience I wanted meant too much manual
setup and management. Cubench is my attempt to build that experience into the
starting point.

**[Try Cubench](https://cubench.hugorouillard.dev/)**

## Practice

The timer resumes your current session when you return in the same browser.
Guests and each signed-in account have separate sessions; signing in doesn’t
import guest solves. **Clear times** starts an empty session. For guests this
removes the solves; for accounts the solves remain in saved history.

![Practice page with a scramble, timer, and solve history](docs/timer.png)

## Track Progress

![Account page with personal bests, practice activity, and progression over time](docs/account.png)

## Development

Use Node.js 24.12+, pnpm, Python 3.12+, uv, and just. Copy `.env.example` to
`.env` and fill in the public web config for a **separate Firebase development
project**. Enable Email/Password to start; add `localhost` to Firebase's
Authorized domains. Then run:

```sh
just install
just dev
```

React, FastAPI, and SQLite run locally; only sign-in uses Firebase.
Email/password users can choose a username and save solves immediately. The
verification email confirms their recovery address; they can request another
from **sign-in methods** without interrupting practice.

If you have a pre-Firebase development database, set `CUBENCH_DB_PATH` in `.env`
to the absolute path of a new file. The app refuses the old schema rather than
wiping it.

Before the first `just check`, install the browser used by the tests:

```sh
pnpm --dir web exec playwright install --with-deps chromium
just check
```

Run `just --list` for the other development commands.

## Local Docker Compose

```sh
docker compose up -d --build --wait
```

Open http://localhost:8080. Compose reads the same Firebase settings from `.env`;
if you set `CUBENCH_DB_PATH` for Docker, use a path inside `/data`. `down -v`
deletes the SQLite volume.

## Production authentication

`ariandel-infra` owns production host configuration. Set up a Firebase web app:

1. In Firebase Authentication, enable **Email/Password**, **Google**, and
   **GitHub**. Keep the one-account-per-email setting and email-enumeration
   protection enabled. Set the minimum password length to 8 if configuring a
   password policy.
2. Add the deployed Cubench hostname under **Authorized domains**. Create a
   GitHub OAuth App with the callback URL shown by Firebase (normally
   `https://<project-id>.firebaseapp.com/__/auth/handler`). Put the GitHub OAuth
   client ID and secret **in Firebase**, not in this repo or on the Cubench host.
3. Create `.env` next to the deployed `compose.yaml` with the public
   config from the Firebase web app. The API serves that config to the browser
   at runtime, so the web image doesn’t need rebuilding for a different project.

   ```dotenv
   CUBENCH_FIREBASE_PROJECT_ID=your-project-id
   CUBENCH_FIREBASE_API_KEY=your-public-web-api-key
   # Optional; by default: <project-id>.firebaseapp.com
   # CUBENCH_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
   # One-time cutover from the old username/password schema: use a new file.
   CUBENCH_DB_PATH=/data/cubench-firebase.db
   ```

No service-account JSON is needed: the API verifies Firebase ID tokens with
Google’s public keys. Firebase owns browser sign-in, and Cubench keeps profiles
and solves in SQLite. Sign-out clears Firebase's browser session; already issued
ID tokens expire normally (within an hour).

Keep the old database untouched for the cutover. The new path must stay fixed
on subsequent deploys. Before declaring the rollout done, test verification and
password reset with real email, open both social providers on the HTTPS domain,
and confirm that linking a second method opens the same solve history. Automated
tests stub Firebase and do not require a Firebase project.
