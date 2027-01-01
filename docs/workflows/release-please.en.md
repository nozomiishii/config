---
title: "release-please"
description: "Usage and design of _release-please.yaml, which loads GitHub App credentials from 1Password, runs Release Please, and formats generated CHANGELOG.md files."
tags:
  - github-actions
  - release-please
  - remark
---

[`_release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_release-please.yaml) issues a GitHub App token from 1Password, runs [Release Please](https://github.com/googleapis/release-please), and formats generated `CHANGELOG.md` files with `remark` in a single `release-please / run` job.

```mermaid
flowchart LR
  T["Issue GitHub App token from 1Password"] --> RP["Run release-please-action"]
  RP -->|"when prs output is non-empty"| FMT["Format CHANGELOG via remark and push"]
  FMT -->|"App token push triggers pull_request"| CI["Passes Run remark in _recommended.yaml"]
```

## Caller Example

```yaml
name: Release

on:
  workflow_dispatch:
  push:
    branches:
      - main

concurrency:
  group: release
  cancel-in-progress: false

permissions: {}

jobs:
  release-please:
    permissions: {}
    uses: nozomiishii/config/.github/workflows/_release-please.yaml@<sha> # vX.Y.Z
    secrets:
      OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Caller Prerequisites

- Passes `OP_SERVICE_ACCOUNT_TOKEN` secret (loads `op://nozomiishii-ci/github/APP_ID` and `APP_PRIVATE_KEY`)
- `mise.toml` defines `node`, `pnpm`, and `gh`
- Root `package.json` includes `remark-cli` and `@nozomiishii/config` or `remark-gfm`

## Post-Run `CHANGELOG.md` AST Formatting

Raw `release-please` output contains `*` bullets, double blank lines, and bold text for scopes or monorepo sync commits, which fails `no-strong` in [`@nozomiishii/config/remark`](/en/docs/tools/remark). Right after a Release PR is opened or updated, the same job formats `CHANGELOG.md` via `remark` AST transformation and pushes the commit.

| Option Evaluated | Decision | Reason |
| --- | --- | --- |
| Format via `remark` AST and push in the same job | Adopted | Reuses the issued GitHub App token and handles `-` bullets, blank line normalization, and unwrapping bold nodes in one pass |
| Customize `release-please` config or hooks | Rejected | `release-please-action` commits directly via the Git Data API without post-hooks, and [schemas/config.json](https://github.com/googleapis/release-please/blob/main/schemas/config.json#L101-L105) exposes no bullet or bold templates |
| Run `markdownlint-cli2 --fix` in a separate job | Rejected | Requires reloading 1Password credentials and cannot unwrap bold nodes to plain text |
| Exclude `CHANGELOG.md` from `remark` linting | Rejected | Breaks repository-wide Markdown consistency including generated files |

- `release-please`'s [changelog.ts](https://github.com/googleapis/release-please/blob/main/src/updaters/changelog.ts#L22-L39) inserts new releases above the first `\n###? v?[0-9[]` heading, so rewriting bullets and bold text does not affect future releases.
- When no Release PR is created or updated, `prs` is empty and all checkout, mise, and formatting steps are skipped.
- After fetching the Release PR branch, root dependencies install via `env -u GH_TOKEN pnpm install --frozen-lockfile --ignore-scripts --filter .`, and the `format-changelog` Composite Action (`.github/actions/format-changelog/`) formats every tracked `CHANGELOG.md` (including monorepo packages) using `remark-gfm` and `unwrap-strong.js`.
- `env -u GH_TOKEN` and `--ignore-scripts` isolate the GitHub App token and block lifecycle scripts during Node/pnpm execution.
- Commits `chore: format CHANGELOG.md` with `--no-verify` and pushes only when formatting produces a diff.

## Calling Options

See [`_release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_release-please.yaml) for the full list of inputs, secrets, outputs, and defaults (including default `.github/.release-please-config.json` and `.github/.release-please-manifest.json` paths). Key options:

- `skip-github-release` and `skip-github-pull-request`
  - Separate Release PR updates from GitHub Release creation when needed.
  - Combine with `"force-tag-creation": true` in config JSON when creating tags immediately for `draft: true` releases.
- `tag-component` and `outputs.tag_name`
  - In monorepos where root does not create a release, pass the target package path to `tag-component`. `<path>--tag_name` is exposed as `outputs.tag_name` so downstream jobs read the same output name as single-package repos.
- `outputs.release_created` and `outputs.releases_created`
  - Use `release_created` for root releases and `releases_created` to check whether any package in a monorepo released.
  - `releases_created` is `""` when `skip-github-release: true`.

## Caveats

Pushing `chore: format CHANGELOG.md` triggers consecutive `pull_request` events on the Release PR.

- On initial PR creation, `opened` (from `release-please`) and `synchronize` (from the format commit) both run because the caller's `concurrency.group` splits by `event.action` ([recommended](/en/docs/workflows/recommended#caller-concurrencygroup)); branch protection evaluates the latest commit (`synchronize`).
- On subsequent Release PR updates, both events are `synchronize`, so `cancel-in-progress: true` automatically cancels the pre-format run.

## When to Revisit

If [googleapis/release-please#2042](https://github.com/googleapis/release-please/issues/2042) or a similar feature adds official pre-commit formatting or changelog templates, evaluate replacing the follow-up commit approach.
