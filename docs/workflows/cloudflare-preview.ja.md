---
title: "cloudflare-preview"
description: "Cloudflare Workers の PR プレビュー作成・削除を行う _cloudflare-preview.yaml と _cloudflare-preview-cleanup.yaml の使い方と設計をまとめています。"
tags:
  - github-actions
  - cloudflare
aliases:
  - _cloudflare-preview.yaml
  - _cloudflare-preview-cleanup.yaml
  - cloudflare-preview の設計
  - preview の D1 管理
  - PREVIEW_D1_ID
---

Cloudflare Workers の PR プレビュー作成と削除を、[`_cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview.yaml) と [`_cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview-cleanup.yaml) の 2 本の reusable workflow で提供しています。内部の長い処理は自己リポジトリ参照（`$/`）の Composite Actions に分けています。

```text
PR 作成・push → _cloudflare-preview.yaml
  ├─ $/.github/actions/cloudflare-d1-migrations-guard 取り込み済み D1 migration の書き換え検知（D1 指定時）
  ├─ $/.github/actions/cloudflare-preview-deploy      D1 作成・ビルド・deploy・古い D1 削除
  ├─ $/.github/actions/cloudflare-access-verify       Access 保護検証
  └─ $/.github/actions/pr-comment-upsert              PR コメント投稿・更新

PR クローズ   → _cloudflare-preview-cleanup.yaml
  └─ $/.github/actions/cloudflare-preview-cleanup     preview 削除・一時 D1 削除
```

## 呼び出し例

### PR プレビュー作成

```yaml
# .github/workflows/ci.yaml 内
cloudflare-preview:
  permissions:
    contents: read
    pull-requests: write
  uses: nozomiishii/config/.github/workflows/_cloudflare-preview.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/app
    d1-migrations-dir: drizzle # D1 を使わない場合は省略
    url-path: /docs # PR コメントの URL 末尾へパスを足したいときだけ指定
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### PR クローズ時の削除

```yaml
# .github/workflows/cloudflare-preview-cleanup.yaml
name: Preview Cleanup

on:
  pull_request:
    types: [closed]

permissions: {}

jobs:
  cloudflare-preview-cleanup:
    permissions:
      contents: read
    uses: nozomiishii/config/.github/workflows/_cloudflare-preview-cleanup.yaml@<sha> # vX.Y.Z
    with:
      working-directory: apps/app
      d1: true # D1 を使わない場合は省略
    secrets:
      OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

## 設計方針

