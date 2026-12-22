# 20-Day Task Breakdown and Commit Checkpoints

This breakdown makes the roadmap actionable one working day at a time. Each
day has two planned, meaningful commit scopes, usually separating the
functionality from tests/integration/docs. Keep both changes reviewable and
based on completed work; never create an empty commit just to meet the count.
The repository owner creates commits; no commits are created as part of this
plan.

| Day | First suggested commit | Second suggested commit |
| --- | --- | --- |
| 1 | `feat: bootstrap app and health endpoints` | `test: cover health checks and document local setup` |
| 2 | `feat: add database setup and initial migration` | `test: verify migration and database readiness` |
| 3 | `feat: implement authentication and role checks` | `test: cover registration login and access rules` |
| 4 | `feat: add product APIs and catalogue` | `test: cover product validation and access` |
| 5 | `feat: add inventory adjustments and stock history` | `test: cover stock invariants and availability` |
| 6 | `feat: reserve stock atomically` | `test: verify concurrent reservations cannot oversell` |
| 7 | `feat: expire and cancel reservations safely` | `test: cover expiry retries and stock release` |
| 8 | `feat: simulate payment outcomes` | `test: cover payment success failure and retries` |
| 9 | `feat: confirm orders and show order history` | `test: cover order ownership and state transitions` |
| 10 | `feat: make reservation and checkout requests idempotent` | `test: cover duplicate keys and request replay` |
| 11 | `feat: add authenticated catalogue UI` | `test: verify frontend auth and catalogue states` |
| 12 | `feat: add reservation and checkout UI` | `test: verify customer purchase flow and failures` |
| 13 | `feat: add admin inventory and monitoring views` | `test: verify admin-only UI and API actions` |
| 14 | `test: scaffold Maven Selenium TestNG suite` | `test: add browser smoke test and report output` |
| 15 | `test: add Selenium customer journey and browser coverage` | `test: add Postman API collection and responsive checks` |
| 16 | `test: add k6 normal-load scenario and thresholds` | `docs: record repeatable load baseline` |
| 17 | `test: add k6 stress spike and soak scenarios` | `docs: record performance runbook and report format` |
| 18 | `test: complete API integration and concurrency regression` | `docs: publish final test evidence and known limitations` |
| 19 | `build: containerize app and local dependencies` | `ci: build images and run automated checks` |
| 20 | `deploy: configure verified free-tier deployment` | `docs: publish release and HR evidence index` |

## Daily checklist

Use the matching row in [development-roadmap.md](./development-roadmap.md) as
the day's acceptance contract. Before marking a day done:

- [ ] Confirm only the current day's scope was implemented.
- [ ] Add/adjust focused automated tests for behavior changed that day.
- [ ] Run those tests and any relevant build/lint checks; record command,
  result, and environment.
- [ ] For frontend work, verify phone (390x844), tablet (768x1024), and
  laptop (1366x768) layouts, plus critical flows on Chrome, Firefox, and Edge.
  Record Safari/iOS or real-device testing as unverified if that environment
  is unavailable.
- [ ] For API work, run the focused Jest/Supertest suite and the relevant
  Postman collection (locally or with Newman); keep credentials in local-only
  environment files and never commit them.
- [ ] Review the diff for secrets, unrelated edits, and generated files.
- [ ] Save sanitized, useful reports/evidence under `reports/` when applicable.
- [ ] Write down blockers, failed checks, and unresolved limitations.
- [ ] Create the two planned meaningful commits yourself; do not create empty
  commits merely to meet a count. If the day's work does not support two real
  changes, document that instead of fabricating a commit.
- [ ] Continue only after the day's acceptance check passes or the owner
  explicitly agrees to carry a documented blocker forward.

## Test tool boundaries

- **Jest + Supertest:** backend unit and HTTP/API tests.
- **Selenium + TestNG + Maven:** Java-based browser automation in
  `automation/ui-tests/`; it drives the browser and verifies user flows.
- **Postman + Newman:** HTTP API workflow and contract checks in
  `tests/api/postman/`; complements, but does not replace, Jest/Supertest.
- **k6:** API load/performance scenarios in `tests/performance/`. Keep load,
  stress, spike, and soak runs separate so the report states which profile ran.

Do not use Selenium to generate load. Do not use a performance test against a
third-party or production system without explicit authorization and safe
limits. Choose and record concurrency, duration, and thresholds from a local
baseline and the available machine/staging capacity; do not claim a target
passed if no run was performed.

## HR-facing report layout

Create these folders as tests are introduced; do not add fake/sample results
as if they were real executions:

```text
reports/
  README.md
  selenium/
    <run-id>/
      summary.md
      testng-results.xml
      surefire-reports/
      screenshots/
  k6/
    <run-id>/
      summary.md
      summary.json
      raw-results.json
      run-metadata.md
  releases/
    <run-id>/
      release-summary.md
      deployment-and-smoke-check.md
      known-limitations.md
```

Each run summary should state the date, app revision, test command, target
environment, scenario, pass/fail counts, relevant latency percentiles/error
rate for k6, links to raw evidence, and any limitations. Sanitize URLs,
headers, logs, screenshots, and payloads before sharing. Never publish secrets,
personal/customer data, or unrestricted environment files.

## Completion gates

- **Feature gate:** acceptance behavior and focused tests pass; API contracts
  and UI behavior match the project requirements.
- **Race-safety gate:** under concurrent reservations, confirmed quantity
  cannot exceed available stock; duplicate/retried operations do not change
  stock or create duplicate orders.
- **Test gate:** Selenium/TestNG and k6 reports reflect actual runs and
  clearly identify failed thresholds; test tools are not substitutes for
  backend tests.
- **Release gate:** clean container build/start, health/smoke verification,
  documented free-tier constraints, and a sanitized report index are present.
- **Commit gate:** the owner reviews and creates the day's two meaningful
  commits; no automatic commit is part of this workflow.