---
title: "lefthook"
description: "Hook fragments under dist/lefthook/, extends pitfalls, and why node_modules paths are used over remotes."
tags:
  - lefthook
  - git-hooks
---

Provided under `node_modules/@nozomiishii/config/dist/lefthook/` in two layers. Each hook calls the CLI in consumer `node_modules/.bin/`, so install matching CLIs in `devDependencies`.

```text
dist/lefthook/
├── recommended.yaml                          ← loads all 4 below
└── hooks/
    ├── commit-msg/commitlint.yaml
    ├── post-merge/update-node-modules.yaml
    ├── pre-commit/remark.yaml
    └── pre-commit/yaml.yaml
```

## Basic Setup

Place `lefthook.yaml` at the repository root (use `.yaml`, not `.yml`, because `hooks/pre-commit/yaml.yaml` rejects `.yml`). Since `recommended.yaml` runs `commitlint` and `remark`, install `@commitlint/cli` and `remark-cli` alongside it. Include the `format` and `lint` jobs only when `oxfmt` and `eslint` are installed.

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
| `hooks/post-merge/update-node-modules.yaml` | `post-merge` | None | Update deps on lockfile change (pnpm, bun, npm, yarn) |
| `hooks/pre-commit/remark.yaml` | `pre-commit` | `remark-cli` | Lint staged `.md` files |
| `hooks/pre-commit/yaml.yaml` | `pre-commit` | None | Reject new `.yml` files in favor of `.yaml` |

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