[Cloudflare Worker Previews](https://developers.cloudflare.com/workers/previews/resources/) は Durable Objects や Containers を Preview 単位で自動分離・自動削除しますが、D1 はまだ自動分離・自動削除に対応していません。その隙間を最小限のコードで埋める繋ぎとして組んでいます。

| 選択肢 | 採否 | 理由 |
| --- | --- | --- |
| Reusable workflow（窓口）+ `$/` の Composite Actions（内部部品） | 採用 | 利用側は `uses:` 1 回で済み、workflow 本体は処理の流れが読める長さに保てる |
| 1 つの workflow YAML に全処理を直書き | 見送り | bash が長くなり、処理の流れを追いにくい |
| Composite Actions のみ公開して利用側で組み立て | 見送り | 利用側の各リポジトリに毎回ビルド・認証・デプロイの YAML を書く手間が残る |

- 本リポジトリ自身も [`docs-ci.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-ci.yaml) と [`docs-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-preview-cleanup.yaml) で `apps/docs` のプレビューを検証しています。

## 運用仕様

`inputs`・`secrets`・`outputs` の全定義と既定値（`runs-on` の既定値 `ubuntu-slim` や `_cloudflare-preview.yaml` の `outputs.preview-url` を含む）は、[`_cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview.yaml) と [`_cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview-cleanup.yaml) を参照してください。

- 呼び出し側リポジトリの `mise.toml` に `node`・`pnpm`・`op`・`jq`・`gh` が定義されており、対象アプリで `cf`（Cloudflare CLI）と `pnpm build --mode preview` を実行できる前提です。
  - ビルド時は `CLOUDFLARE_PREVIEW_BUILD=true` を渡します。`d1-migrations-dir` を指定したときは一時 D1 の `PREVIEW_D1_ID` と `PREVIEW_D1_NAME` も渡します。
- Cloudflare 認証情報は `1password/load-secrets-action` で `op://<リポジトリ名>/cloudflare/CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` を読み込みます。
- Worker 名と一時 D1 名のプレフィックスは `<working-directory>/package.json` の `name` から `@scope/` を除いた値で解決します。
  - `_cloudflare-preview-cleanup.yaml` は `workers` で複数 Worker をカンマ区切り指定でき、`workflow_dispatch` 実行時は `pr-number` で対象 PR を指定できます。
- Worker シークレットは次の順で自動判定し、workflow の入力を増やしません。
  - `package.json` に `env:preview` スクリプトがあれば `pnpm --silent run env:preview` の `.env` 形式（`KEY="VALUE"`）の出力を `--secrets-file=/dev/stdin` へ渡します。動的トークン生成を伴うアプリ向けの逃げ道です。
  - `.env.preview` があれば `op inject -i .env.preview` の出力を渡します。
  - どちらも無ければ `--secrets-file` を付けません。
- 一時 D1 は常に 1 PR = 1 個に保ちます。
  - 同一 PR・同一 `working-directory` の実行は `concurrency`（`cancel-in-progress: false`）で直列化し、連続 push で別実行の D1 を誤削除しません。
  - シークレット展開を D1 作成より前に済ませ、シークレット取得失敗時に不要な D1 を作らないようにしています。
  - DB 名は `<app>-pr<PR番号>-run<実行番号>-<試行回数>`（例: `app-pr12-run345-1`）で作成し、`<d1-migrations-dir>/*/migration.sql` を優先して適用します。該当ファイルが無いときは `<d1-migrations-dir>/*.sql` を使います。
  - `d1-migrations-dir` を指定したときはビルド前に `cloudflare-d1-migrations-guard` が `HEAD^1..HEAD` の差分を確認し、既に取り込み済みの `<dir>/*/migration.sql`・`<dir>/*.sql` の変更・削除・リネームをエラーで止めます（新規追加や `snapshot.json` の変更は許容します）。
  - 新しい D1 で `cf previews deploy --prebuilt --mode=preview` を配信した直後に、同じ PR の古い一時 D1 を削除します。
  - PR 中に古い D1 が溜まらないため、日次 cron による全 PR 走査を持たず、PR クローズ時に該当 PR 番号の preview と D1 だけを削除します。preview 未作成の PR でも止まらないよう、`cf previews delete` の失敗は無視します。
- `cloudflare-access-verify` はログにプレビュー URL 本体を出力せず、番号表記で結果を示します。

## push ごとに空の D1 を作る理由

`cf previews deploy` は D1 を自動作成しないため、PR 内の migration 修正を安全に試せる push ごとの作り直し方式を選んでいます。

| 選択肢 | 採否 | 理由 |
| --- | --- | --- |
| push ごとに空の D1 を作る | 採用 | DB が常にブランチの migration と一致し、PR 内ならマージまで migration を自由に書き換えられる |
| 全 PR で 1 つの D1 を共有する | 見送り | 1 つの PR の migration や書き換えで DB がずれると全 PR の preview が壊れ、E2E テストでもデータ競合で結果が不安定になる |
| PR ごとに 1 つ作り開いている間使い続ける | 見送り | push をまたいでデータが残る一方、push 済みの migration を書き換えると当て直せず再作成ロジックが必要になる |

## 運用上の注意点

- Workers Paid プランが前提です。Free プランの D1 作成上限には収まりません。
- push ごとに一時 D1 が作り直されるため、同じ PR へ再 push すると preview の D1 データが初期化されます。セッションを D1 に保存するアプリでは再ログインが必要です。
- `<working-directory>/package.json` の `name` を変更するときは、旧プレフィックスの残存 D1 を手動で削除します。掃除処理はデフォルトブランチの `package.json` の `name` をもとに DB を探すためです。
- PR の CI に渡す Cloudflare API トークンが Account 単位の D1 Edit 権限を持つため、PR 内の依存パッケージが侵害されると本番 D1 も操作され得るリスクがあります。

## 見直しのタイミング

Cloudflare 側で Preview 連動の D1 自動分離・自動削除が提供されたら、この workflow と内部 Composite Actions を廃止し、各プロジェクトから `cf previews deploy` を直接呼ぶ構成へ戻します（現在の仕様: [Worker Previews: Resources and isolation](https://developers.cloudflare.com/workers/previews/resources/#resource-bindings)）。
