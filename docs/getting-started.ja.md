---
title: "はじめに"
description: "利用側リポジトリへ @nozomiishii/config を手動導入する手順、必要な peer 依存、推奨スクリプト、mise タスクをまとめています。"
tags:
  - getting-started
  - setup
aliases:
  - はじめに
  - 導入手順
  - getting-started
---

AI に導入を任せる場合はトップの [概要](/ja/docs) にあるプロンプトをそのまま貼れます。手動で導入する場合や導入仕様を確認する場合は、以下の手順を参照してください。

```text
必要な CLI 導入 → 設定ファイル配置 → scripts / mise 追加 → 共通 CI 追加 → 検査コマンド確認
```

## 使うツールと peer 依存を選ぶ

`@nozomiishii/config` 本体と、使うツールの peer 依存を追加します。`lefthook`・`gh`・`shellcheck`・`zizmor`・`"github:kjanat/actionlint"` は `mise.toml` の `[tools]`、それ以外は `devDependencies` に入れます。共通 CI の [recommended.yaml](/ja/docs/workflows/recommended) を使うリポジトリでは、JS / TS 以外のリポジトリも含めて `mise.toml` に `node`・`pnpm`・`lefthook`・`gh`・`shellcheck`・`zizmor`・`"github:kjanat/actionlint"`、ルート `package.json` に `@nozomiishii/config`・`@commitlint/cli`・`remark-cli`・`secretlint` を入れます。

| 設定 | 追加する peer 依存・CLI | 目安 |
| --- | --- | --- |
| [commitlint](/ja/docs/tools/commitlint) | `@commitlint/cli` | コミットメッセージ検査 |
| [ESLint](/ja/docs/tools/eslint) | `eslint`・`typescript` | JS / TS のコードがある |
| [lefthook](/ja/docs/tools/lefthook) | `lefthook`（`mise.toml`） | Git hook の自動実行（`dist/lefthook/recommended*.yaml` 利用時は `@commitlint/cli`・`remark-cli`・`secretlint` と `mise.toml` の `shellcheck`・`zizmor`・`"github:kjanat/actionlint"` も導入） |
| [oxfmt](/ja/docs/tools/oxfmt) | `oxfmt` | コード・設定の整形 |
| [remark](/ja/docs/tools/remark) | `remark-cli` | Markdown の書式検査 |
| secretlint | `secretlint` | 秘密情報のスキャン（設定ファイル不要で推奨ルールを実行） |
| [Storybook](/ja/docs/tools/storybook) | `storybook`・`vite`・フレームワーク（例: `@storybook/tanstack-react`） | UI カタログ |
| [TSConfig](/ja/docs/tools/tsconfig) | `typescript` | TypeScript を使用 |
| [Vitest（VRT）](/ja/docs/tools/storybook) | `vitest`・`@vitest/browser-playwright`・`playwright` | Storybook VRT・A11y テスト |

```bash
# 例: 上の表から使うツール分だけ選んで導入する
pnpm add -D @nozomiishii/config eslint oxfmt typescript
mise use lefthook
```

## 設定ファイルを置く

導入したツールに対応する設定ファイルだけを、上の表の各リンク先ページの手順どおりに配置します。ツール固有の要件も各ページで確認してください。

## `package.json` の推奨スクリプト

導入したツールに対応する行だけ追加します。`format` は `oxfmt`、`lint` は `eslint`、`lint:md` は `remark` とセットで追加します。

```json
{
  "scripts": {
    "eslint": "eslint --max-warnings=0",
    "format": "pnpm oxfmt --check .",
    "format:fix": "pnpm oxfmt .",
    "lint": "pnpm eslint .",
    "lint:fix": "pnpm eslint . --fix",
    "lint:md": "pnpm remark .",
    "lint:secret": "secretlint \"**/*\"",
    "oxfmt": "oxfmt",
    "remark": "remark --silently-ignore --no-stdout --quiet --ignore-path .gitignore --ignore-pattern .git",
    "storybook:build": "storybook build",
    "storybook:dev": "storybook dev",
    "test": "vitest",
    "tsc": "tsc"
  }
}
```

`.remarkignore` を使う場合や `.gitignore` の扱いは [remark](/ja/docs/tools/remark) を参照してください。

## `mise.toml` にセットアップタスクを足す

`lefthook` を使う場合は `[tasks.setup]` に `lefthook install` を含めます。

```toml
[tasks.setup]
description = "Install tools, dependencies, and git hooks"
run = '''
mise install
pnpm install
lefthook install
'''
```

## 共通 CI ワークフローを追加する

PR タイトル・秘密情報・Markdown・GitHub Actions の検査をローカルと同じ設定で CI 実行するため、`.github/workflows/recommended.yaml` を配置します。呼び出し例と入力パラメータは [recommended](/ja/docs/workflows/recommended)、その他のワークフローは [概要](/ja/docs) を参照してください。

## 完了の目安

- `lefthook` 導入時: `mise run setup` が通る
- 追加した `scripts` の検査・ビルド・テストコマンドがエラーなく通る（Vitest 確認時は `pnpm test --run --project storybook`、`commitlint` 導入時は `pnpm exec commitlint --last`）

## 関連ドキュメント

- [パッケージ設計](/ja/docs/maintenance/package-design)
- [ワークフロー設計](/ja/docs/maintenance/workflow-design)
- [リリース運用](/ja/docs/maintenance/release-operations)
- [ESLint トラブルシューティング](/ja/docs/tools/eslint/troubleshooting)
