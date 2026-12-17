# Essentials — project notes for Claude

Load the ev-primer skill before writing code; use ev-designer for any UI work.

## Real data, current code (read before building UI)

Volunteers and designers: build on live public data, never on invented data. Invented data in a
component becomes rework for whoever merges the PR.

- **`npm run dev` with no `.env` reads the live public API** through the dev server's `/api` proxy
  (`vite.config.js`). No keys are needed. Leave `VITE_API_URL` unset: an absolute value skips the proxy and the browser blocks the calls.
- **Fetch through the existing helpers in `src/lib/` (`api.jsx`, `auth.js`).** Never type real-looking names, numbers, dates, quotes or IDs into a
  component, not even as placeholders. Interface copy is fine.
- **If a request fails, say so and stop.** Report the URL and status. Do not swap in invented data.
- **Data the API does not serve yet** goes in one module under `src/mocks/`, shaped like the
  response, starting with `// Stands in for: GET /api/<route> — not yet served by the API`. List it
  in the PR under "Data this needs from the API".
- **Locally you are signed out.** A failed or 401 `/api/auth/session` call in the console is expected.
  Account and user data is off-limits for design work; mock signed-in states under `src/mocks/`.
- **Start from current `main`:** `git fetch origin && git switch -c <branch> origin/main`. Use
  `@empoweredvote/ev-ui` components instead of copying or restyling them.
- **Standalone HTML prototypes** cannot call the API from the page. Fetch real records first
  (`curl https://accounts-api.empowered.vote/api/...`), embed them, and note the date fetched.

The `ev-designer` skill in EmpoweredVote/ev-ui (`plugins/ev-designer/`) has the index of public
routes with sample responses.

## Browser journeys (`e2e/`)

Journeys in `e2e/` test what users do (search an address, open a profile, go back, browse a place,
arrive from Compass). They run in CI on every PR and push to `main`, against that commit's build
talking to the live API. If your change alters a journey on purpose, update its test in the same PR.
Run `npm run e2e` locally (first time: `npx playwright install chromium`).

## Render settings live in ev-infra

This repo's Render services (`essentials-frontend`) are managed by the Render Blueprint in
[`EmpoweredVote/ev-infra`](https://github.com/EmpoweredVote/ev-infra) (`render.yaml`).

- Build and start commands, rewrites, headers, custom domains, plans, cron
  schedules and build filters change **only through a PR to ev-infra**. Render
  syncs its `main` branch automatically.
- A setting changed in the Render dashboard is **undone on the next sync**.
- Env var **values** are the exception: set them in the Render dashboard. Add a
  new variable's name to ev-infra (with `sync: false`) so the record stays complete.
- Do not add a `render.yaml` to this repo. Render does not read it.
