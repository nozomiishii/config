---
title: "トラブルシューティング"
description: "@nozomiishii/config/eslint で lint エラーが出たときの対応の順番と、よく出るルール別の直し方をまとめています。"
tags:
  - eslint
  - troubleshooting
aliases:
  - ESLint トラブルシューティング
  - トラブルシューティング
  - lintエラー対応
---

`@nozomiishii/config/eslint` の lint エラー対応手順と、よく出るパターンの直し方です。

## 直し方の順番

```text
pnpm lint:fix → 公式ドキュメントの修正例 → 定番パターン → URL と修正案を添えて相談
```

定番パターンは [よく出るルール別の直し方](#よく出るルール別の直し方) を参照してください。

## ルール自体を変えたいときの優先順

定番パターンを除き、変更・無効化は相談前に変えず上から検討します。

```text
@nozomiishii/config 本体を直す（Issue 作成）
  ↓
利用側 eslint.config.ts（project/overrides）で調整
  ↓
対象 files を絞って緩和 / "off"（最終手段）
```

本体修正が必要な場合は [Issue を作成](https://github.com/nozomiishii/config/issues/new) します。

## よく出るルール別の直し方

次のパターンは事前承認済みのため相談せず適用できます。

### `n/no-process-env`

環境変数は除外済みの `**/env.ts`・`**/env.*.ts` へ集約します（[公式](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-env.md)）。一部だけ許可するなら `"off"` ではなく `allowedVariables` を使い、`ignores` も残します（`GLOB_SRC` は `@nozomiishii/config/eslint` から import）。

```ts
{
  files: [GLOB_SRC],
  ignores: ["**/env.ts", "**/env.*.ts"],
  name: "project/overrides",
  rules: {
    "n/no-process-env": ["error", { allowedVariables: ["HOME", "PATH"] }],
  },
}
```

### `process.exit()` の禁止

ログや I/O の強制終了を防ぐため `process.exitCode` を使います（[n/no-process-exit](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-exit.md)・[unicorn/no-process-exit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-process-exit.md)）。

```ts
// NG
process.exit(1);

// OK
process.exitCode = 1;
```

### `n/no-unsupported-features/node-builtins`

バージョン未指定だと `>=16.0.0` 扱いになります（[公式](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-unsupported-features/node-builtins.md)）。`engines` ではなく `devEngines.runtime` に書きます。

```json
{
  "devEngines": {
    "runtime": {
      "name": "node",
      "version": "<使用する Node.js バージョン>"
    }
  }
}
```

### `no-console`

`console.warn` と `console.error` は許可しています（[公式](https://eslint.org/docs/latest/rules/no-console)）。

```ts
// NG
console.log("started");

// OK
process.stdout.write("started\n");
```
