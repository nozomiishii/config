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
[1] 必要な CLI だけ導入 → [2] 設定ファイル配置 → [3] scripts / mise 追加 → [4] 検査コマンド確認
```

## 使うツールと peer 依存を選ぶ

`@nozomiishii/config` 本体と、使うツールの peer 依存を追加します。`lefthook` は `mise.toml` の `[tools]`、それ以外は `devDependencies` に入れます。

| 設定 | 追加する peer 依存・CLI | 目安 |
| --- | --- | --- |
| [commitlint](/ja/docs/commitlint) | `@commitlint/cli` | コミットメッセージ検査 |
| [ESLint](/ja/docs/eslint) | `eslint`・`typescript` | JS / TS のコードがある |
| [lefthook](/ja/docs/lefthook) | `lefthook`（`mise.toml`） | Git hook の自動実行 |
| [oxfmt](/ja/docs/oxfmt) | `oxfmt` | コード・設定の整形 |
| [remark](/ja/docs/remark) | `remark-cli` | Markdown の書式検査 |
| [Storybook](/ja/docs/storybook) | `storybook`・`vite`・フレームワーク（例: `@storybook/tanstack-react`） | UI カタログ |
| [TSConfig](/ja/docs/tsconfig) | `typescript` | TypeScript を使用 |
| [Vitest（VRT）](/ja/docs/storybook) | `vitest`・`@vitest/browser-playwright`・`playwright` | Storybook VRT・A11y テスト |

```bash
# 例: 全ツールを入れる場合
pnpm add -D @nozomiishii/config @commitlint/cli eslint oxfmt remark-cli storybook @storybook/tanstack-react typescript vite vitest @vitest/browser-playwright playwright
mise use lefthook
```

## 設定ファイルを置く

導入したツールに対応する設定ファイルだけを、上の表の各リンク先ページの手順どおりに配置します。ツール固有の要件（Storybook の `pnpm-workspace.yaml`、`remark` の `"type": "module"`、`lefthook` の `.yaml` 拡張子など）も各ページで確認してください。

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
    "oxfmt": "oxfmt",
    "remark": "remark --silently-ignore --no-stdout --quiet --ignore-path .gitignore --ignore-pattern .git",
    "storybook:build": "storybook build",
    "storybook:dev": "storybook dev",
    "test": "vitest",
    "tsc": "tsc"
  }
}
```

`.remarkignore` を使う場合やルートに `.gitignore` が無い場合は `--ignore-path .gitignore` を外します。`.remarkignore` を使うときは `.gitignore` の必要パターンも移します。詳細は [remark](/ja/docs/remark) を参照してください。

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

## 完了の目安

- `lefthook` 導入時: `mise run setup` が通る
- 導入ツールの検査（`pnpm format`・`pnpm lint`・`pnpm lint:md`・`pnpm tsc`・`pnpm exec commitlint --last`）が通る
- Storybook / Vitest 導入時: `pnpm storybook:build` と `pnpm test --run --project storybook` が通る

## 関連ドキュメント

- [パッケージ設計](/ja/docs/package-design)
- [ESLint トラブルシューティング](/ja/docs/eslint/troubleshooting)
- [リリース運用](/ja/docs/release-operations)
