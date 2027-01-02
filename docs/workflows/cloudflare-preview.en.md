---
title: "cloudflare-preview"
description: "Usage and design of _cloudflare-preview.yaml and _cloudflare-preview-cleanup.yaml for Cloudflare Workers PR previews."
tags:
  - github-actions
  - cloudflare
---

Cloudflare Workers PR preview deployments and cleanup are exposed as two reusable workflows, [`_cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview.yaml) and [`_cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview-cleanup.yaml), with longer implementation steps factored into self-referenced (`$/`) Composite Actions.

```text
PR open / push → _cloudflare-preview.yaml
  ├─ $/.github/actions/cloudflare-d1-migrations-guard reject edits to merged D1 migrations (when D1 is enabled)
  ├─ $/.github/actions/cloudflare-preview-deploy      create D1, build, deploy, prune old D1
  ├─ $/.github/actions/cloudflare-access-verify       verify Access protection
  └─ $/.github/actions/pr-comment-upsert              post / update PR comment

PR close       → _cloudflare-preview-cleanup.yaml
  └─ $/.github/actions/cloudflare-preview-cleanup     delete preview & ephemeral D1
```

## Caller Examples

### Deploy PR Preview

```yaml
# inside .github/workflows/ci.yaml
cloudflare-preview:
  permissions:
    contents: read
    pull-requests: write
  uses: nozomiishii/config/.github/workflows/_cloudflare-preview.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/app
    d1-migrations-dir: drizzle # omit when not using D1
    url-path: /docs # optional path appended to the preview URL in the PR comment
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Clean Up on PR Close

```yaml
# .github/workflows/cloudflare-preview-cleanup.yaml
name: Preview Cleanup

on:
  pull_request:
    types: [closed]

permissions: {}

jobs:
  cloudflare-preview-cleanup:
    permissions:
      contents: read
    uses: nozomiishii/config/.github/workflows/_cloudflare-preview-cleanup.yaml@<sha> # vX.Y.Z
    with:
      working-directory: apps/app
      d1: true # omit when not using D1
    secrets:
      OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

## Design Approach

[Cloudflare Worker Previews](https://developers.cloudflare.com/workers/previews/resources/) automatically isolate and clean up Durable Objects and Containers per preview, but do not yet support automatic D1 isolation and cleanup. These workflows bridge that gap with minimal code.

| Option | Decision | Reason |
| --- | --- | --- |
| Reusable workflows (entry) + `$/` Composite Actions (internals) | Adopted | Callers need only a single `uses:` line while the workflow YAML stays readable |
| Inline all shell logic in one workflow YAML | Rejected | Long bash blocks obscure the overall control flow |
| Publish Composite Actions only for callers to wire up | Rejected | Forces every consumer repository to repeat build, auth, and deploy YAML |

- This repository verifies both workflows for `apps/docs` in [`docs-ci.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-ci.yaml) and [`docs-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-preview-cleanup.yaml).

## Conventions

See [`_cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview.yaml) and [`_cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview-cleanup.yaml) for the full list of inputs, secrets, outputs, and defaults (including `runs-on`, which defaults to `ubuntu-slim`, and `outputs.preview-url`).

- Caller `mise.toml` defines `node`, `pnpm`, `op`, `jq`, and `gh`, and the target app supports `cf` (Cloudflare CLI) and `pnpm build --mode preview`.
  - Builds receive `CLOUDFLARE_PREVIEW_BUILD=true`, plus `PREVIEW_D1_ID` and `PREVIEW_D1_NAME` when `d1-migrations-dir` is set.
- Cloudflare credentials load via `1password/load-secrets-action` from `op://<repo-name>/cloudflare/CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Worker name and ephemeral D1 prefix derive from `<working-directory>/package.json` `name` with any `@scope/` prefix removed.
  - `_cloudflare-preview-cleanup.yaml` accepts comma-separated Worker names via `workers`, and `pr-number` for manual `workflow_dispatch` runs.
- Worker secrets are detected automatically in order without extra workflow inputs:
  - If `package.json` has an `env:preview` script, pipe `pnpm --silent run env:preview` (`.env` `KEY="VALUE"` format) into `--secrets-file=/dev/stdin` for apps generating dynamic tokens.
  - Otherwise, if `.env.preview` exists, pipe `op inject -i .env.preview`.
  - Otherwise, omit `--secrets-file`.
- Ephemeral D1 stays strictly 1 per PR:
  - Runs for the same PR and `working-directory` serialize via `concurrency` (`cancel-in-progress: false`) so rapid pushes never delete an active run's D1.
  - Worker secrets resolve before creating the D1 database so secret failures never leave orphan D1 databases behind.
  - Databases are named `<app>-pr<pr>-run<run>-<attempt>` (e.g. `app-pr12-run345-1`) and apply all migrations matching `<d1-migrations-dir>/*/migration.sql`, falling back to `<d1-migrations-dir>/*.sql` when none exist.
  - When `d1-migrations-dir` is set, `cloudflare-d1-migrations-guard` inspects `HEAD^1..HEAD` before build and fails if any already-merged `<dir>/*/migration.sql` or `<dir>/*.sql` file is modified, deleted, or renamed (new migrations and `snapshot.json` changes remain allowed).
  - Immediately after deploying the new preview with `cf previews deploy --prebuilt --mode=preview`, older ephemeral D1 databases for the same PR are deleted.
  - Because stale D1s do not accumulate during a PR, no daily cron sweep is needed; PR close removes only that PR's preview and D1. Errors from `cf previews delete` are ignored so PRs without a deployed preview still succeed.
- `cloudflare-access-verify` omits raw preview URLs from logs and reports results by index.

## Why Create a Fresh D1 per Push

`cf previews deploy` does not provision D1 databases automatically, so recreating an empty D1 on each push lets PR authors edit migrations freely before merge.

| Option | Decision | Reason |
| --- | --- | --- |
| Fresh empty D1 per push | Adopted | Database always matches the branch migrations and allows rewriting migrations before merge |
| Single shared D1 across all PRs | Rejected | Schema drift from one PR breaks every other PR preview and causes flaky E2E data races |
| One D1 per PR reused across pushes | Rejected | Preserves data across pushes, but rewriting an already-pushed migration cannot re-apply cleanly without extra recreate logic |

## Operational Caveats

- Requires the Workers Paid plan; ephemeral D1 creation exceeds the Free plan limit.
- Because each push creates a new D1, pushing again resets preview D1 data. Apps that store sessions in D1 require logging in again.
- When renaming `name` in `<working-directory>/package.json`, delete any leftover D1 databases using the old prefix manually. Cleanup looks up databases from `name` on the default branch.
- The Cloudflare API token used in PR CI has Account-level D1 Edit permission, so a compromised dependency in a PR could also modify production D1 databases.

## When to Revisit

Once Cloudflare adds native preview-scoped D1 isolation and cleanup, retire these workflows and Composite Actions and call `cf previews deploy` directly from each project (current docs: [Worker Previews: Resources and isolation](https://developers.cloudflare.com/workers/previews/resources/#resource-bindings)).
