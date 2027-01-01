---
name: nozomiishii-config-setup
description: >-
  リポジトリへ @nozomiishii/config（ESLint・oxfmt・TSConfig など開発ツールの共有設定と GitHub Actions reusable workflow）を導入・初期設定するときに使う。対象リポジトリの構成確認、必要な peer 依存のインストール、設定ファイル・ワークフロー配置、package.json scripts 追加、動作確認までを行う。
---

# nozomiishii-config-setup

対象リポジトリに `@nozomiishii/config` を導入し、構成に合うツールだけが正しく動く状態にする。

## 守る条件

- 先に対象リポジトリのフレームワーク・パッケージマネージャ・既存設定ファイルの有無を確認する。
- このリポジトリで実際に使うツールの peer 依存・CLI だけを導入し、不要なツールは入れない。
- 既存の設定ファイルがある場合は、プロジェクト固有のルールや除外設定を消さないよう差分を確認してから置き換える。
- CLI 一覧・設定ファイル例・固有の注意点はドキュメントを参照し、記憶や推測で補わない。

## 参照するドキュメント

AI エージェント向けには生 Markdown を返す `llms.txt` / `llms.mdx` を優先して取得する。

- ドキュメント一覧（各ツール・ワークフローページの `.md` URL を取得）: [llms.txt](https://config.nozomiishii.dev/llms.txt)
- 導入手順・peer 依存・推奨 `scripts`・`mise.toml`: [getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md)
- 共通 CI ワークフロー（`_recommended.yaml`）: [recommended.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/workflows/recommended.md)
- オフライン環境では、インストール済みの `node_modules/@nozomiishii/config/package.json`（`exports`・`peerDependencies`）と `dist/` から確認できる範囲のみ参照する。オンラインドキュメントへアクセスできず推奨 `scripts`・`mise.toml`・ツール固有の設定手順を確認できない場合は、推測で補わずユーザーへ確認して止める。

## 導入の流れ

- 対象リポジトリの構成を確認し、[getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md) の表に沿って `@nozomiishii/config` と使うツールの peer 依存・CLI だけを導入する。
  - 共通 CI（`_recommended.yaml`）を使う場合は JS / TS 以外のリポジトリも含め、[getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md) と [recommended.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/workflows/recommended.md) の前提に沿って必要なツールを導入する。
- 導入したツールに対応する設定ファイルだけを、[llms.txt](https://config.nozomiishii.dev/llms.txt) から辿れる各ツールページの手順どおりに配置する。
  - ツール固有の要件や注意点も各ページで確認して反映する。
- [getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md) に沿って `package.json` の `scripts` と、必要なら `mise.toml` の `[tasks.setup]` を追加する。
- 共通 CI やリリース自動化を使う場合は、[recommended.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/workflows/recommended.md) など [llms.txt](https://config.nozomiishii.dev/llms.txt) 配下のワークフローページに沿って `.github/workflows/` を配置する。
- 完了条件を満たすかコマンドを実行して確かめる。

## 完了条件

- [getting-started.md](https://config.nozomiishii.dev/llms.mdx/ja/docs/getting-started.md) の「完了の目安」に従い、導入した全ツールのセットアップ・検査・ビルド・テストコマンドがエラーなく通っている。
