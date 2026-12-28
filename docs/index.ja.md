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

8 ツールの共有設定を単一 npm パッケージ `@nozomiishii/config` にまとめた設定集です。

## AI で導入する

AI コーディングアプリのチャット欄へ下のプロンプトを貼ると、リポジトリの構成に合うツールと設定ファイルだけを導入できます。

```text
このリポジトリに @nozomiishii/config を導入してください。
https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md の手順に従って、このリポジトリの構成に合うツールと設定ファイルを選び、インストール・設定ファイル配置・package.json scripts 追加・動作確認まで行ってください。
```

複数のリポジトリで繰り返し使う場合は、グローバルへ登録しておくと `/nozomiishii-config-setup` などで呼べます。

```bash
npx skills add nozomiishii/config --skill nozomiishii-config-setup -g
```

手動で導入する場合や必要な peer 依存の一覧は [はじめに](/ja/docs/getting-started) を参照してください。

## 含まれる設定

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

## 設計・運用

- [導入スキル](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): AI 導入で参照する `nozomiishii-config-setup` 手順書
- [Storybook 再利用ワークフロー](/ja/docs/storybook): VRT・Preview・本番配信用の GitHub Actions
- [パッケージ設計](/ja/docs/package-design): 単一パッケージ・`peerDependenciesMeta`・`src/` と `dist/` 分離
- [リリース運用](/ja/docs/release-operations): Release Please 設定意図と npm OIDC 公開
