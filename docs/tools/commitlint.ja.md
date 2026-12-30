---
title: "commitlint"
description: "GitHub の squash merge と Release Please 運用に合わせた commitlint の既定ルールと上書き方法です。"
tags:
  - commitlint
aliases:
  - commitlintのルール
  - breaking-change-requires-bang
  - commit-message-ascii-only
---

`@commitlint/config-conventional` に、squash merge と Release Please 向けのルール調整・独自ルールを加えた設定です。

## 設定ファイル

```ts
// commitlint.config.ts
export default { extends: ["@nozomiishii/config/commitlint"] };
```

## 既定ルール

### `type-enum`

`feat`・`fix`・`chore`・`revert` のみ許可し、分類を揃えます。

```text
OK: feat: add login
NG: docs: update
```

### `scope-empty`

scope を禁止し、小規模リポジトリでの表記揺れを防ぎます。

```text
OK: fix: typo
NG: fix(ui): typo
```

### `commit-message-ascii-only`

件名・本文・フッターと PR タイトルを ASCII 文字のみに統一します。

```text
OK: chore: update deps
NG: chore: 依存更新
```

### `breaking-change-requires-bang`

squash commit でフッターが畳まれるため `!` を必須にします。

```text
OK: feat!: drop v1
NG: feat: drop v1（フッターに BREAKING CHANGE: のみ）
```

## ルールを上書きする

```ts
// 例: モノレポで scope を許可する場合
export default {
  extends: ["@nozomiishii/config/commitlint"],
  rules: {
    "scope-empty": [0, "always"],
    // 任意: 許可する scope を限定
    "scope-enum": [2, "always", ["api", "ui", "infra"]],
  },
};
```
