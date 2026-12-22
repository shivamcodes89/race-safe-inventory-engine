# Health checks

The API exposes separate liveness and readiness endpoints:

- `GET /health/live` returns `200` while the Node.js process can serve requests.
  It does not call PostgreSQL or Redis, so a dependency outage does not cause
  an orchestrator to repeatedly restart a healthy process.
- `GET /health/ready` checks PostgreSQL and Redis. It returns `200` only when
  both checks succeed; otherwise it returns `503` and marks the unavailable
  dependency without exposing connection details.

The default local endpoints are PostgreSQL on `localhost:5432` and Redis on
`localhost:6379`. Start both with
`docker compose -f infrastructure/docker/docker-compose.dev.yml up -d` from
the repository root. They can be overridden with `DATABASE_URL` and
`REDIS_URL`. Values in `backend/.env.example` are for local development only.
Never commit real credentials.

Start the API from the `backend` directory with `npm run dev` (development)
or `npm start`. Check liveness at `http://localhost:3000/health/live` and
readiness at `http://localhost:3000/health/ready`. Readiness remains `503` until the dependencies are available, and identifies an
unavailable PostgreSQL service as `checks.database: "unavailable"` without
exposing connection details.

Apply pending PostgreSQL schema migrations from the `backend` directory with
`npm run db:migrate`. Applied migration versions are recorded in
`schema_migrations`; each migration runs transactionally.

The Compose credentials are for local development only, and the database and
Redis ports bind to the local machine interface.