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
├── recommended.yaml            ← loads all fragments under hooks/
└── hooks/
    └── <hook>/<name>.yaml      ← individual fragments (see table below)
```

## Basic Setup

Place `lefthook.yaml` at the repository root (use `.yaml`, not `.yml`, because `hooks/pre-commit/yaml.yaml` rejects `.yml`). When using `recommended.yaml`, install every required CLI listed in the table below. Include the `format` and `lint` jobs only when `oxfmt` and `eslint` are installed. Private repositories using self-hosted runners add `.github/zizmor.yaml` to override `self-hosted-runner` ([recommended: zizmor Setup](/en/docs/workflows/recommended#zizmor-setup)).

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
| `hooks/pre-commit/zizmor.yaml` | `pre-commit` | `zizmor` (`mise.toml`) | Audit `.github/` (uses `.github/zizmor.yaml` if present, otherwise `dist/zizmor/zizmor.yaml`) |

The `pre-commit` fragments tagged `recommended` (`actionlint`, `remark`, `secretlint`, `shellcheck`, `zizmor`) are also invoked directly from CI ([recommended.yaml](/en/docs/workflows/recommended)) via `lefthook run pre-commit --all-files --tag <tool>`. To run the same full-repository checks locally, run `lefthook run pre-commit --all-files --tag recommended`.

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

### Do Not Mix `recommended.yaml` with Individual Fragments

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
