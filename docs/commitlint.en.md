---
title: "commitlint"
description: "Default commitlint rules tailored for GitHub squash merges and Release Please, plus how to override them."
tags:
  - commitlint
---

`@nozomiishii/config/commitlint` extends `@commitlint/config-conventional` with four additional rules tailored to GitHub squash merges and Release Please.

## Config File

Add this to `commitlint.config.ts`:

```ts
export default { extends: ["@nozomiishii/config/commitlint"] };
```

## Default Rules

### `type-enum`

Allows only `feat`, `fix`, `chore`, and `revert`. Keeps release notes and categories minimal and consistent.

```text
OK: feat: add login
NG: docs: update
```

### `scope-empty`

Disallows scopes. Avoids inconsistent scope names in single-package or small repositories.

```text
OK: fix: typo
NG: fix(ui): typo
```

### `commit-message-ascii-only`

Allows ASCII characters only across header, body, and footer. Standardizes commit messages and PR titles in English.

```text
OK: chore: update deps
NG: chore: 依存更新
```

### `breaking-change-requires-bang`

Requires `!` for breaking changes. GitHub squash commits collapse footers, so `!` keeps breaking changes visible in the subject.

```text
OK: feat!: drop v1
NG: feat: drop v1 (with BREAKING CHANGE: in footer only)
```

## Overriding Rules

In monorepos or projects that need scopes, override only the relevant rule in `commitlint.config.ts`:

```ts
export default {
  extends: ["@nozomiishii/config/commitlint"],
  rules: {
    "scope-empty": [0, "always"],
    // Optional: restrict allowed scopes
    "scope-enum": [2, "always", ["api", "ui", "infra"]],
  },
};
```
