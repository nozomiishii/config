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

[Oxfmt](https://oxc.rs/docs/guide/usage/formatter/config-file-reference) 向けの共有フォーマッタ設定です。

## 設定ファイル

```ts
// oxfmt.config.ts
export { default } from "@nozomiishii/config/oxfmt";
```

```ts
// 上書きする場合
import config from "@nozomiishii/config/oxfmt";
import { defineConfig } from "oxfmt";

export default defineConfig({
  ...config,
});
```

## 含まれる設定

```ts
import type { OxfmtConfig } from "oxfmt";

export default {
  ignorePatterns: [
    // TanStack Router が route 変更のたびに自動生成・上書きするため
    "**/routeTree.gen.ts",
    // Markdown の検査は remark で行うため
    "*.md",
    "*.mdx",
    // Claude Code がフォーマットを上書きするため
    "**/.claude/settings.json",
    // mise lock が生成するロックファイルを書き換えるとハッシュ検証が壊れるため
    "**/.mise/locks/**",
  ],
  sortPackageJson: {
    // package.json のキーと scripts をアルファベット順に整列する
    sortScripts: true,
  },
} satisfies OxfmtConfig;
```

Markdown 検査の詳細は [remark](/ja/docs/tools/remark) を参照してください。
