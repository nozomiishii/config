---
title: "概要"
description: "lint・format・型チェック・テスト・Git hook の共有設定と、GitHub Actions の reusable workflow をまとめたリポジトリ。"
tags:
  - index
aliases:
  - 概要
  - ドキュメント一覧
  - docs
---

開発ツールの共有設定（npm パッケージ `@nozomiishii/config`）と、GitHub Actions の reusable workflow をまとめて提供しています。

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
| [commitlint](https://commitlint.js.org) | `@nozomiishii/config/commitlint` | [commitlint](/ja/docs/tools/commitlint) |
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | [ESLint](/ja/docs/tools/eslint) |
| [lefthook](https://github.com/evilmartians/lefthook) | `node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml` | [lefthook](/ja/docs/tools/lefthook) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | `@nozomiishii/config/oxfmt` | [oxfmt](/ja/docs/tools/oxfmt) |
| [remark](https://remark.js.org) | `@nozomiishii/config/remark` | [remark](/ja/docs/tools/remark) |
| [Storybook](https://storybook.js.org) | `@nozomiishii/config/storybook/*` | [Storybook・Vitest](/ja/docs/tools/storybook) |
| [TSConfig](https://www.typescriptlang.org/tsconfig) | `@nozomiishii/config/tsconfig` | [TSConfig](/ja/docs/tools/tsconfig) |
| [Vitest](https://vitest.dev) | `@nozomiishii/config/vitest` | [Storybook・Vitest](/ja/docs/tools/storybook) |

## 含まれるワークフロー

`.github/workflows/` から全リポジトリ向けの reusable workflow を提供しています。呼び出し側はコミット SHA で固定し、同じ行のコメントにタグ名（`# vX.Y.Z`）を添えると Renovate が更新 PR を作成します。

| ワークフロー | 主な用途 | ドキュメント |
| --- | --- | --- |
| [`_recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_recommended.yaml) | PR タイトル・秘密情報・Markdown・GitHub Actions の一括検証 | [recommended](/ja/docs/workflows/recommended) |
| [`_release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_release-please.yaml) | Release Please 実行と `CHANGELOG.md` の自動整形 | [release-please](/ja/docs/workflows/release-please) |
| [`_cloudflare-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-deploy.yaml) | Cloudflare Workers の本番ビルド・D1 migration・配信・疎通確認・自動ロールバック | [cloudflare-deploy](/ja/docs/workflows/cloudflare-deploy) |
| [`_cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview.yaml) | Cloudflare Workers の PR プレビュー配信・Access 検証・URL コメント | [cloudflare-preview](/ja/docs/workflows/cloudflare-preview) |
| [`_cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview-cleanup.yaml) | PR クローズ時の Cloudflare プレビューと一時 D1 の削除 | [cloudflare-preview](/ja/docs/workflows/cloudflare-preview) |
| [`_storybook-test.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-test.yaml) | Storybook の VRT・A11y 検証と基準画像の自動更新 | [Storybook・Vitest](/ja/docs/tools/storybook) |
| [`_storybook-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-preview.yaml) | Storybook の Workers プレビュー配信・Access 検証・URL コメント | [Storybook・Vitest](/ja/docs/tools/storybook) |
| [`_storybook-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-deploy.yaml) | Storybook の Workers 本番配信・Access 検証 | [Storybook・Vitest](/ja/docs/tools/storybook) |

## 含まれるアクション

`.github/actions/` から各リポジトリの CD ワークフロー内で組み合わせる Composite Actions を提供しています。

| アクション | 主な用途 | ドキュメント |
| --- | --- | --- |
| [`_cloudflare-health-check`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-health-check/action.yaml) | デプロイ後の HTTPS 疎通確認（Cloudflare Access 対応） | [cloudflare-deploy](/ja/docs/workflows/cloudflare-deploy) |
| [`_cloudflare-rollback`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/action.yaml) | Cloudflare Workers の直前 deployment へのロールバック | [cloudflare-deploy](/ja/docs/workflows/cloudflare-deploy) |

## メンテナンス

- [導入スキル](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): AI 導入で参照する `nozomiishii-config-setup` 手順書
- [パッケージ設計](/ja/docs/maintenance/package-design): 単一パッケージ・`peerDependenciesMeta`・`src/` と `dist/` 分離
- [ワークフロー設計](/ja/docs/maintenance/workflow-design): ワークフローのファイル命名・パターン選定・Job 命名規則
- [リリース運用](/ja/docs/maintenance/release-operations): Release Please 設定意図と npm OIDC 公開
