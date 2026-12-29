# Canteen Queue

A token-based queue management application for Banyan Court Canteen. Students can take a token using their phones and track their queue position. Staff can call the next token.

## Features

- Digital token generation and tracking.
- Queue position and waiting-time estimation.
- Staff-controlled next-token functionality.
- PostgreSQL database persistence.
- Docker containerisation.
- Docker Compose multi-container deployment.
- Application health and readiness endpoints.
- Prometheus-compatible metrics endpoint.
- Automated tests and GitHub Actions CI.

## Technology Stack

- Node.js 26
- JavaScript (ES Modules)
- PostgreSQL 18
- Docker
- Docker Compose
- Git and GitHub Actions

## Architecture

The application runs using two primary services:

1. **App:** Node.js application exposed on port 8080.
2. **Database:** PostgreSQL database with persistent Docker volume storage.

An optional Adminer service is available through the Docker Compose `tools` profile.

## Prerequisites

Install the following:

- Docker Desktop
- Docker Compose
- Git

## Environment Configuration

Clone the repository:

```bash
git clone https://github.com/yokeshvenkadachalam/canteen-queue.git
cd canteen-queue
```

Create the environment file:

**PowerShell:**

```powershell
Copy-Item .env.example .env
notepad .env
```

Update the environment variables with your own values:

```env
POSTGRES_USER=canteen
POSTGRES_PASSWORD=YourSecurePassword123
POSTGRES_DB=canteen
STAFF_KEY=YourSecureStaffKey123
```

Use letters and numbers in the PostgreSQL password because the password is included in the database connection URL.

Never commit `.env` to GitHub.

## Run with Docker Compose

Build and start the application and database with one command:

```bash
docker compose up --build -d
```

Check running containers:

```bash
docker compose ps
```

Open the application:

http://localhost:8080

## Health Checks

Application health:

```bash
curl http://localhost:8080/healthz
```

Application and database readiness:

```bash
curl http://localhost:8080/readyz
```

Queue status:

```bash
curl http://localhost:8080/api/queue
```

Metrics:

```bash
curl http://localhost:8080/metrics
```

## PostgreSQL Persistence Verification

The application stores queue tokens in PostgreSQL.

The persistence test verifies that an existing token remains available after restarting the application container.

Create and remember a test token:

```bash
node tools/smoke-check.mjs http://localhost:8080 --write --remember ./task3-persistence-proof.json --expect-store postgres --wait 30
```

Restart the application:

```bash
docker compose restart app
```

Verify the remembered token:

```bash
node tools/smoke-check.mjs http://localhost:8080 --check-remembered ./task3-persistence-proof.json --expect-store postgres --wait 30
```

The persistence test successfully verified that token T002 remained available after the application restart.

## Run Tests

Install dependencies:

```bash
npm ci
```

Run automated tests:

```bash
npm test
```

The project currently passes 37 automated tests.

## Optional Database Administration

Start Adminer:

```bash
docker compose --profile tools up -d
```

Open:

http://localhost:8081

Use the following connection details:

- System: PostgreSQL
- Server: db
- Username: Value of POSTGRES_USER
- Password: Value of POSTGRES_PASSWORD
- Database: Value of POSTGRES_DB

## Stop the Application

Stop containers without deleting database data:

```bash
docker compose down
```

To stop containers and remove the PostgreSQL volume, use:

```bash
docker compose down -v
```

**Warning:** The second command permanently deletes the database volume and stored queue data.

## Project Structure

```text
canteen-queue/
├── .github/
│   └── workflows/
├── public/
├── src/
│   ├── config.mjs
│   ├── server.mjs
│   └── store-postgres.mjs
├── test/
├── tools/
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── compose.yaml
├── package.json
├── package-lock.json
├── CONTRIBUTING.md
└── README.md
```

## How We Work

Contributors should create a separate branch for each change.

- Create descriptive branch names.
- Make focused commits.
- Push changes to GitHub.
- Open pull requests targeting `main`.
- Review changes before merging.
- Follow branch protection rules.

See [CONTRIBUTING.md](CONTRIBUTING.md).

## CI Pipeline

GitHub Actions runs automated checks for code changes through the repository's CI workflow.

## Project Status

EdVyro DevOps Internship – Task 3: Containerise the Application.

Docker, Docker Compose, PostgreSQL integration, automated tests and application persistence verification have been implemented and tested.

## Author

**Yokesh V**

GitHub: https://github.com/yokeshvenkadachalam

LinkedIn: https://www.linkedin.com/in/yokeshvenkadachalam/