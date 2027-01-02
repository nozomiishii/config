---
title: "cloudflare-deploy"
description: "Cloudflare Workers の本番ビルド・D1 migration・デプロイ・疎通確認・自動ロールバックを行う _cloudflare-deploy.yaml の使い方と設計をまとめています。"
tags:
  - github-actions
  - cloudflare
aliases:
  - _cloudflare-deploy.yaml
  - _cloudflare-health-check
  - _cloudflare-rollback
  - cloudflare-rollback
  - cloudflare-health-check
  - 本番ロールバック
---

Cloudflare Workers の本番デプロイから疎通確認・失敗時の自動ロールバックまでを、[`_cloudflare-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-deploy.yaml) 1 本の reusable workflow で提供しています。内部の各処理は自己リポジトリ参照（`$/`）の Composite Actions に分けており、GitHub Actions の実行画面でどこで止まったかステップ単位で追えます。

```text
main への push → _cloudflare-deploy.yaml
  ├─ $/.github/actions/cloudflare-d1-migrations-guard 取り込み済み D1 migration の書き換え検知（D1 指定時）
  ├─ Build                                            pnpm build
  ├─ $/.github/actions/cloudflare-deploy              シークレット展開・D1 migration・cf deploy
  ├─ $/.github/actions/_cloudflare-health-check       指定 URL の HTTP 200 確認（リトライ付き）
  └─ $/.github/actions/_cloudflare-rollback           Health check 失敗時のみ 1 つ前の deployment へ戻す
```

## 呼び出し例

### 公開 Worker

```yaml
# .github/workflows/cd.yaml 内
cloudflare-deploy:
  needs: check
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_cloudflare-deploy.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/app
    d1-migrations-dir: drizzle # D1 を使わない場合は省略
    health-check-urls: |
      https://example.com/ja
      https://example.com/api/auth/get-session
    runs-on: self-hosted # 公開リポジトリは省略して既定の ubuntu-slim を使う
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Cloudflare Access 保護下の Worker

`access-env-file` に 1Password 参照ファイル（`CF_ACCESS_CLIENT_ID`・`CF_ACCESS_CLIENT_SECRET`）を指定します。デプロイ前に参照解決を確かめたうえで、ヘルスチェック時に Service Token ヘッダを付けて疎通確認します。

```yaml
cloudflare-deploy:
  needs: check
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_cloudflare-deploy.yaml@<sha> # vX.Y.Z
  with:
    d1-migrations-dir: drizzle
    health-check-urls: |
      https://my-worker.example.workers.dev/ja
      https://my-worker.example.workers.dev/api/auth/get-session
    access-env-file: .env.access
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### アクションの単独利用

独自のデプロイ手順を持つリポジトリでは、[`_cloudflare-health-check`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-health-check/action.yaml) と [`_cloudflare-rollback`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/action.yaml) を CD ワークフローから直接呼べます。`Rollback` ステップには `if: ${{ failure() && steps.deploy.outcome == 'success' }}` を付け、ビルドやデプロイ自体で失敗したときは走らないようにします。

## 運用仕様

全入力定義と既定値は [`_cloudflare-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-deploy.yaml) を参照してください。

- 呼び出し側リポジトリの `mise.toml` に `node`・`pnpm`・`op`・`jq` が定義されており、`working-directory` に `.env.deploy`（`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`）と `pnpm build`・`cf` がある前提です。
- Worker 名と D1 の UUID は `pnpm build` が生成する `.cloudflare/output/v1/workers/default/worker.config.json` から自動解決します。
- 本番シークレットは [`cloudflare-preview`](/ja/docs/workflows/cloudflare-preview) と同じ順で自動判定します。
  - `package.json` に `env:production` スクリプトがあれば `pnpm --silent run env:production` の `.env` 形式（`KEY="VALUE"`）の出力を `--secrets-file=/dev/stdin` へ渡します。動的トークン（Apple JWT 等）を生成するアプリ向けです。
  - `.env.production` があれば `op inject -i .env.production` の出力を渡します。
  - どちらも無ければ `--secrets-file` を付けません。
- `d1-migrations-dir` を指定したときはビルド前に `cloudflare-d1-migrations-guard` が `HEAD^1..HEAD` の差分を確認し、既に取り込み済みの `<dir>/*/migration.sql`・`<dir>/*.sql` の変更・削除・リネームを止めます。適用時は `<dir>/*/migration.sql` を優先し、該当ファイルが無ければ `<dir>/*.sql` を全 D1 へ適用します。
- `_cloudflare-health-check` はエッジ反映の遅延で旧版へ当たって誤通過するのを防ぐため、既定で `10` 秒待ってから最大 `6` 回（`10` 秒間隔）確認します。リダイレクトを追わず HTTP `200` のみを成功とします（Access の Service Token 不備時に返る `302` を成功と誤認しないため）。
- `_cloudflare-rollback` は `cf workers deployments list --per-page 2` で 2 件目（`.deployments[1]`）を取り出し、`cf workers deployments create --bypass-deployment-checks` で 100% 配信を戻します。
  - `--bypass-deployment-checks`（API の `force=true`）により、デプロイごとにシークレットが更新されるアプリでもエラー `10220` に阻まれずに戻せます。
- 本リポジトリ自身も [`docs-cd.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-cd.yaml) で `_cloudflare-deploy.yaml` を利用しています。

## 運用上の注意点

- `_cloudflare-deploy.yaml` 内の `deploy` ジョブは `concurrency`（`cancel-in-progress: false`）で直列化していますが、呼び出し側 CD ワークフローでも `check` を含めたワークフロー単位の `concurrency` を設定しておくと、古いコミットの遅延上書きを防げます。
- ロールバックしても D1 のスキーマやデータは戻りません。D1 migration は 1 つ前のコードでも動く後方互換な形で書きます。
- 初回デプロイ（履歴が 1 件のみ）でヘルスチェックが失敗した場合は直前版が無いため、ロールバックをスキップしてエラー終了します。

## 見直しのタイミング

`cf` CLI に公式の `rollback` サブコマンドが追加されたら、[`_cloudflare-rollback/rollback.sh`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/rollback.sh) 内の API 呼び出しを差し替えるか簡略化を検討します。
