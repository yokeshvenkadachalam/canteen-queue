# Environments and Deployment Approvals

This project uses GitHub Actions environments to separate staging and production deployments.

## Deployment flow

The delivery workflow follows this sequence:

1. Run lint and automated tests.
2. Build the Docker image.
3. Push the image to GitHub Container Registry.
4. Deploy the image to staging.
5. Run staging smoke checks.
6. Wait for production approval.
7. Deploy the same image to production.
8. Run production read-only smoke checks.

The production image is not rebuilt. It uses the same commit-specific image that passed staging.

## GitHub environments

Create these environments under:

Repository → Settings → Environments

- `staging`
- `production`

The names must match the environment names in the workflow YAML.

## Staging environment configuration

Add the following environment variable:

| Name | Description |
|---|---|
| `APP_URL` | Public staging service URL |

Add the following environment secret:

| Name | Description |
|---|---|
| `RENDER_DEPLOY_HOOK` | Staging Render deploy hook URL |

The staging service must use its own PostgreSQL database.

The staging smoke check runs with `--write`, so it creates a real test token.

## Production environment configuration

Add the following environment variable:

| Name | Description |
|---|---|
| `APP_URL` | Public production service URL |

Add the following environment secret:

| Name | Description |
|---|---|
| `RENDER_DEPLOY_HOOK` | Production Render deploy hook URL |

The production service must use its own PostgreSQL database.

The production smoke check is read-only.

## Enable production approval

1. Open Repository → Settings → Environments.
2. Select `production`.
3. Find Deployment protection rules.
4. Enable Required reviewers.
5. Add the person or team authorized to approve production deployments.
6. Save the environment settings.

A workflow that references `environment: production` does not automatically require approval. Required reviewers must be configured in GitHub.

If the repository plan or organization policy does not provide required reviewers, do not claim that manual production approval is enforced.

## Deployment triggers

The Deliver workflow runs:

- Automatically when code is pushed to `main`.
- Manually through the Actions tab using workflow dispatch.

A push to a feature branch does not trigger the automatic `push` deployment event.

For manual execution, select the intended branch in the workflow dispatch interface.

## Concurrency

The delivery and rollback workflows share the concurrency group `deliver`.

This prevents deployments and rollbacks from running simultaneously.

`cancel-in-progress: false` means an active deployment is not automatically cancelled by a newer run.

## Rollback procedure

1. Open GitHub Actions.
2. Select the Roll back workflow.
3. Click Run workflow.
4. Select `staging` or `production`.
5. Enter an existing image tag, for example:

   `sha-1a2b3c4`

6. Start the workflow.
7. If production is selected, complete the configured environment approval.
8. Check the rollback job output.
9. Confirm that the smoke check reports the requested version.

Use a tag from a previously successful image build.

The rollback workflow validates the tag format and checks that the application reports the expected version.

A rollback changes the application image. It does not automatically restore or reverse database schema or data changes.

## Operational cautions

- Never use the staging database for production.
- Never expose `STAFF_KEY`, `DATABASE_URL`, or deploy hook URLs.
- Do not delete older GHCR images that may be needed for rollback.
- Verify the rollback image still exists and can be pulled by Render.
- A successful workflow trigger is not proof that the application is healthy; inspect the smoke-check result.
