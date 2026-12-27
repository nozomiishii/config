---
title: "はじめに"
description: "利用側リポジトリへ @nozomiishii/config を導入する手順、必要な peer 依存、Agent Skill の使い方をまとめています。"
tags:
  - getting-started
  - setup
aliases:
  - はじめに
  - 導入手順
  - getting-started
---

```text
[1] 必要な CLI だけ導入 → [2] 設定ファイル配置 → [3] scripts / mise 追加 → [4] 検査コマンド確認
```

## 使うツールと CLI を選ぶ

`lefthook` は `mise.toml` の `[tools]`、それ以外は `devDependencies` に入れます。各ツールの設定ファイル例と固有の要件は、表のリンク先ページを参照してください。

| 設定 | 追加する CLI | 目安 |
| --- | --- | --- |
| [commitlint](/ja/docs/commitlint) | `@commitlint/cli` | コミットメッセージ検査 |
| [ESLint](/ja/docs/eslint) | `eslint`・`typescript` | JS / TS のコードがある |
| [lefthook](/ja/docs/lefthook) | `lefthook`（`mise.toml`） | Git hook の自動実行 |
| [oxfmt](/ja/docs/oxfmt) | `oxfmt` | コード・設定の整形 |
| [remark](/ja/docs/remark) | `remark-cli` | Markdown の書式検査 |
| [Storybook](/ja/docs/storybook) | `storybook`・フレームワーク（例: `@storybook/tanstack-react`） | UI カタログ |
| [TSConfig](/ja/docs/tsconfig) | `typescript` | TypeScript を使用 |
| [Vitest（VRT）](/ja/docs/storybook) | `vitest`・`@vitest/browser-playwright`・`playwright` | Storybook VRT・A11y テスト |

```bash
# 例: 全ツールを入れる場合
pnpm add -D @nozomiishii/config @commitlint/cli eslint oxfmt remark-cli storybook @storybook/tanstack-react typescript vitest @vitest/browser-playwright playwright
mise use lefthook
```

## AI エージェントで導入する

[導入スキル（nozomiishii-config-setup）](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md) を使うと、構成に合う設定だけ自動で配置できます。チャット欄へそのまま貼って実行できます。

```text
このリポジトリに @nozomiishii/config を導入してください。
https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md の手順に従って、このリポジトリの構成に合うツールと設定ファイルを選び、インストール・設定ファイル配置・package.json scripts 追加・動作確認まで行ってください。
```

繰り返し使う場合はグローバル登録します（`/nozomiishii-config-setup` で呼べます）。

```bash
npx skills add nozomiishii/config --skill nozomiishii-config-setup -g
```

## `package.json` の推奨スクリプト

導入したツールに対応する行だけ追加します。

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

`.remarkignore` を使う場合やルートに `.gitignore` が無い場合は `--ignore-path .gitignore` を外します（`.remarkignore` 使用時は `.gitignore` の必要パターンも移します。詳細は [remark](/ja/docs/remark)）。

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

- `mise run setup`（`lefthook` 導入時）が通る
- 導入ツールの検査（`pnpm format`・`pnpm lint`・`pnpm lint:md`・`pnpm tsc`・`pnpm exec commitlint --last`）が通る
- `pnpm storybook:build` と `pnpm test --run --project storybook`（Storybook / Vitest 導入時）が通る

## 関連ドキュメント

- [パッケージ設計](/ja/docs/package-design)
- [ESLint](/ja/docs/eslint)
- [Storybook・Vitest](/ja/docs/storybook)
- [TSConfig](/ja/docs/tsconfig)
