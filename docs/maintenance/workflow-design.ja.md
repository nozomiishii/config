---
title: "ワークフロー設計"
description: "reusable workflow の 3 層構造、パターン選定、Job 命名規則、新規追加手順をまとめています。"
tags:
  - github-actions
  - workflows
aliases:
  - Workflow の書き方
  - authoring-workflows
  - Preset
  - Aggregator pattern
  - 3 層構造
---

reusable workflow のファイル命名・パターン選び・Job 命名規則・新規追加手順をまとめています。

## ワークフローの 3 層構造

GitHub Actions は `.github/workflows/` 配下にサブディレクトリを持てないため、ファイル名先頭のアンダースコア数で役割を分けています。

| パターン | 層 | 役割 |
| --- | --- | --- |
| `<name>.yaml` | Library | 外部 caller から `uses:` で呼ぶ公開 reusable workflow |
| `_<name>.yaml` | Dogfood | 本リポジトリ自身のイベントで Library を `$/` で検証・運用する caller |
| `__<name>.yaml` | Repo-own | Library を介さない本リポジトリ専用の CI・CD |

- `release.yaml` は npm Trusted Publishers（OIDC）の登録ファイル名と一致させる必要があるため、例外として先頭に `_` を付けずに維持しています。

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

reusable workflow の check 名は `<caller-job-name> / <reusable-inner-job-name>` に合成されてブランチ保護の `required_status_checks` に影響するため、caller 側の job 名は呼び出すファイル名（拡張子なし）と一致させます。

| パターン | reusable workflow 例 | 内側 job 名 | 合成 check 名 |
| --- | --- | --- | --- |
| 単一ツール | `pull-request.yaml` | 役割を表す動詞（`validate` / `lint` / `scan` / `build` など） | `pull-request / validate` |
| Aggregator pattern | `github-actions.yaml` | ツール名（`actionlint` / `zizmor` など）と集約用の `required` | `github-actions / actionlint`、`github-actions / required` |
| Preset | `recommended.yaml` | `required` 1 つだけ（ツールは job 内の `parallel:` step で実行） | `recommended / required` |

- `recommended.yaml` を呼ぶ caller 側の job 名は `recommended` にします。Dogfood 層（`_<name>.yaml`）でも同じ規則を守ります。

## Preset の設計原則

1 job 内で全チェックを安定して完走させるため、次の原則で組みます。

- 独立したチェック step は `- parallel:` ブロックで並列実行し、1 つの失敗で他の並列チェックが skip されないようにします（直列の step で継続が必要な場合のみ `if: ${{ !cancelled() }}` を使い、キャンセル時にも動く `always()` は使いません）。
- paths-filter などの条件実行は step の `if` で制御します。
  - job 自体は常に完走するため、required check が pending で固まる問題は起きません。
- どのツールが落ちたかは job 内の step 名で識別します。
- ツールのバージョンは `latest` に頼らず呼び出し側の `mise.toml`・`package.json` で固定し、設定ファイルはフラグ等で明示してローカルと CI の挙動を揃えます。
- 新しいチェックはまず Preset に step として足し、単体で呼びたい需要が出たときだけ単一ツール workflow として切り出します。

## Aggregator pattern の設計原則

複数ツールの check 名を分けつつブランチ保護の登録先を 1 つに保つため、次の原則で組みます。

- workflow 名は対象領域や関心事を表します（例: `github-actions`、`secret-scan`）。`security` のような広すぎる名前は避けます。
- paths-filter などで条件実行する場合は、集約用の `required` job を追加し、ブランチ保護には `<aggregator> / required` だけを登録します。
  - `if: always()` と `needs.*.result` で各ツールの結果をまとめます。
- 集約 job の名前には `required` を使い、誤読しやすい `success` は使いません。

## 新しい workflow の追加手順

新しい reusable workflow を公開するときは、実装・Dogfood 層・ドキュメントをセットで追加します。

- `.github/workflows/<name>.yaml` に `on: workflow_call:` で実体を書きます。
- 内側 job 名を [Job 命名規則](#job-命名規則) の表から決めます。
- `.github/workflows/_<name>.yaml` に検証用 workflow を追加し、caller 側 job 名を `<name>` と一致させます。
  - リリース作成のように書き込み権限やシークレットを伴う workflow は `pull_request` ではなく `push: branches: [main]` で動かします。
- `docs/workflows/` に日本語・英語のドキュメントを追加し、[概要](/ja/docs) の「含まれるワークフロー」へ追記します。
  - サイドバーの `Workflows` セクションには `docs/workflows/` 配下のページが自動で並びます。
- Conventional Commits の `feat:` でコミットすると、Release Please が minor バージョンを上げたリリース PR を自動で作成します。
