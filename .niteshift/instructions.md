# Niteshift instructions

## Supervised services

Grafana runs as two services that Niteshift starts for you:

- `frontend` — webpack in watch mode. It rebuilds `public/build`, which the server serves.
- `grafana` — the Go server on port 3000, rebuilt and restarted by air after backend changes.

Read `ns services logs <name>` instead of starting a second copy of either process, and wait for the
rebuild that follows an edit before judging how the app behaves.

## Verification

- Exercise every changed user flow in the running app at `http://localhost:3000`, signed in as
  `admin` / `admin`, before reporting a task complete. Tests, typechecks, and lint do not replace
  this. The public preview asks for the same credentials when it has no injected session.
- Attach screenshots of user-visible changes to the pull request.
- Run the tests covering the code you changed. Jest defaults to watch mode in this repository, so
  pass `--watchAll=false` when running it unattended.

## Delivery

Leave pull requests in draft until a human has reviewed them.
