---
title: "cloudflare-rollback"
description: "Cloudflare Workers 本番デプロイ後の疎通確認と自動ロールバックを行う Composite Actions の使い方と設計をまとめています。"
tags:
  - github-actions
  - cloudflare
aliases:
  - _cloudflare-health-check
  - _cloudflare-rollback
  - cloudflare-health-check
  - cloudflare-rollback
  - 本番ロールバック
---

Cloudflare Workers の本番デプロイ直後に疎通確認を行い、失敗時に 1 つ前の deployment へ戻すための Composite Actions を提供しています。各リポジトリの本番 CD ワークフローから `Deploy` → `Health check` → `Rollback` の 3 ステップとして並べ、GitHub Actions の実行画面でどこで止まったか一目で追える形にします。

```text
本番 CD ジョブ
  ├─ Deploy production          各リポジトリ固有の D1 migration・cf deploy
  ├─ _cloudflare-health-check   指定 URL の HTTP 200 確認（リトライ付き）
  └─ _cloudflare-rollback       Health check 失敗時のみ 1 つ前の deployment へ戻す
```

## 呼び出し例

### 公開 Worker

```yaml
- name: Deploy production
  id: deploy
  env:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
  run: bash .github/scripts/deploy-production.sh

- name: Health check
  uses: nozomiishii/config/.github/actions/_cloudflare-health-check@<sha> # vX.Y.Z
  with:
    urls: |
      https://example.com/ja
      https://example.com/api/auth/get-session

- name: Rollback production
  if: ${{ failure() && steps.deploy.outcome == 'success' }}
  uses: nozomiishii/config/.github/actions/_cloudflare-rollback@<sha> # vX.Y.Z
  with:
    worker: my-worker
    working-directory: apps/app
  env:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Cloudflare Access 保護下の Worker

`access-env-file` に 1Password 参照ファイル（`CF_ACCESS_CLIENT_ID`・`CF_ACCESS_CLIENT_SECRET`）を指定し、`OP_SERVICE_ACCOUNT_TOKEN` を渡します。

```yaml
- name: Health check
  uses: nozomiishii/config/.github/actions/_cloudflare-health-check@<sha> # vX.Y.Z
  with:
    urls: |
      https://my-worker.example.workers.dev/ja
      https://my-worker.example.workers.dev/api/auth/get-session
    access-env-file: .env.access
  env:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

## 仕様

全入力定義と既定値は [`_cloudflare-health-check/action.yaml`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-health-check/action.yaml) と [`_cloudflare-rollback/action.yaml`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/action.yaml) を参照してください。

- `_cloudflare-health-check` はエッジ反映の遅延で旧版へ当たって誤通過するのを防ぐため、既定で `10` 秒待ってから最大 `6` 回（`10` 秒間隔）確認します。
- リダイレクトを追わず HTTP ステータス `200` のみを成功とします。Cloudflare Access の Service Token 不備時に返るログイン画面への `302` を成功と誤認しないためです。
- `_cloudflare-rollback` は `cf workers deployments list --per-page 2` で 2 件目（`.deployments[1]`）の版を取り出し、`cf workers deployments create --bypass-deployment-checks` で 100% 配信を戻します。
  - `--bypass-deployment-checks`（API の `force=true`）により、デプロイごとにシークレットが更新されるアプリ（Apple JWT 等）でエラー `10220` に阻まれずに戻せます。
- `Rollback production` の条件を `if: ${{ failure() && steps.deploy.outcome == 'success' }}` にすると、ビルドやデプロイ自体が失敗したときはロールバックせず、デプロイ成功後のヘルスチェック失敗時だけ実行されます。
- 本リポジトリ自身も [`docs-cd.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/docs-cd.yaml) で両アクションを利用しています。

## 運用上の注意点

- CD ワークフローには `concurrency`（`cancel-in-progress: false`）を設定して本番デプロイを直列化します。並行デプロイが起きると `.deployments[1]` が意図した直前版とずれる可能性があります。
- ロールバックしても D1 のスキーマやデータは戻りません。D1 migration は 1 つ前のコードでも動く後方互換な形で書きます。
- 初回デプロイ（履歴が 1 件のみ）でヘルスチェックが失敗した場合は直前版が無いため、ロールバックをスキップしてエラー終了します。

## 見直しのタイミング

`cf` CLI に公式の `rollback` サブコマンドが追加されたら、[`_cloudflare-rollback/rollback.sh`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/rollback.sh) 内の API 呼び出しを差し替えるかアクションの簡略化を検討します。
