---
title: "recommended"
description: "Usage, architecture, actionlint setup, and caller concurrency settings for recommended.yaml."
tags:
  - github-actions
  - commitlint
  - secretlint
  - remark
  - actionlint
  - shellcheck
  - zizmor
  - renovate
---

[`recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/recommended.yaml) is a Preset workflow that runs shared repository checks in parallel via `parallel:` steps inside a single `recommended / required` job. File-based checks live in [lefthook](/en/docs/tools/lefthook) hooks and are invoked from CI via `--all-files --tag` so local and CI behavior match.

## Caller Example

```yaml
name: recommended

on:
  workflow_dispatch:
  push:
    branches:
      - main
  pull_request:
    types: [opened, edited, reopened, synchronize]

concurrency:
  # split by action so edited and synchronize runs on the same commit do not cancel each other
  group: ${{ github.workflow }}-${{ github.ref }}-${{ github.event.action }}
  cancel-in-progress: true

permissions: {}

jobs:
  recommended:
    permissions:
      contents: read # actions/checkout
      pull-requests: write # write: format revert PR titles, read: validate PR titles / list PR files
      actions: read # required by zizmor persona audits
    uses: nozomiishii/config/.github/workflows/recommended.yaml@<sha> # vX.Y.Z
```

### Caller Prerequisites

- `mise.toml` defines `node`, `pnpm`, `lefthook`, `gh`, `shellcheck`, `zizmor`, and `"github:kjanat/actionlint"`
- Root `package.json` includes `@nozomiishii/config`, `@commitlint/cli`, and `secretlint`
  - Also requires `remark-cli` when `remark` is `true` (default)
- Root contains `lefthook.yaml` (extending `dist/lefthook/recommended.yaml`) and `commitlint.config.ts`
  - Also requires `.remarkrc.js` when `remark` is `true` (default)
  - When setting `remark: false` without installing `remark-cli`, extend the required individual fragments (`commitlint`, `secretlint`, `actionlint`, `shellcheck`, `zizmor`, etc.) instead of `dist/lefthook/recommended.yaml`

### Inputs

| Input | Default | Purpose |
| --- | --- | --- |
| `runs-on` | `ubuntu-slim` | Set to `self-hosted` only in private repos; keep the GitHub-hosted default in public repos per [GitHub's security hardening guide](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions#hardening-for-self-hosted-runners) |
| `remark` | `true` | Set to `false` only when the caller runs `remark` in its own workflow |
| `build-self` | `false` | Self-dogfooding flag for `nozomiishii/config`. Lets `pnpm install` run the `prepare` build script |

## Included Checks

| Check | Trigger | Tool / Config |
| --- | --- | --- |
| Secret scan | Always | `lefthook` (`--tag secretlint`, caller `secretlint`) |
| PR title validation | `pull_request` | Revert title normalization (same-repo PRs only) + caller `@commitlint/cli` and `commitlint.config.ts` |
| Markdown lint | Default always (`inputs.remark`) | `lefthook` (`--tag remark`, caller `remark-cli` and `.remarkrc.js`) |
| Workflow syntax check | `pull_request` touching `.github/**/*.{yaml,yml,sh}` | `lefthook` (`--tag actionlint`, `--tag shellcheck`) |
| Workflow audit | `pull_request` touching `.github/**/*.{yaml,yml,sh}` | `lefthook` (`--tag zizmor`, `.github/zizmor.yaml` or `dist/zizmor/zizmor.yaml`) |

## Execution Architecture

All tools install in a single stage from the caller's `mise.toml` and `package.json`, and the 5 file-based checks invoke the caller's `lefthook` hooks directly.

```text
GITHUB_WORKSPACE/ (caller repository)
├─ mise.toml                ← installs node, pnpm, lefthook, gh, shellcheck, zizmor, kjanat/actionlint in one pass
├─ package.json             ← installs @nozomiishii/config, @commitlint/cli, remark-cli, secretlint
├─ lefthook.yaml            ← extends dist/lefthook/recommended.yaml (shared between local and CI)
└─ node_modules/
    └─ @nozomiishii/config/dist/zizmor/zizmor.yaml  ← default zizmor config (public baseline)
```

- `jdx/mise-action` installs only the 7 tools needed from the caller's `mise.toml` via `install_args: node pnpm lefthook gh shellcheck zizmor github:kjanat/actionlint`.
  - Repo-specific tools such as `xcodegen` or `tofu` are skipped.
  - Enable `cache` only when `runner.environment == 'github-hosted'`. Self-hosted runners already persist `~/.local/share/mise`, and saving large GitHub Caches on them can hang.
- Root dependencies install via `pnpm install --frozen-lockfile --ignore-scripts --filter .`.
  - Installs only root dependencies even in monorepos and blocks lifecycle scripts. Only `build-self: true` drops `--ignore-scripts` so `prepare` builds `@nozomiishii/config`.
- The 5 file-based checks (`secretlint`, `remark`, `actionlint`, `shellcheck`, `zizmor`) run via `lefthook run pre-commit --all-files --no-auto-install --no-stage-fixed --no-tty --tag <tool>`.
  - `--all-files` substitutes `{staged_files}` with all Git-tracked files while preserving `file_types: [not symlink]` and `exclude` rules identically to local runs.
  - Using `--tag` instead of `--job` exits 0 cleanly when zero files match (for example, repos without `.github/**/*.sh`) and avoids triggering repo-specific `pre-commit` jobs.
  - Because `--tag` also exits 0 when zero jobs define that tag, a preceding `Verify lefthook config` step inspects `lefthook dump --format json` and fails if any required tag (`secretlint`, `actionlint`, `shellcheck`, `zizmor`, plus `remark` when `inputs.remark` is `true`) is missing.
  - `secretlint` runs with `--no-glob --no-gitignore` so force-tracked gitignored files are still scanned while untracked `node_modules/` stays excluded from `{all_files}`.
- All checks run concurrently in a `- parallel:` block.
  - If any setup step (`Setup caller tools`, `Install root dependencies`, `Verify lefthook config`, `Detect workflow changes`) fails, GitHub Actions skips the entire `parallel:` block; if one check fails inside the block, sibling checks still finish so all failures surface in one run.
  - `GH_TOKEN` is passed only to `Run zizmor` and `Validate PR title`, keeping it isolated from `secretlint` and `remark`.

## PR Title Validation

- On same-repo PRs starting with `Revert "`, automatically converts the title to `revert: "..."`. Fork PRs are skipped because they lack write permission.
- Fetches the title via `gh pr view` rather than the event payload so prior rewrites are reflected and `${{ }}` newline injection is prevented.
- Runs the caller's `pnpm exec commitlint` with `env -u GH_TOKEN` to isolate the token.
- Third-party commitlint actions are not used because they either skip PR titles or restrict config resolution.

## Markdown Linting

- Runs the `lefthook` `remark` hook (`--all-files --tag remark`) across all Git-tracked non-symlink `.md` files.
  - Scanning the full repository rather than PR diffs ensures Renovate config update PRs surface existing violations.
- Because root dependencies are installed, root `.remarkrc.js`, subdirectory `.remarkrc.js`, and `.remarkignore` behave identically to local runs.

## actionlint Setup

`actionlint` uses [kjanat/actionlint](https://github.com/kjanat/actionlint), installed via mise's `github` backend with checksum and attestation verification.

### Rationale

- Upstream [rhysd/actionlint](https://github.com/rhysd/actionlint) has stalled releases, leaving PRs for parallel steps and `uses: $/path` self-references unmerged. Callers using those features fail with false positives.
- `kjanat/actionlint` includes those fixes while keeping upstream CLI and config compatibility. Fork-specific policy checks stay off unless enabled in `.github/actionlint.yaml`.
  - A few extra checks such as `matrix` YAML tags and `on.schedule` IANA timezones are enabled by default.
- Installing via mise's `github` backend avoids third-party `curl | bash` scripts while verifying GitHub API digests and attestations. API errors fail the install via mise's default `provenance_api_failures_fatal = true`.

### Rejected Alternatives

| Alternative | Reason Rejected |
| --- | --- |
| Keep upstream and suppress with `-ignore` | Suppresses syntax checks too broadly and violates the no-suppression rule |
| Build upstream `master` from source | PRs for parallel steps and `uses: $/path` remain unmerged |
| Download script + `GH_TOKEN` | Continues even when attestation verification fails and keeps `curl \| bash` |
| Inline `gh release download` + `gh attestation verify` | Requires custom OS/arch handling and verbose shell logic |
| `npx @kjanat/actionlint` | No provenance verification and collides with cwd `package.json` |
| `go install` | Slow due to Go toolchain setup and per-run compilation; adds personal domain dependency |
| Docker container action | Linux-only; fails on `ubuntu-slim` and macOS self-hosted runners |

### Caveats

- Relies on an individual maintainer's fork. New default checks may first surface on consumer Renovate PRs. Failing PRs do not auto-merge.
- Attestation verification runs only on fresh installs, not on cache hits or persisted self-hosted runner binaries.
- mise verification does not pin the signer workflow and skips verification if a release has zero attestations.

### When to Revisit

- If upstream merges and releases the fixes, decide whether to return via the [tracking issue](https://github.com/nozomiishii/config/issues/3277).
- If signer workflow pinning is needed, switch to explicit `gh attestation verify --signer-workflow`.

## zizmor Setup

- Runs with `--persona auditor` fixed; does not soften severity with `--min-severity` or `--no-exit-codes`, and avoids SARIF uploads whose PR comments tend to linger.
- Config file lookup order:
  - Caller's `.github/zizmor.yaml`
  - Otherwise, `node_modules/@nozomiishii/config/dist/zizmor/zizmor.yaml` (public baseline keeping `self-hosted-runner` active; `nozomiishii/config` itself reads `src/zizmor/zizmor.yaml`)
- Private repositories using self-hosted runners add `.github/zizmor.yaml` with `self-hosted-runner: disable: true` (including shared rules from [`src/zizmor/zizmor.yaml`](https://github.com/nozomiishii/config/blob/main/src/zizmor/zizmor.yaml) because `zizmor` does not support `extends`):

```yaml
rules:
  anonymous-definition:
    disable: true
  secrets-outside-env:
    config:
      allow:
        - OP_SERVICE_ACCOUNT_TOKEN
  # Private repo runs workflows on self-hosted runner
  self-hosted-runner:
    disable: true
```
- Approved suppressions go in `.github/zizmor.yaml` for ongoing exceptions or `# zizmor: ignore[<rule>]` for one-off lines, always with a one-line comment explaining why.

## Caller `concurrency.group`

Include `${{ github.event.action }}` in the caller's `concurrency.group` so pushes (`synchronize`) and title/body edits (`edited`) do not cancel each other.

```text
Renovate rebases and pushes (synchronize) ──▶ run A starts
  │ seconds later edits PR body to clear checkbox (edited)
  ▼
run B starts ──▶ same group cancels one run
                 └─ if the newer run is cancelled, the required check stays CANCELLED
```

- `pull_request.types` includes `edited` so PR title fixes re-trigger validation.
- Using only `${{ github.workflow }}-${{ github.ref }}` causes `synchronize` and `edited` on the same commit (such as Renovate rebase + body edit) to collide, leaving the required check `CANCELLED` and blocking automerge.
- Dropping `edited` leaves fixed PR titles unverified until the next push, and branching only `edited` makes the caller template harder to read.
- Splitting by action means a push right after PR creation lets `opened` finish, and overlapping `synchronize` + `edited` runs checks twice on the same commit. Two rapid `edited` events on the same commit can still collide and require a manual rerun.
- Revisit returning to `${{ github.workflow }}-${{ github.ref }}` if GitHub Actions changes how cancelled runs affect required checks on the same commit or if `edited` is no longer needed.
