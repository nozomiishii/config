---
title: "概要"
description: "commitlint・ESLint・lefthook・oxfmt・remark・Storybook・TypeScript・Vitest の共有設定を 1 つのパッケージにまとめた設定集。"
tags:
  - index
aliases:
  - 概要
  - ドキュメント一覧
  - docs
---

`@nozomiishii/config` の構成・導入方法・各ツールの設定意図をまとめています。

## 全体と運用

- [はじめに](/ja/docs/getting-started): 利用側リポジトリへ `@nozomiishii/config` を導入する手順、必要な peer 依存、Agent Skill の使い方
- [導入スキル（nozomiishii-config-setup）](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): 利用側リポジトリへ `@nozomiishii/config` を導入する Agent Skill
- [パッケージ設計](/ja/docs/package-design): 1 パッケージにまとめた理由、`peerDependenciesMeta`、`src/` と `dist/` の分離
- [リリース運用](/ja/docs/release-operations): Release Please の設定意図（`include-component-in-tag: false` 等）と npm 公開の流れ

## ツール別の設定

- [commitlint](/ja/docs/commitlint)（`@nozomiishii/config/commitlint`）
  - コミットメッセージの既定ルールと上書き方法
  - 必要な peer 依存: `@commitlint/cli`
  - 公式: [commitlint](https://commitlint.js.org)
- [ESLint](/ja/docs/eslint)（`@nozomiishii/config/eslint`）
  - プリセット構成、ルール方針、import 拡張子と JSDoc の設計判断
  - エラーの直し方とよくある対応パターンは [トラブルシューティング](/ja/docs/eslint/troubleshooting)
  - 必要な peer 依存: `eslint`・`typescript`
  - 公式: [ESLint](https://eslint.org/)
- [lefthook](/ja/docs/lefthook)（`node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml`）
  - 使えるフラグメント一覧、`extends` の落とし穴、共有方式の選定理由
  - 必要な peer 依存: なし（`mise` 等で導入）
  - 公式: [lefthook](https://github.com/evilmartians/lefthook)
- [oxfmt](/ja/docs/oxfmt)（`@nozomiishii/config/oxfmt`）
  - 使い方、除外パターン、`package.json` の並び替え設定
  - 必要な peer 依存: `oxfmt`
  - 公式: [oxfmt](https://oxc.rs/docs/guide/usage/formatter)
- [remark](/ja/docs/remark)（`@nozomiishii/config/remark`）
  - `remark` を選んだ理由、7 ルールの内容と理由、無効化方法
  - 必要な peer 依存: `remark-cli`
  - 公式: [remark](https://remark.js.org)
- [Storybook・Vitest](/ja/docs/storybook)（`@nozomiishii/config/storybook/{main,preview,manager,vitest.setup}`・`@nozomiishii/config/vitest`）
  - 基本セットアップ、設計のポイント、同梱 reusable workflow
  - 必要な peer 依存: Storybook は `storybook`、Vitest は `vitest`・`@vitest/browser-playwright`・`playwright`
  - 公式: [Storybook](https://storybook.js.org) / [Vitest](https://vitest.dev)
- [TSConfig](/ja/docs/tsconfig)（`@nozomiishii/config/tsconfig`）
  - 5 つのバリアントの選び方と各オプションの意図
  - 必要な peer 依存: `typescript`
  - 公式: [TSConfig](https://www.typescriptlang.org/tsconfig)

## 再利用ワークフロー

Storybook の VRT と Cloudflare Workers 配信用の GitHub Actions reusable workflow も同梱しています（安定後に [nozomiishii/workflows](https://github.com/nozomiishii/workflows) へ切り出し予定）。

- [storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml): Vitest による全 story の VRT・A11y 検証と基準画像の自動 commit・push
- [storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml): PR ごとの Storybook Preview 配信・Cloudflare Access 検証・PR コメント
- [storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml): `main` マージ時の Storybook 本番配信・Cloudflare Access 検証
