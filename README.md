# Race-Safe Inventory & Reservation Engine

A production-oriented inventory reservation
backend designed to prevent overselling
under concurrent requests.

## Problem

Multiple users may request the last available
product simultaneously.

## Solution

- PostgreSQL transactions
- Row-level locking
- Atomic inventory updates
- Temporary stock reservations
- Idempotency keys
- Redis caching
- BullMQ background workers
- Automated testing and load testing

## Technology Stack

- Node.js
- Express.js
- PostgreSQL
- Redis
- BullMQ
- React
- Docker
- Jest
- Supertest
- k6

## Project Status

Currently under development.

## Development Duration

20 working days (4 weeks). Follow the day-by-day plan in
[`docs/13-project-management/development-roadmap.md`](docs/13-project-management/development-roadmap.md)
and [`docs/13-project-management/task-breakdown.md`](docs/13-project-management/task-breakdown.md).

## Backend quick start

Start the local PostgreSQL and Redis services from the repository root:

```powershell
docker compose -f infrastructure/docker/docker-compose.dev.yml up -d
```

Then, from the `backend` directory, install dependencies, apply the database
migrations, and start the API:

```powershell
npm install
npm run db:migrate
npm run dev
```

The local configuration is documented in `backend/.env.example`. The liveness
endpoint is `http://localhost:3000/health/live`; readiness is
`http://localhost:3000/health/ready` and requires PostgreSQL and Redis to be
available. Stop the local services with
`docker compose -f infrastructure/docker/docker-compose.dev.yml down`.

## Frontend catalogue

With the backend and its database running, start the React catalogue from the
`frontend` directory:

```powershell
npm install
npm run dev
```

The catalogue reads active products from `http://localhost:3000/api/products`.
Set `VITE_API_BASE_URL` to a different API base URL when needed.

## Authentication API

- `POST /api/auth/register` creates a customer account.
- `POST /api/auth/login` returns a one-hour JWT and the user's public profile.
- `GET /api/auth/me` returns the identity and role from a valid bearer token.
- `POST /api/auth/admins` creates an administrator and requires an existing
  administrator's bearer token.

For initial setup, create a customer account and have a trusted database
operator promote that account to `admin`; public registration never accepts a
role. Subsequent administrator accounts can then be created through the
protected endpoint. Send tokens as `Authorization: Bearer <token>`. Set
`JWT_SECRET` to a unique secret of at least 32 characters in production; the
development default is rejected when `NODE_ENV=production`.