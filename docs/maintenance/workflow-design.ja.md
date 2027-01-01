---
title: "ワークフロー設計"
description: "ワークフローのファイル命名、パターン選定、Job 命名規則、新規追加手順をまとめています。"
tags:
  - github-actions
  - workflows
aliases:
  - Workflow の書き方
  - authoring-workflows
  - Preset
  - Aggregator pattern
  - ファイル命名
---

`.github/workflows/` のファイル命名・パターン選び・Job 命名規則・新規追加手順をまとめています。

## ファイル命名

GitHub Actions は `.github/workflows/` 配下にサブディレクトリを持てないため、ファイル名で役割を分けます。どのリポジトリでも同じ見方になるよう、イベント実行を修飾なしの `<name>.yaml` に揃えています。

| パターン | 役割 | 並び位置 | 例 |
| --- | --- | --- | --- |
| `_<name>.yaml` | 外部リポジトリから `uses:` で呼ぶ公開 reusable workflow | 一覧の先頭 | `_recommended.yaml`、`_cloudflare-preview.yaml` |
| `<name>.yaml` | このリポジトリ自身のイベントで動くワークフロー | アルファベット順 | `recommended.yaml`、`ci.yaml`、`docs-ci.yaml`、`docs-cd.yaml`、`release.yaml` |
| `<name>.reusable.yaml` | このリポジトリ内だけで複数ワークフローから呼ぶ reusable workflow | 関連ワークフローの隣 | `docs-ci.reusable.yaml` |

`.github/actions/` 配下の Composite Actions も同じ規則で、外部リポジトリから直接 `uses:` で呼ぶ公開アクションを `_<name>/`、公開ワークフロー内部からのみ呼ぶ部品を `<name>/` にします。

## パターンの選び方

1 つの workflow に束ねるツール数と目的に応じて、3 パターンから選びます。

```text
1 workflow が束ねるツール
  ├─ 1 つ
  │    → 単一ツール
  └─ 複数
       ├─ job ごとの課金を抑えたい
       │    → Preset
       └─ どのツールが落ちたか check 名で識別したい
            → Aggregator pattern
```

GitHub Actions の課金は job ごとに分単位で切り上げられるため、1 分未満のチェックを job に分けると PR イベントごとの課金が積み上がります。Preset には [recommended](/ja/docs/workflows/recommended)、単一ツールには [release-please](/ja/docs/workflows/release-please) があります。

## Job 命名規則

reusable workflow の check 名は `<caller-job-name> / <reusable-inner-job-name>` に合成されてブランチ保護の `required_status_checks` に影響するため、caller 側の job 名は呼び出す公開ワークフロー名から先頭の `_` と拡張子を除いた `<name>` と一致させます。

| パターン | 公開 reusable workflow 例 | 内側 job 名 | 合成 check 名 |
| --- | --- | --- | --- |
| 単一ツール | `_pull-request.yaml` | 役割を表す動詞（`validate` / `lint` / `scan` / `build` など） | `pull-request / validate` |
| Aggregator pattern | `_github-actions.yaml` | ツール名（`actionlint` / `zizmor` など）と集約用の `required` | `github-actions / actionlint`、`github-actions / required` |
| Preset | `_recommended.yaml` | `required` 1 つだけ | `recommended / required` |

- `_recommended.yaml` を呼ぶ caller 側の job 名は `recommended` にします。本リポジトリ自身の `recommended.yaml` でも同じ規則を守ります。

## Preset の設計原則

1 job 内で全チェックを安定して完走させるため、次の原則で組みます。

- 独立したチェック step は `- parallel:` ブロックで並列実行し、1 つの失敗で他の並列チェックが skip されないようにします。
  - 直列の step で継続が必要な場合のみ `if: ${{ !cancelled() }}` を使い、キャンセル時にも動く `always()` は使いません。
- paths-filter などの条件実行は step の `if` で制御します。
  - job 自体は常に完走するため、required check が pending で固まる問題は起きません。
- どのツールが落ちたかは job 内の step 名で識別します。
- ツールのバージョンは `latest` に頼らず呼び出し側の `mise.toml`・`package.json` で固定し、設定ファイルはフラグ等で明示してローカルと CI の挙動を揃えます。
- 新しいチェックはまず Preset に step として足し、単体で呼びたい需要が出たときだけ単一ツール workflow として切り出します。

## Aggregator pattern の設計原則

複数ツールの check 名を分けつつブランチ保護の登録先を 1 つに保つため、次の原則で組みます。

- workflow 名は対象領域や関心事を表します（例: `_github-actions.yaml`、`_secret-scan.yaml`）。`security` のような広すぎる名前は避けます。
- paths-filter などで条件実行する場合は、集約用の `required` job を追加し、ブランチ保護には `<aggregator> / required` だけを登録します。
  - `if: always()` と `needs.*.result` で各ツールの結果をまとめます。
- 集約 job の名前には `required` を使い、誤読しやすい `success` は使いません。

## 新しい workflow の追加手順

新しい reusable workflow を公開するときは、実装・本リポジトリでの検証 caller・ドキュメントをセットで追加します。

- `.github/workflows/_<name>.yaml` に `on: workflow_call:` で実体を書きます。
- 内側 job 名を [Job 命名規則](#job-命名規則) の表から決めます。
- `.github/workflows/<name>.yaml` に `$/` で呼び出す検証用 caller を追加し、caller 側 job 名を `<name>` と一致させます。
  - リリース作成のように書き込み権限やシークレットを伴う workflow は `pull_request` ではなく `push: branches: [main]` で動かします。
- `docs/workflows/` に日本語・英語のドキュメントを追加し、[概要](/ja/docs) の「含まれるワークフロー」へ追記します。
  - サイドバーの `Workflows` セクションには `docs/workflows/` 配下のページが自動で並びます。
- Conventional Commits の `feat:` でコミットすると、Release Please が minor バージョンを上げたリリース PR を自動で作成します。
