---
title: "lefthook"
description: "Hook fragments under dist/lefthook/, extends pitfalls, and why node_modules paths are used over remotes."
tags:
  - lefthook
  - git-hooks
---

The lefthook config in `@nozomiishii/config` (`dist/lefthook/`) has two layers: four small hook fragments and `recommended.yaml`, which includes all four. You can adopt all of them at once or pick individual fragments.

Each hook calls the CLI in the consumer's `node_modules/.bin/`, so install the CLIs matching the hooks you enable.

## Basic Setup

```yaml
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

## Available Fragments

All fragments live under `node_modules/@nozomiishii/config/dist/lefthook/`. `recommended.yaml` loads all four entries below.

- `hooks/commit-msg/commitlint.yaml` (`commit-msg`)
  - Validates commit messages with `commitlint`.
  - Required CLI: `@commitlint/cli`
- `hooks/post-merge/update-node-modules.yaml` (`post-merge`)
  - Reinstalls dependencies when lockfiles change (pnpm, bun, npm, yarn).
  - Required CLI: None
- `hooks/pre-commit/remark.yaml` (`pre-commit`)
  - Lints staged `.md` files with `remark`.
  - Required CLI: `remark-cli`
- `hooks/pre-commit/yaml.yaml` (`pre-commit`)
  - Rejects new `.yml` files in favor of `.yaml`.
  - Required CLI: None

## Common Pitfalls

Due to Lefthook behavior ([evilmartians/lefthook#1258](https://github.com/evilmartians/lefthook/issues/1258)), watch out for these two details:

### Always Write Paths from `node_modules/@nozomiishii/config/dist/lefthook/`

Even for nested `extends`, Lefthook resolves paths relative to the consumer repository root. Relative paths fail silently without an error.

- NG: `./hooks/commit-msg/commitlint.yaml`
- NG: `../_shared/common.yaml`
- OK: `node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml`

### Do Not Mix `recommended.yaml` with Individual Fragments

Loading the same file through two paths triggers `possible recursion in extends`.

```yaml
# NG: recommended.yaml already includes commitlint.yaml
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
```

Pick either `recommended.yaml` or an explicit list of individual fragments.

## Why `extends` Instead of `remotes`

Lefthook's built-in sharing feature is [`remotes`](https://lefthook.dev/configuration/remotes/) pointing at a Git repo; npm package resolution in `extends` (such as `@nozomiishii/config/lefthook`) is not yet supported ([evilmartians/lefthook#1356](https://github.com/evilmartians/lefthook/issues/1356), tracked in [#3206](https://github.com/nozomiishii/config/issues/3206)).

- Adopted: `extends` with `node_modules/...`
  - Tracks `@nozomiishii/config` updates via Renovate automatically and works offline.
- Deferred: `remotes` pointing at Git
  - Lacks built-in Renovate manager support, requiring a custom regex manager or branch `refetch_frequency`.
  - Requires network access during fetches.

### When to Revisit

- When [evilmartians/lefthook#1356](https://github.com/evilmartians/lefthook/issues/1356) adds npm package resolution
- When Renovate adds built-in support for Lefthook `remotes`

Once either lands, reconsider migrating away from explicit `node_modules/...` paths.
