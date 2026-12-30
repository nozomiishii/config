---
title: "commitlint"
description: "Default commitlint rules tailored for GitHub squash merges and Release Please, plus how to override them."
tags:
  - commitlint
---

Extends `@commitlint/config-conventional` with rule overrides and custom rules for GitHub squash merges and Release Please.

## Config File

```ts
// commitlint.config.ts
export default { extends: ["@nozomiishii/config/commitlint"] };
```

## Default Rules

### `type-enum`

Allows only `feat`, `fix`, `chore`, and `revert` for minimal categories.

```text
OK: feat: add login
NG: docs: update
```

### `scope-empty`

Disallows scopes to avoid naming drift in small repositories.

```text
OK: fix: typo
NG: fix(ui): typo
```

### `commit-message-ascii-only`

Allows ASCII characters only across header, body, footer, and PR titles.

```text
OK: chore: update deps
NG: chore: 依存更新
```

### `breaking-change-requires-bang`

Requires `!` because GitHub squash commits collapse footers.

```text
OK: feat!: drop v1
NG: feat: drop v1 (with BREAKING CHANGE: in footer only)
```

## Overriding Rules

```ts
// Example: allow scopes in a monorepo
export default {
  extends: ["@nozomiishii/config/commitlint"],
  rules: {
    "scope-empty": [0, "always"],
    // Optional: restrict allowed scopes
    "scope-enum": [2, "always", ["api", "ui", "infra"]],
  },
};
```
