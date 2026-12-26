# 20-Day Development Roadmap

## Goal

Build and verify the Race-Safe Inventory & Reservation Engine in 20 working
days. Complete only the current day's scope, review it, run its checks, and
then move to the next day. This is a working-day plan, not a request to
implement all 20 days in one session.

The current repository is a Node.js/Express, PostgreSQL, Redis, React, Jest,
and k6 starter. Several source files, migrations, tests, and Dockerfiles are
empty. Keep the application in this stack. Use Java, Selenium, TestNG, and
Maven only for a separate browser-automation project; do not rewrite the
application backend in Java to use those test tools.

## Progress

- **Day 1 — implementation and verification complete; owner commits pending.**
  Health/configuration tests pass (6 tests). The API boots, liveness returns
  `200`, and readiness returns `503` while PostgreSQL and Redis are unavailable;
  local dependency setup is Day 2. No commits were created.
- **Day 2 — implementation and verification complete; owner commits pending.**
  PostgreSQL and Redis start locally with Docker Compose. The initial schema
  migration applied successfully to a clean PostgreSQL 16 database and a
  second run correctly made no changes. The readiness test confirms a failed
  PostgreSQL check returns `503` with the database marked unavailable. All
  backend tests pass (9 tests); no commits were created.
- **Day 3 — implementation and verification complete; owner commits pending.**
  Customer registration, administrator-protected registration, password
  hashing, JWT login, and role authorization are implemented. Focused
  authentication and the complete backend suite pass (14 tests); production
  configuration rejects the local JWT secret. Initial administrator
  provisioning is an operator-only database action. No commits were created.
- **Day 4 — implementation complete; live database verification pending.**
  Product listing/detail, administrator-only create/update/disable APIs, atomic
  product plus inventory creation, validation, and a responsive searchable
  catalogue are implemented. Backend tests pass; frontend build and lint pass;
  the catalogue was checked at phone, tablet, and laptop widths using a
  controlled API response. PostgreSQL-backed migration/API verification is
  pending because the local Docker Engine is unavailable. No commits were
  created.
- **Day 5 — implementation complete; live database verification pending.**
  Administrator stock reads/adjustments and paginated movement history are
  implemented. Adjustments lock the inventory row, preserve reserved stock,
  and write inventory plus immutable movement history in one transaction.
  Focused and full backend tests pass. Migration `002_stock_movements.sql`
  could not be applied locally because the Docker Engine is unavailable. No
  commits were created.

## Daily milestones

