---
title: "cloudflare-rollback"
description: "Usage and design of Composite Actions for post-deploy health checks and automatic rollback on Cloudflare Workers."
tags:
  - github-actions
  - cloudflare
---

Composite Actions for running post-deploy HTTP health checks and rolling back a Cloudflare Worker to the previous deployment when checks fail. Place them as explicit steps (`Deploy` → `Health check` → `Rollback`) in each repository's CD workflow so failures remain visible at a glance in GitHub Actions.

```text
Production CD job
  ├─ Deploy production          repo-specific D1 migrations and cf deploy
  ├─ _cloudflare-health-check   verify target HTTPS URLs return HTTP 200 (with retries)
  └─ _cloudflare-rollback       revert to the previous deployment when health check fails
```

## Caller Examples

### Public Worker

```yaml
- name: Deploy production
  id: deploy
  env:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
  run: bash .github/scripts/deploy-production.sh

- name: Health check
  uses: nozomiishii/config/.github/actions/_cloudflare-health-check@<sha> # vX.Y.Z
  with:
    urls: |
      https://example.com/ja
      https://example.com/api/auth/get-session

- name: Rollback production
  if: ${{ failure() && steps.deploy.outcome == 'success' }}
  uses: nozomiishii/config/.github/actions/_cloudflare-rollback@<sha> # vX.Y.Z
  with:
    worker: my-worker
    working-directory: apps/app
  env:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Worker Behind Cloudflare Access

Pass a 1Password env file (`CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`) via `access-env-file` along with `OP_SERVICE_ACCOUNT_TOKEN`.

```yaml
- name: Health check
  uses: nozomiishii/config/.github/actions/_cloudflare-health-check@<sha> # vX.Y.Z
  with:
    urls: |
      https://my-worker.example.workers.dev/ja
      https://my-worker.example.workers.dev/api/auth/get-session
    access-env-file: .env.access
  env:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

## Behavior

See [`_cloudflare-health-check/action.yaml`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-health-check/action.yaml) and [`_cloudflare-rollback/action.yaml`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/action.yaml) for the complete list of inputs and defaults.

- `_cloudflare-health-check` waits `10` seconds by default before the first attempt so edge propagation completes, then retries up to `6` times (`10` seconds apart).
- Redirects are not followed and only HTTP `200` counts as healthy, avoiding false positives when invalid Cloudflare Access service tokens redirect (`302`) to the login page.
- `_cloudflare-rollback` reads the second entry (`.deployments[1]`) from `cf workers deployments list --per-page 2` and restores 100% traffic via `cf workers deployments create --bypass-deployment-checks`.
  - Passing `--bypass-deployment-checks` (`force=true`) avoids error `10220` for Workers whose secrets rotate on every deploy (such as generated Apple JWTs).
- Guarding the rollback step with `if: ${{ failure() && steps.deploy.outcome == 'success' }}` ensures rollbacks run only when a deploy succeeded and subsequent health checks failed.
- This repository uses both actions in [`docs-cd.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-cd.yaml).

## Operational Caveats

- Serialize production CD workflows with `concurrency` (`cancel-in-progress: false`) so concurrent deploys cannot shift `.deployments[1]`.
- Rolling back a Worker does not roll back D1 schema or data changes. Keep D1 migrations backward-compatible with the previous release.
- On the very first deployment (only one deployment in history), rollback is skipped with an error message when health checks fail.

## When to Revisit

When the `cf` CLI adds a native `rollback` subcommand, simplify or replace the API calls inside [`_cloudflare-rollback/rollback.sh`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/rollback.sh).
