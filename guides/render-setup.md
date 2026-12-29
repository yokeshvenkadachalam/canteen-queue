# Render Deployment Setup

This project deploys a prebuilt Docker image from GitHub Container Registry (GHCR) to Render.

GitHub Actions builds the image once and deploys the same commit-specific image to staging and production.

## Architecture

- GitHub Actions: lint, test, build and push the Docker image.
- GitHub Container Registry: stores versioned Docker images.
- Render staging: runs the staging application.
- Render production: runs the production application.
- PostgreSQL: stores queue tokens persistently.

Staging and production must use separate PostgreSQL databases.

## 1. Publish the initial image

Before creating the Render image-backed services, ensure that the repository has an image in GHCR.

The expected image repository is:

`ghcr.io/yokeshvenkadachalam/canteen-queue`

The GitHub Actions delivery workflow publishes:
- `main`
- `sha-<short-commit-sha>`

For an initial bootstrap, build and push an image to GHCR using Docker and a GitHub Personal Access Token with package write permission.

Do not put the token in source files or commit it.

## 2. Configure GHCR access in Render

If the GHCR package is private:

1. Create a GitHub Personal Access Token with `read:packages`.
2. Open Render Dashboard.
3. Open Workspace Settings.
4. Find Container Registry Credentials.
5. Add a credential for GitHub Container Registry.
6. Enter your GitHub username and token.
7. Save the credential.

If the GHCR package is public, a registry credential is not required.

## 3. Create the staging PostgreSQL database

1. Open the Render Dashboard.
2. Create a PostgreSQL database.
3. Give it a clear staging name.
4. Select a suitable region.
5. Wait until the database is available.
6. Copy its Internal Database URL.

Keep this URL private.

## 4. Create the production PostgreSQL database

Repeat the database creation process for production.

Use a separate database from staging.

Do not configure staging to use the production database.

## 5. Create the staging web service

1. In Render, select New.
2. Select Web Service.
3. Choose Existing Image.
4. Enter:

   `ghcr.io/yokeshvenkadachalam/canteen-queue:main`

5. Select the GHCR credential if the package is private.
6. Connect the image.
7. Choose a service name such as `canteen-queue-staging`.
8. Select the appropriate region and plan.
9. Configure the environment variables below.
10. Deploy the service.

Required environment variables:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `STAFF_KEY` | A unique secret of at least 12 characters |
| `DATABASE_URL` | Staging PostgreSQL Internal Database URL |

Do not use the production database URL here.

Render supplies the service port. The application listens on the configured port and binds to `0.0.0.0` when `PORT` is provided.

## 6. Create the production web service

Repeat the image-backed service creation process.

Use a different service name, such as `canteen-queue-production`.

Configure:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `STAFF_KEY` | A separate production secret of at least 12 characters |
| `DATABASE_URL` | Production PostgreSQL Internal Database URL |

Production must use its own database and staff key.

## 7. Configure health checks

The application provides:

- `/healthz` — application health and version.
- `/readyz` — database readiness.
- `/api/queue` — queue status.
- `/metrics` — Prometheus-compatible metrics.

Use `/healthz` as the Render health check path if configuring a health check in the service settings.

## 8. Configure GitHub Actions environments

Open the GitHub repository:

Settings → Environments

Create two environments:

- `staging`
- `production`

For each environment, configure:

### Environment variable

`APP_URL`

Value: the public URL of the corresponding Render web service, including `https://`.

### Environment secret

`RENDER_DEPLOY_HOOK`

Value: the deploy hook URL for the corresponding Render service.

Find the URL in:

Render Dashboard → Service → Settings → Deploy Hook

Keep the staging and production hook URLs separate.

Never commit deploy hook URLs or database credentials.

## 9. Verify the deployment

After the GitHub Actions workflow runs:

1. Open Actions → Deliver.
2. Check that lint and tests pass.
3. Check that the image is built and pushed.
4. Check that staging deploy succeeds.
5. Check the staging smoke-test output.
6. Approve production when the GitHub environment requests approval.
7. Check the production deployment and read-only smoke test.

The workflow checks the expected commit version through `/healthz`.

The staging smoke test uses `--write`, which creates a real test queue token. It does not currently save that token for a post-restart persistence test.

## Important notes

- Render image-backed services do not automatically deploy just because a new image is pushed. The workflow triggers deployment using a Render deploy hook.
- The image tag must refer to the same GHCR repository configured on the Render service.
- Keep staging and production databases separate.
- Configure database persistence and backups according to the selected PostgreSQL provider and plan.
- Do not store secrets in Docker build arguments or the Git repository.
- A successful health check does not independently prove database persistence.