| Day | Daily functionality / deliverable | Acceptance check |
| --- | --- | --- |
| 1 | Bootstrap local development, configuration validation, Express app, structured errors/logging, and liveness/readiness health endpoints. | App starts from documented commands; health endpoints distinguish app and dependency readiness; no secrets are committed. |
| 2 | PostgreSQL connection, first versioned schema/migration, and local PostgreSQL/Redis development services. | A clean database can be migrated; app reports a clear readiness failure if PostgreSQL is unavailable. |
| 3 | Customer/admin registration and login, password hashing, JWT authentication, and role authorization. | Valid login works; invalid credentials and unauthorized role access are rejected; focused tests pass. |
| 4 | Product create/read/update/disable APIs and a basic browsable product catalogue. | Admin-only writes work; customers can view active products; request validation and API tests pass. |
| 5 | Inventory adjustment and stock movement history, with a trustworthy available-stock calculation. | Invalid or negative adjustments are rejected; persisted stock and availability agree after each operation. |
| 6 | Reservation creation using a database transaction, row-level locking or an equivalent atomic conditional update, and the no-overselling invariant. | Concurrent requests for limited stock never confirm more units than exist; stock never becomes negative. |
| 7 | Reservation cancellation and expiry using the Redis/BullMQ worker path, with safe stock release. | Cancellation/expiry release stock once only; expired reservations cannot be confirmed; worker restart/retry is covered. |
| 8 | Payment simulation for successful and failed outcomes, connected to reservation and stock release rules. | A failed payment releases the reservation once; repeated processing cannot charge/confirm twice. No real payment gateway is added. |
| 9 | Order confirmation and customer order history. | Only valid, paid reservations create orders; customers cannot read another customer's orders. |
| 10 | Idempotency for stock-changing and payment/order requests, including duplicate and retry handling. | Repeating a request with the same key returns the original outcome without duplicating reservations, stock movements, or orders. |
| 11 | Responsive frontend authentication and catalogue/product detail flows wired to the API. | Sign-in, sign-out, loading, empty, and API-error states work; layouts remain usable at phone, tablet, and laptop viewports. |
| 12 | Responsive frontend reservation, checkout/payment simulation, and order confirmation/history flows. | A customer can complete the supported happy path at phone, tablet, and laptop viewports; unavailable stock and failed payment are clearly handled. |
| 13 | Responsive admin product/inventory management and a reservation/order monitoring view. | Admin-only views/actions are protected in both UI and API; changes are reflected in the catalogue/stock and admin screens remain usable at all target viewports. |
| 14 | Create a separate `automation/ui-tests` Java project using Maven, Selenium, and TestNG; add browser setup and a health/smoke test. | `mvn test` launches the chosen local browser/app, reports failures, and writes machine-readable test results. |
| 15 | Add Selenium/TestNG end-to-end scenarios for sign-in, product browsing, reservation, and order confirmation; verify browser compatibility and responsive layouts; add a Postman collection runnable with Newman for API workflows. | Critical browser flows pass on supported desktop browsers; phone/tablet/laptop layouts are checked; Postman/Newman happy and error paths pass; unsupported browsers or device environments are reported as unverified, not passed. |
| 16 | Add k6 normal-load test, baseline measurements, and explicit response/error thresholds. | Run completes against the local test environment; summary records throughput, latency percentiles, errors, scenario, and environment. |
| 17 | Add separate k6 stress, spike, and soak scenarios (the requested “spoke” test is treated as soak); document safe limits and recovery checks. | Scenarios are repeatable and report threshold breaches; run against local/staging only, never an unapproved shared/production target. |
| 18 | Complete API/integration/concurrency regression, failure/recovery checks, responsive and cross-browser regression, security-sensitive checks, and the final test/report index. | Jest/Supertest, Postman/Newman, browser, and viewport suites pass; race-safety and retry invariants are rechecked; remaining defects and environment limitations are recorded. |
| 19 | Finish backend/frontend Docker images, Docker Compose for the app and dependencies, health checks, and CI build/test workflow. | Clean image builds and a fresh Compose startup pass health and smoke checks; documented shutdown/data handling works. |
| 20 | Deploy to a provider whose free-tier terms are verified on that day; run post-deploy smoke checks and assemble the HR-facing release/report package. | Public URL (if the selected free tier permits it), deployment steps, test evidence, known limits, and report links are documented; no paid resources are created without approval. |

## Daily working agreement

1. Start with the day's acceptance check and confirm the previous day's work
   is usable.
2. Implement one cohesive, reviewable increment. Add focused tests with the
   behavior they cover; do not defer all tests until the end.
3. Run the relevant checks, inspect the diff, and record results/known issues.
4. Plan two meaningful commits per day, as described in
   [task-breakdown.md](./task-breakdown.md), typically separating the feature
   from its tests/integration/docs. The developer owns and creates those
   commits. The assistant must not run `git commit`.
5. Do not start the next day's scope until the current day's acceptance check
   is met or a blocker is written down and agreed.

## Testing and report locations

- Node API/unit/integration tests: `backend/tests/` using Jest and Supertest.
- Browser automation: `automation/ui-tests/` using Maven, Selenium, and
  TestNG. Selenium is for browser flows, not load generation.
- API workflow collection: `tests/api/postman/`, executable in Postman and
  through Newman. Keep secrets in local Postman environments, not checked-in
  collection files. Jest/Supertest remains the backend regression suite.
- Responsive checks: verify core customer and admin flows at phone
  (390x844), tablet (768x1024), and laptop (1366x768) viewports. Check that
  navigation, forms, product cards, status messages, and admin tables remain
  usable without unintended horizontal scrolling.
- Browser compatibility: exercise critical flows on current Chrome, Firefox,
  and Edge desktop releases. Test mobile/tablet responsive viewports, and
  explicitly report Safari/iOS or real-device coverage as unverified when the
  required browser/device environment is unavailable.
- Load, stress, spike, and soak: `tests/performance/` using k6 against an
  explicitly approved local/staging URL.
- HR-friendly, sanitized evidence: `reports/README.md`,
  `reports/selenium/<run-id>/`, `reports/k6/<run-id>/`, and
  `reports/releases/<run-id>/`. Keep run metadata and a readable summary with
  each report. Never include `.env` files, tokens, passwords, or customer data.

Free hosting availability, resource limits, sleep behavior, and database
retention can change. Verify provider terms at deployment time. If no
appropriate free managed option is available, deliver a reproducible local
Docker deployment and document the limitation rather than silently incurring
costs.