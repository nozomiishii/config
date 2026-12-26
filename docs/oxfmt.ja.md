---
title: "oxfmt"
description: "@nozomiishii/config/oxfmt の使い方、除外パターン、package.json の並び替え設定をまとめています。"
tags:
  - oxfmt
  - formatter
aliases:
  - oxfmt設定
  - sortPackageJson
---

`@nozomiishii/config/oxfmt` は [Oxfmt](https://oxc.rs/docs/guide/usage/formatter/config-file-reference) 向けの共有フォーマッタ設定です。

## 設定ファイル

`oxfmt.config.ts` に次の 1 行を置きます。

```ts
export { default } from "@nozomiishii/config/oxfmt";
```

設定を上書きする場合は `defineConfig` で展開します。

```ts
import config from "@nozomiishii/config/oxfmt";
import { defineConfig } from "oxfmt";

export default defineConfig({
  ...config,
});
```

## 含まれる設定

### `ignorePatterns`

- `"**/routeTree.gen.ts"`
  - TanStack Router が route 変更のたびに自動生成・上書きするため除外します。
- `"*.md"`・`"*.mdx"`
  - Markdown の検査は `remark` で行うため除外します（[remark](/ja/docs/remark)）。
- `"**/.claude/settings.json"`
  - Claude Code がフォーマットを上書きするため除外します。

### `sortPackageJson`

- `{ sortScripts: true }`
  - `package.json` のキーと `scripts` をアルファベット順に揃えます。
