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

導入手順と必要な peer 依存は [はじめに](/ja/docs/getting-started) にまとめています。

| ツール | 参照先 | ドキュメント |
| --- | --- | --- |
| [commitlint](https://commitlint.js.org) | `@nozomiishii/config/commitlint` | [commitlint](/ja/docs/commitlint) |
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | [ESLint](/ja/docs/eslint) / [トラブルシューティング](/ja/docs/eslint/troubleshooting) |
| [lefthook](https://github.com/evilmartians/lefthook) | `node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml` | [lefthook](/ja/docs/lefthook) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | `@nozomiishii/config/oxfmt` | [oxfmt](/ja/docs/oxfmt) |
| [remark](https://remark.js.org) | `@nozomiishii/config/remark` | [remark](/ja/docs/remark) |
| [Storybook](https://storybook.js.org) | `@nozomiishii/config/storybook/{main,preview,manager,vitest.setup}` | [Storybook・Vitest](/ja/docs/storybook) |
| [TSConfig](https://www.typescriptlang.org/tsconfig) | `@nozomiishii/config/tsconfig` | [TSConfig](/ja/docs/tsconfig) |
| [Vitest](https://vitest.dev) | `@nozomiishii/config/vitest` | [Storybook・Vitest](/ja/docs/storybook) |

## 全体と運用

- [はじめに](/ja/docs/getting-started): 導入手順・peer 依存・Agent Skill の使い方
- [導入スキル（nozomiishii-config-setup）](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): AI で導入する手順書
- [Storybook 再利用ワークフロー](/ja/docs/storybook): VRT・Preview・本番配信用の GitHub Actions
- [パッケージ設計](/ja/docs/package-design): 単一パッケージ・`peerDependenciesMeta`・`src/` と `dist/` 分離
- [リリース運用](/ja/docs/release-operations): Release Please 設定意図と npm OIDC 公開
