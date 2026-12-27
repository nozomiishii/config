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

8 ツールの共有設定を 1 パッケージ（`@nozomiishii/config`）にまとめた設定集です。

```text
@nozomiishii/config（npm）
├── dist/            設定ファイル本体（subpath で読み込む）
└── skills/          AI エージェント向け導入スキル

利用側リポジトリ
├── 必要な CLI のみ導入（lefthook は mise.toml、他は devDependencies）
└── 設定ファイルで @nozomiishii/config/* を展開・上書き
```

## 含まれる設定

| ツール | 参照先 | 必要な peer 依存 | ドキュメント |
| --- | --- | --- | --- |
| [commitlint](https://commitlint.js.org) | `@nozomiishii/config/commitlint` | `@commitlint/cli` | [commitlint](/ja/docs/commitlint) |
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | `eslint`・`typescript` | [ESLint](/ja/docs/eslint) / [トラブルシューティング](/ja/docs/eslint/troubleshooting) |
| [lefthook](https://github.com/evilmartians/lefthook) | `node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml` | なし（`mise` 等） | [lefthook](/ja/docs/lefthook) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | `@nozomiishii/config/oxfmt` | `oxfmt` | [oxfmt](/ja/docs/oxfmt) |
| [remark](https://remark.js.org) | `@nozomiishii/config/remark` | `remark-cli` | [remark](/ja/docs/remark) |
| [Storybook](https://storybook.js.org) | `@nozomiishii/config/storybook/{main,preview,manager,vitest.setup}` | `storybook`・`msw` | [Storybook・Vitest](/ja/docs/storybook) |
| [TSConfig](https://www.typescriptlang.org/tsconfig) | `@nozomiishii/config/tsconfig` | `typescript` | [TSConfig](/ja/docs/tsconfig) |
| [Vitest](https://vitest.dev) | `@nozomiishii/config/vitest` | `vitest`・`@vitest/browser-playwright`・`playwright` | [Storybook・Vitest](/ja/docs/storybook) |

## 再利用ワークフロー

Storybook VRT と Cloudflare Workers 配信用の reusable workflow です（安定後に [nozomiishii/workflows](https://github.com/nozomiishii/workflows) へ切り出し予定）。

| ワークフロー | 用途 |
| --- | --- |
| [storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) | Vitest で全 story の VRT・A11y 検証、基準画像の自動 commit・push |
| [storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) | PR ごとの Storybook Preview 配信・Access 検証・URL コメント |
| [storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) | `main` マージ時の Storybook 本番配信・Access 検証 |

## 全体と運用

- [はじめに](/ja/docs/getting-started): 導入手順・peer 依存・Agent Skill の使い方
- [導入スキル（nozomiishii-config-setup）](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): AI で導入する手順書
- [パッケージ設計](/ja/docs/package-design): 単一パッケージ・`peerDependenciesMeta`・`src/` と `dist/` 分離
- [リリース運用](/ja/docs/release-operations): Release Please 設定意図と npm OIDC 公開
