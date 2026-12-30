---
title: "cloudflare-preview"
description: "Cloudflare Workers の PR プレビュー作成・削除を行う cloudflare-preview.yaml と cloudflare-preview-cleanup.yaml の使い方と設計をまとめています。"
tags:
  - github-actions
  - cloudflare
aliases:
  - cloudflare-preview.yaml
  - cloudflare-preview-cleanup.yaml
  - cloudflare-preview の設計
---

Cloudflare Workers の PR プレビュー作成と削除を、[`cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview.yaml) と [`cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview-cleanup.yaml) の 2 本の reusable workflow で提供しています。内部の長い処理は自己リポジトリ参照（`$/`）の Composite Actions に分けています。

```text
PR 作成・push → cloudflare-preview.yaml
  ├─ $/.github/actions/cloudflare-preview-deploy   D1 作成・ビルド・deploy・古い D1 削除
  ├─ $/.github/actions/cloudflare-access-verify    Access 保護検証
  └─ $/.github/actions/pr-comment-upsert           PR コメント投稿・更新

PR クローズ   → cloudflare-preview-cleanup.yaml
  └─ $/.github/actions/cloudflare-preview-cleanup  preview 削除・一時 D1 削除
```

## 呼び出し例

### PR プレビュー作成

```yaml
# .github/workflows/ci.yaml 内
  cloudflare-preview:
    permissions:
      contents: read
      pull-requests: write
    uses: nozomiishii/config/.github/workflows/cloudflare-preview.yaml@<sha> # vX.Y.Z
    with:
      working-directory: apps/app
      d1-migrations-dir: drizzle # D1 を使わない場合は省略
      url-path: /docs # PR コメントの URL 末尾へパスを足したいときだけ指定
    secrets:
      OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### PR クローズ時の削除

```yaml
# .github/workflows/preview-cleanup.yaml
name: Preview Cleanup

on:
  pull_request:
    types: [closed]

permissions: {}

jobs:
  cloudflare-preview-cleanup:
    permissions:
      contents: read
    uses: nozomiishii/config/.github/workflows/cloudflare-preview-cleanup.yaml@<sha> # vX.Y.Z
    with:
      working-directory: apps/app
      d1: true # D1 を使わない場合は省略
    secrets:
      OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

## 設計方針

[Cloudflare Worker Previews](https://developers.cloudflare.com/workers/previews/resources/) は Durable Objects や Containers を Preview 単位で自動分離・自動削除しますが、D1 はまだ自動分離・自動削除に対応していません。その隙間を最小限のコードで埋める繋ぎとして組んでいます。

| 選択肢 | 採用 | 理由 |
| --- | --- | --- |
| Reusable workflow（窓口）+ `$/` の Composite Actions（内部部品） | 採用 | 利用側は `uses:` 1 回で済み、workflow 本体は処理の流れが読める長さに保てる |
| 1 つの workflow YAML に全処理を直書き | 見送り | bash が長くなり、処理の流れを追いにくい |
| Composite Actions のみ公開して利用側で組み立て | 見送り | 利用側の各リポジトリに毎回ビルド・認証・デプロイの YAML を書く手間が残る |

- 本リポジトリ自身も [`_docs-ci.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_docs-ci.yaml) と [`_docs-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_docs-preview-cleanup.yaml) で `apps/docs` のプレビューを Dogfood 検証しています。

## 運用仕様

`inputs`・`secrets`・`outputs` の全定義と既定値（`runs-on` の既定値 `ubuntu-slim` や `cloudflare-preview.yaml` の `outputs.preview-url` を含む）は、[`cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview.yaml) と [`cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview-cleanup.yaml) を参照してください。

- 呼び出し側リポジトリの `mise.toml` に `node`・`pnpm`・`op`・`jq`・`gh` が定義されており、対象アプリで `cf`（Cloudflare CLI）と `pnpm build --mode preview` を実行できる前提です。
  - ビルド時は `CLOUDFLARE_PREVIEW_BUILD=true` を渡します。`d1-migrations-dir` を指定したときは一時 D1 の `PREVIEW_D1_ID` と `PREVIEW_D1_NAME` も渡します。
- Cloudflare 認証情報は `1password/load-secrets-action` で `op://<リポジトリ名>/cloudflare/CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` を読み込みます。
- Worker 名と一時 D1 名のプレフィックスは `<working-directory>/package.json` の `name` から `@scope/` を除いた値で解決します。
  - `cloudflare-preview-cleanup.yaml` は `workers` で複数 Worker をカンマ区切り指定でき、`workflow_dispatch` 実行時は `pr-number` で対象 PR を指定できます。
- Worker シークレットは次の順で自動判定し、workflow の入力を増やしません。
  - `package.json` に `env:preview` スクリプトがあれば `pnpm --silent run env:preview` の `.env` 形式（`KEY="VALUE"`）の出力を `--secrets-file=/dev/stdin` へ渡します。動的トークン生成を伴うアプリ向けの逃げ道です。
  - `.env.preview` があれば `op inject -i .env.preview` の出力を渡します。
  - どちらも無ければ `--secrets-file` を付けません。
- 一時 D1 は常に 1 PR = 1 個に保ちます。
  - 同一 PR・同一 `working-directory` の実行は `concurrency`（`cancel-in-progress: false`）で直列化し、連続 push で別実行の D1 を誤削除しません。
  - 新しい D1 を作成して `cf previews deploy` で切り替えた直後に、同じ PR の古い一時 D1 を削除します。
  - PR 中に古い D1 が溜まらないため、日次 cron による全 PR 走査を持たず、PR クローズ時に該当 PR 番号の preview と D1 だけを削除します。
- `cloudflare-access-verify` はログにプレビュー URL 本体を出力せず、番号表記で結果を示します。

## 見直しのタイミング

Cloudflare 側で Preview 連動の D1 自動分離・自動削除が提供されたら、この workflow と内部 Composite Actions を廃止し、各プロジェクトから `cf previews deploy` を直接呼ぶ構成へ戻します。
