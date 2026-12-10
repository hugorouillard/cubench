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

From the repository root, with Node.js 24+, pnpm, Python 3.12+, uv, and just:

```sh
cp .env.example .env
just install
just dev
```

Development mode seeds `cubench_dev` / `dev-password` with sample solves.
Sign in at `/login` to see a populated dashboard.

Before the first `just check`, install the browser used by the tests:

```sh
pnpm --dir web exec playwright install --with-deps chromium
just check
```

Run `just --list` for the other development commands.

## Local Docker Compose

```sh
docker compose -f compose.yaml -f compose.local.yaml up -d --build --wait
```

Open http://localhost:8080 and create an account. The override is for local HTTP
only; `down -v` deletes the database volume. `ariandel-infra` owns production
host configuration.
