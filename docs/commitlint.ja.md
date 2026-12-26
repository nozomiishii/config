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

`@nozomiishii/config/commitlint` は `@commitlint/config-conventional` を土台に、GitHub の squash merge と Release Please 運用に合わせた 4 つのルールを加えています。

## 設定ファイル

`commitlint.config.ts` に次の 1 行を置きます。

```ts
export default { extends: ["@nozomiishii/config/commitlint"] };
```

## 既定ルール

### `type-enum`

`feat`・`fix`・`chore`・`revert` のみを許可します。リリースノートや分類を最小限の種類に揃えて迷いを減らします。

```text
OK: feat: add login
NG: docs: update
```

### `scope-empty`

scope の記述を禁止します。単一パッケージや小規模リポジトリで scope の表記揺れを防ぎます。

```text
OK: fix: typo
NG: fix(ui): typo
```

### `commit-message-ascii-only`

件名・本文・フッターを含め ASCII 文字のみを許可します。コミットメッセージと PR タイトルを英語で統一します。

```text
OK: chore: update deps
NG: chore: 依存更新
```

### `breaking-change-requires-bang`

破壊的変更では `!` を必須にします。GitHub の squash commit ではフッターが畳まれて見えなくなるため、件名側で判別できるようにします。

```text
OK: feat!: drop v1
NG: feat: drop v1（フッターに BREAKING CHANGE: のみ）
```

## ルールを上書きする

モノレポなど scope を使いたいリポジトリでは、`commitlint.config.ts` で対象ルールだけ上書きします。

```ts
export default {
  extends: ["@nozomiishii/config/commitlint"],
  rules: {
    "scope-empty": [0, "always"],
    // 任意: 許可する scope を決めたいとき
    "scope-enum": [2, "always", ["api", "ui", "infra"]],
  },
};
```
