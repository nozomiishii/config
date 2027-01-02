---
title: "cloudflare-deploy"
description: "Usage and design of _cloudflare-deploy.yaml for Cloudflare Workers production build, D1 migration, deploy, health check, and automatic rollback."
tags:
  - github-actions
  - cloudflare
---

Cloudflare Workers production builds, D1 migrations, deployments, post-deploy health checks, and automatic rollbacks are provided through a single reusable workflow, [`_cloudflare-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-deploy.yaml). Individual phases are factored into self-referenced (`$/`) Composite Actions so each step remains visible in the GitHub Actions run view.

```text
push to main → _cloudflare-deploy.yaml
  ├─ $/.github/actions/cloudflare-d1-migrations-guard reject edits to merged D1 migrations (when D1 is enabled)
  ├─ Build                                            pnpm build
  ├─ $/.github/actions/cloudflare-deploy              resolve secrets, D1 migrations, cf deploy
  ├─ $/.github/actions/_cloudflare-health-check       verify target HTTPS URLs return HTTP 200
  └─ $/.github/actions/_cloudflare-rollback           revert to previous deployment on health check failure
```

## Caller Examples

### Public Worker

```yaml
# inside .github/workflows/cd.yaml
cloudflare-deploy:
  needs: check
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_cloudflare-deploy.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/app
    d1-migrations-dir: drizzle # omit when not using D1
    health-check-urls: |
      https://example.com/ja
      https://example.com/api/auth/get-session
    runs-on: self-hosted # omit in public repos to use the default ubuntu-slim
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Worker Behind Cloudflare Access

Pass a 1Password env file (`CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`) via `access-env-file`. The reference is verified before D1 migrations and deployment, then attached as Service Token headers during health checks.

```yaml
cloudflare-deploy:
  needs: check
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_cloudflare-deploy.yaml@<sha> # vX.Y.Z
  with:
    d1-migrations-dir: drizzle
    health-check-urls: |
      https://my-worker.example.workers.dev/ja
      https://my-worker.example.workers.dev/api/auth/get-session
    access-env-file: .env.access
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Standalone Actions

Repositories with custom deploy steps can invoke [`_cloudflare-health-check`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-health-check/action.yaml) and [`_cloudflare-rollback`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/action.yaml) directly. Guard the rollback step with `if: ${{ failure() && steps.deploy.outcome == 'success' }}` so rollbacks run only after a successful deploy fails health checks.

## Conventions

See [`_cloudflare-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-deploy.yaml) for the complete list of inputs, secrets, and defaults.

- Caller `mise.toml` defines `node`, `pnpm`, `op`, and `jq`, and `working-directory` provides `.env.deploy` (`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`), `pnpm build`, and `cf`.
- Worker name and D1 database UUIDs are resolved automatically from `.cloudflare/output/v1/workers/default/worker.config.json` produced by `pnpm build`.
- Production secrets are detected in the same order as [`cloudflare-preview`](/en/docs/workflows/cloudflare-preview):
  - If `package.json` defines an `env:production` script, pipe `pnpm --silent run env:production` (`.env` `KEY="VALUE"` format) into `--secrets-file=/dev/stdin` for apps generating dynamic tokens (such as Apple JWTs).
  - Otherwise, if `.env.production` exists, pipe `op inject -i .env.production`.
  - Otherwise, omit `--secrets-file`.
- When `d1-migrations-dir` is set, `cloudflare-d1-migrations-guard` inspects `HEAD^1..HEAD` before build and fails if any already-merged `<dir>/*/migration.sql` or `<dir>/*.sql` file is modified, deleted, or renamed. During deploy, `<dir>/*/migration.sql` (falling back to `<dir>/*.sql`) is applied to every D1 binding declared in `worker.config.json`.
- `_cloudflare-health-check` waits `10` seconds by default before the first attempt so edge propagation completes, then retries up to `6` times (`10` seconds apart). Redirects are not followed and only HTTP `200` counts as healthy, preventing false positives from `302` Access login redirects.
- `_cloudflare-rollback` reads the second entry (`.deployments[1]`) from `cf workers deployments list --per-page 2` and restores 100% traffic via `cf workers deployments create --bypass-deployment-checks`.
  - Passing `--bypass-deployment-checks` (`force=true`) avoids error `10220` for Workers whose secrets rotate on every deploy.
- This repository uses `_cloudflare-deploy.yaml` in [`docs-cd.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-cd.yaml).

## Operational Caveats

- The `deploy` job inside `_cloudflare-deploy.yaml` serializes deployments via `concurrency` (`cancel-in-progress: false`). Keep workflow-level `concurrency` in the caller CD workflow as well so slower checks on an older commit cannot overwrite a newer deploy.
- Rolling back a Worker does not roll back D1 schema or data changes. Keep D1 migrations backward-compatible with the previous release.
- On the very first deployment (only one deployment in history), rollback is skipped with an error message when health checks fail.

## When to Revisit

When the `cf` CLI adds a native `rollback` subcommand, simplify or replace the API calls inside [`_cloudflare-rollback/rollback.sh`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/rollback.sh).
