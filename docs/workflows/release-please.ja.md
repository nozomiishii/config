---
title: "release-please"
description: "1Password からの GitHub App トークン発行、Release Please 実行、生成された CHANGELOG.md の remark 整形までを 1 ジョブで行う _release-please.yaml の使い方をまとめています。"
tags:
  - github-actions
  - release-please
  - remark
aliases:
  - _release-please.yaml
  - _release-please.yaml の設計
  - format-changelog
  - CHANGELOG の自動整形
---

[`_release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_release-please.yaml) は、1Password からの GitHub App トークン発行・[Release Please](https://github.com/googleapis/release-please) の実行・生成された `CHANGELOG.md` の `remark` AST 整形と push までを 1 ジョブ（`release-please / run`）で完結させる reusable workflow です。

```mermaid
flowchart LR
  T["1Password から GitHub App token 発行"] --> RP["release-please-action 実行"]
  RP -->|"prs 出力が空でないとき"| FMT["Release PR ブランチで CHANGELOG 整形・push"]
  FMT -->|"App token push で pull_request 発火"| CI["_recommended.yaml の Run remark を通過"]
```

## 呼び出し例

```yaml
name: Release

on:
  workflow_dispatch:
  push:
    branches:
      - main

concurrency:
  group: release
  cancel-in-progress: false

permissions: {}

jobs:
  release-please:
    permissions: {}
    uses: nozomiishii/config/.github/workflows/_release-please.yaml@<sha> # vX.Y.Z
    secrets:
      OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### 呼び出し側の前提

- `OP_SERVICE_ACCOUNT_TOKEN` シークレットを渡していること（`op://nozomiishii-ci/github/APP_ID`・`APP_PRIVATE_KEY` を取得）
- `mise.toml` に `node`・`pnpm`・`gh` を定義していること
- ルートの `package.json` に `remark-cli` と `@nozomiishii/config` または `remark-gfm` が入っていること

## `CHANGELOG.md` の後段 AST 整形

`release-please` の生出力には `*` の箇条書き・二重空行・scope やモノレポ同期コミットの太字が含まれ、そのままでは [`@nozomiishii/config/remark`](/ja/docs/tools/remark) の `no-strong` で落ちます。Release PR が作成・更新された直後に、同じジョブ内で `remark` による AST 整形と push を行います。

| 検討した手段 | 採否 | 理由 |
| --- | --- | --- |
| 同一ジョブ内で `remark` AST 整形して push | 採用 | 発行済みの GitHub App トークンを再利用し、`*` から `-` への統一・空行圧縮・太字の平文展開を 1 パスで行える |
| `release-please` の設定やフックで出力を変える | 見送り | `release-please-action` は Git Data API で直接コミットを作るためポストフックが無く、[schemas/config.json](https://github.com/googleapis/release-please/blob/main/schemas/config.json#L101-L105) にも箇条書きや太字のテンプレート設定が無い |
| 別ジョブで `markdownlint-cli2 --fix` を走らせる | 見送り | 1Password の再取得が必要なうえ、太字ノードを平文へ戻せない |
| `CHANGELOG.md` を `remark` 検査から除外する | 見送り | 自動生成ファイルも含めてリポジトリ内の Markdown 書式を一貫させる方針に合わない |

- `release-please` の [changelog.ts](https://github.com/googleapis/release-please/blob/main/src/updaters/changelog.ts#L22-L39) は `\n###? v?[0-9[]` のバージョン見出し位置を探して上に追記するため、既存の箇条書き記号や太字を書き換えても次回のリリース生成に影響しません。
- Release PR が開かれなかった実行では `prs` 出力が空になり、checkout・mise・整形ステップはすべてスキップされます。
- Release PR ブランチを取得した後、ルートの依存だけを `env -u GH_TOKEN pnpm install --frozen-lockfile --ignore-scripts --filter .` で導入し、Composite Action（`.github/actions/format-changelog/`）内の `remark-gfm` 解決と `unwrap-strong.js` を使って全 `CHANGELOG.md`（モノレポ配下を含む）を整形します。
- `node` / `pnpm` 実行時は `env -u GH_TOKEN` と `--ignore-scripts` を付け、GitHub App トークン漏洩と lifecycle script 実行を防ぎます。
- 整形差分が出たときだけ `chore: format CHANGELOG.md` を `--no-verify` でコミットして push します。

## 呼び出し時の使い分け

`inputs`・`secrets`・`outputs` の全定義と既定値（既定パス `.github/.release-please-config.json` / `.github/.release-please-manifest.json` を含む）は [`_release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_release-please.yaml) を参照してください。主な使い分けは次のとおりです。

- `skip-github-release` と `skip-github-pull-request`
  - Release PR の更新と GitHub リリース作成を分けたいときに使い分けます。
  - `draft: true` のリリースでタグも即時作成したい場合は、設定 JSON に `"force-tag-creation": true` を併用します。
- `tag-component` と `outputs.tag_name`
  - ルートがリリースを作らないモノレポでは `tag-component` に対象パッケージのパスを渡します。`<path>--tag_name` が `outputs.tag_name` へ束ねられ、後続ジョブから単一リポジトリと同じ名前で参照できます。
- `outputs.release_created` と `outputs.releases_created`
  - ルートパッケージのリリース有無は `release_created`、モノレポでいずれかのパッケージがリリースされたかは `releases_created` で判定します。
  - `skip-github-release: true` のときは `releases_created` が空文字 `""` になります。

## 注意点

Release PR ブランチへ `chore: format CHANGELOG.md` を追加 push するため、PR 作成・更新時に `pull_request` イベントが連続して発火します。

- 初回作成時は `release-please` 本体による `opened` と整形コミットによる `synchronize` が別々に走ります。caller 側の `concurrency.group` は [recommended](/ja/docs/workflows/recommended#caller-の-concurrencygroup) に沿って `event.action` で分けているため `opened` 側はキャンセルされませんが、ブランチ保護は最新コミットである `synchronize` 側の結果を参照します。
- 既存 Release PR の更新時はどちらも `synchronize` になるため、`cancel-in-progress: true` により整形前の実行が自動でキャンセルされます。

## 見直しのタイミング

[googleapis/release-please#2042](https://github.com/googleapis/release-please/issues/2042) などでコミット作成前の公式フォーマット手段やテンプレート設定が提供されたら、追加コミット方式からの置き換えを検討します。
