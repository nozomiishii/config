---
title: "lefthook"
description: "Hook fragments under dist/lefthook/, extends pitfalls, and why node_modules paths are used over remotes."
tags:
  - lefthook
  - git-hooks
---

Provided under `node_modules/@nozomiishii/config/dist/lefthook/` in two layers. Node CLIs run from consumer `node_modules/.bin/` (`devDependencies`) and other CLIs run from `mise.toml`, so install every CLI required by the hooks you enable.

```text
dist/lefthook/
├── recommended.yaml            ← preset for public repositories
├── recommended-private.yaml    ← preset for private repositories (zizmor private.yaml)
└── hooks/
    └── <hook>/<name>.yaml      ← individual fragments (see table below)
```

## Basic Setup

Place `lefthook.yaml` at the repository root (use `.yaml`, not `.yml`, because `hooks/pre-commit/yaml.yaml` rejects `.yml`). Extend `recommended.yaml` in public repositories or `recommended-private.yaml` in private repositories using self-hosted runners, and install every required CLI listed in the table below. Include the `format` and `lint` jobs only when `oxfmt` and `eslint` are installed.

```yaml
# lefthook.yaml (load all fragments via recommended.yaml)
assert_lefthook_installed: true

extends:
  - node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml

pre-commit:
  parallel: true
  jobs:
    - name: format
      run: pnpm format

pre-push:
  jobs:
    - name: lint
      run: pnpm lint
```

```yaml
# lefthook.yaml (pick individual fragments)
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/pre-commit/yaml.yaml
```

## Available Fragments

| Fragment | Hook | Required CLI | Action |
| --- | --- | --- | --- |
| `hooks/commit-msg/commitlint.yaml` | `commit-msg` | `@commitlint/cli` | Validate commit messages |
| `hooks/post-merge/update-node-modules.yaml` | `post-merge` | None | Update dependencies when lockfiles change |
| `hooks/pre-commit/actionlint.yaml` | `pre-commit` | `"github:kjanat/actionlint"` (`mise.toml`) | Lint workflows when `.github/workflows/` changes |
| `hooks/pre-commit/remark.yaml` | `pre-commit` | `remark-cli` | Lint staged `.md` files |
| `hooks/pre-commit/secretlint.yaml` | `pre-commit` | `secretlint` | Scan staged files for secrets |
| `hooks/pre-commit/shellcheck.yaml` | `pre-commit` | `shellcheck` (`mise.toml`) | Lint staged `.github/**/*.sh` scripts |
| `hooks/pre-commit/yaml.yaml` | `pre-commit` | None | Reject new `.yml` files in favor of `.yaml` |
| `hooks/pre-commit/zizmor.yaml` | `pre-commit` | `zizmor` (`mise.toml`) | Audit `.github/` with public repository config |
| `hooks/pre-commit/zizmor-private.yaml` | `pre-commit` | `zizmor` (`mise.toml`) | Audit `.github/` with private repository config (`self-hosted-runner` allowed) |

## Common Pitfalls

Due to Lefthook behavior ([evilmartians/lefthook#1258](https://github.com/evilmartians/lefthook/issues/1258)):

### Always Write Paths from `node_modules/...`

Nested `extends` resolve from the consumer repository root; relative paths are silently ignored.

```yaml
# NG
extends:
  - ./hooks/commit-msg/commitlint.yaml
  - ../_shared/common.yaml

# OK
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
```

### Do Not Mix `recommended.yaml` / `recommended-private.yaml` with Individual Fragments

Loading the same file twice throws `possible recursion in extends`. Use one or the other.

```yaml
# NG: recommended.yaml already includes commitlint.yaml
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
```

## Why `extends` Instead of `remotes`

npm package resolution in `extends` is not yet supported ([evilmartians/lefthook#1356](https://github.com/evilmartians/lefthook/issues/1356), tracked in [#3206](https://github.com/nozomiishii/config/issues/3206)).

| Approach | Status | Reason |
| --- | --- | --- |
| `extends` (`node_modules/...`) | Adopted | Tracks Renovate updates automatically; works offline |
| `remotes` ([docs](https://lefthook.dev/configuration/remotes/)) | Deferred | No built-in Renovate manager (needs custom regex manager or `refetch_frequency`); requires Git network fetches |

### When to Revisit

- When [evilmartians/lefthook#1356](https://github.com/evilmartians/lefthook/issues/1356) adds npm package resolution
- When Renovate adds built-in support for Lefthook `remotes`
