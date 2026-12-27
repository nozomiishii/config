---
name: nozomiishii-config-setup
description: >-
  リポジトリへ @nozomiishii/config（commitlint・ESLint・lefthook・oxfmt・remark・Storybook・TSConfig・Vitest）を導入・初期設定するときに使う。対象リポジトリの構成確認、必要な peer 依存のインストール、設定ファイル配置、package.json scripts 追加、動作確認までを行う。
---

# nozomiishii-config-setup

対象リポジトリに `@nozomiishii/config` を導入し、構成に合うツールだけが正しく動く状態にする。

## 守る条件

- 先に対象リポジトリのフレームワーク・パッケージマネージャ・既存設定ファイルの有無を確認する。
- このリポジトリで実際に使うツールの CLI だけを導入し、不要なツールは入れない。
- 既存の設定ファイルがある場合は、プロジェクト固有のルールや除外設定を消さないよう差分を確認してから置き換える。
- CLI 一覧・設定ファイル例・固有の注意点はドキュメントを参照し、記憶や推測で補わない。

## 参照するドキュメント

AI エージェント向けには生 Markdown を返す `llms.txt` / `llms.mdx` を優先して取得する。

- ドキュメント一覧: [llms.txt](https://config.nozomiishii.dev/llms.txt)
- 導入手順・peer 依存・推奨 `scripts`・`mise.toml`: [getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md)（ブラウザ向け: [はじめに](https://config.nozomiishii.dev/ja/docs/getting-started)）
- 各ツールの設定例と固有の注意点（生 Markdown）:
  - [commitlint.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/commitlint.md) / [eslint.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/eslint.md) / [lefthook.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/lefthook.md) / [oxfmt.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/oxfmt.md) / [remark.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/remark.md) / [storybook.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/storybook.md) / [tsconfig.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/tsconfig.md)
- オフライン環境では、インストール済みの `node_modules/@nozomiishii/config/package.json`（`exports`・`peerDependencies`）と `dist/` から確認できる範囲のみ参照する。オンラインドキュメントへアクセスできず推奨 `scripts`・`mise.toml`・ツール固有の設定手順を確認できない場合は、推測で補わずユーザーへ確認して止める。

## 導入の流れ

- 対象リポジトリの構成を確認し、[getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md) の表に沿って `@nozomiishii/config` と使うツールの CLI だけを導入する。
- 導入したツールに対応する設定ファイルだけを、各ツールページの手順どおりに配置する。
  - ツール固有の要件（Storybook の `pnpm-workspace.yaml` や `msw` の扱い、`lefthook` のファイル名やフラグメント併用禁止など）も各ページで確認して反映する。
- [getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md) に沿って `package.json` の `scripts` と、必要なら `mise.toml` の `[tasks.setup]` を追加する。
- 完了条件のコマンドを実行して動作を確かめる。

## 完了条件

- `lefthook` を導入した場合は `mise run setup`（`lefthook install`）が成功している。
- 導入したツールの検査コマンド（`pnpm format`・`pnpm lint`・`pnpm lint:md`・`pnpm tsc`・`pnpm exec commitlint --last`）がすべてエラーなく通っている。
- Storybook / Vitest を導入した場合は `pnpm storybook:build` と `pnpm test --run --project storybook` が成功している。
