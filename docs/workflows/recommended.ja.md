---
title: "recommended"
description: "全リポジトリ共通チェックを 1 ジョブで実行する recommended.yaml の呼び出し方法、設計、actionlint 構成、caller の concurrency 設定をまとめています。"
tags:
  - github-actions
  - commitlint
  - secretlint
  - remark
  - actionlint
  - shellcheck
  - zizmor
  - renovate
aliases:
  - recommended.yaml
  - recommended.yaml の設計
  - actionlint の構成
  - kjanat/actionlint
  - caller の concurrency 設定
  - concurrency.group
  - github.event.action
---

[`recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/recommended.yaml) は、全リポジトリ共通のチェックを 1 ジョブ（`recommended / required`）内の `parallel:` ステップで並列実行する Preset workflow です。ファイル検査のコマンド定義は [lefthook](/ja/docs/tools/lefthook) 側へ一本化し、CI からも同じフックを `--all-files --tag` で呼ぶため、ローカルと CI で挙動が揃います。

## 呼び出し例

```yaml
name: recommended

on:
  workflow_dispatch:
  push:
    branches:
      - main
  pull_request:
    types: [opened, edited, reopened, synchronize]

concurrency:
  # action ごとに分け、同じ commit の edited と synchronize が互いをキャンセルしないようにする
  group: ${{ github.workflow }}-${{ github.ref }}-${{ github.event.action }}
  cancel-in-progress: true

permissions: {}

jobs:
  recommended:
    permissions:
      contents: read # actions/checkout
      pull-requests: write # write: Revert PR タイトルの変換, read: PR タイトルと変更ファイルの取得
      actions: read # zizmor 監査に必要
    uses: nozomiishii/config/.github/workflows/recommended.yaml@<sha> # vX.Y.Z
```

### 呼び出し側の前提

- `mise.toml` に `node`・`pnpm`・`lefthook`・`gh`・`shellcheck`・`zizmor`・`"github:kjanat/actionlint"` を定義していること
- ルートの `package.json` に `@nozomiishii/config`・`@commitlint/cli`・`secretlint` を入れていること
  - `remark: true`（既定）のときは `remark-cli` も必要
- ルートに `lefthook.yaml`（`dist/lefthook/recommended.yaml` を `extends`）と `commitlint.config.ts` を置いていること
  - `remark: true`（既定）のときは `.remarkrc.js` も必要
  - `remark: false` かつ `remark-cli` を入れない場合は、`dist/lefthook/recommended.yaml` ではなく必要な個別フラグメント（`commitlint`・`secretlint`・`actionlint`・`shellcheck`・`zizmor` 等）を `extends` する

### 入力パラメータ

| 入力 | 既定値 | 用途 |
| --- | --- | --- |
| `runs-on` | `ubuntu-slim` | private リポジトリで self-hosted runner を使うときだけ `self-hosted` を指定。public リポジトリは [GitHub のセキュリティガイド](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions#hardening-for-self-hosted-runners) に従い既定のままにする |
| `remark` | `true` | 自前ワークフローで `remark` を別途実行する場合のみ `false` を指定 |
| `build-self` | `false` | `nozomiishii/config` 自身の PR 検証用。`pnpm install` で `prepare` のビルドを実行する |

## 実行するチェック

| チェック | 実行タイミング | ツール・設定 |
| --- | --- | --- |
| 秘密情報スキャン | 常時 | `lefthook`（`--tag secretlint`、呼び出し側の `secretlint`） |
| PR タイトル検証 | `pull_request` | Revert タイトル変換（同一 repo PR のみ）+ 呼び出し側の `@commitlint/cli` と `commitlint.config.ts` |
| Markdown 検証 | 既定で常時（`inputs.remark`） | `lefthook`（`--tag remark`、呼び出し側の `remark-cli` と `.remarkrc.js`） |
| workflow 構文検証 | `pull_request` で `.github/**/*.{yaml,yml,sh}` 変更時 | `lefthook`（`--tag actionlint`・`--tag shellcheck`） |
| workflow 監査 | `pull_request` で `.github/**/*.{yaml,yml,sh}` 変更時 | `lefthook`（`--tag zizmor`、`.github/zizmor.yaml` または `dist/zizmor/zizmor.yaml`） |

## 実行構成

すべてのツールを呼び出し側の `mise.toml` と `package.json` から 1 段階で導入し、5 つのファイル検査は `lefthook` のフック定義をそのまま CI から実行します。

```text
GITHUB_WORKSPACE/（caller リポジトリ）
├─ mise.toml                ← node・pnpm・lefthook・gh・shellcheck・zizmor・kjanat/actionlint を 1 段階で導入
├─ package.json             ← @nozomiishii/config・@commitlint/cli・remark-cli・secretlint を導入
├─ lefthook.yaml            ← dist/lefthook/recommended.yaml を継承（ローカルと CI で同じフックを実行）
└─ node_modules/
    └─ @nozomiishii/config/dist/zizmor/zizmor.yaml  ← 既定の zizmor 設定（公開リポジトリ基準）
```

- `jdx/mise-action` の `install_args` で、caller の `mise.toml` から必要な 7 ツール（`node pnpm lefthook gh shellcheck zizmor github:kjanat/actionlint`）だけを導入します。
  - `xcodegen` や `tofu` のようなリポジトリ固有のツールは入れません。
  - `cache` は `runner.environment == 'github-hosted'` のときだけ有効にします。self-hosted runner では永続領域 `~/.local/share/mise` が効くため、GitHub Cache の保存によるハングを防ぎます。
- ルート依存の導入は `pnpm install --frozen-lockfile --ignore-scripts --filter .` で行います。
  - モノレポでもルートのみを導入し、lifecycle script の実行を防ぎます。`build-self: true` のときだけ `--ignore-scripts` を外し、`package.json` の `prepare` でビルドします。
- 5 つのファイル検査（`secretlint`・`remark`・`actionlint`・`shellcheck`・`zizmor`）は `lefthook run pre-commit --all-files --no-auto-install --no-stage-fixed --no-tty --tag <ツール名>` で実行します。
  - `--all-files` でフック内の `{staged_files}` が全 Git 追跡ファイルへ切り替わり、`file_types: [not symlink]` と `exclude` もローカルとまったく同じ条件で効きます。
  - `--job` ではなく `--tag` を使うことで、対象ファイルが 0 件のリポジトリ（`.github/**/*.sh` が無い場合など）でも終了コード 0 でスキップでき、リポジトリ固有の `pre-commit` ジョブも巻き込みません。
  - タグ未定義のまま 0 件スキップで素通りするのを防ぐため、並列実行の前に `lefthook dump --format json` で必須タグ（`secretlint`・`actionlint`・`shellcheck`・`zizmor`、および `inputs.remark` が `true` のときは `remark`）の存在を検証します。
  - `secretlint` は `--no-glob --no-gitignore` で呼び出し、強制追跡された `.gitignore` 対象ファイルも漏れなく検査します（未追跡の `node_modules/` は `{all_files}` に含まれません）。
- 全チェックを `- parallel:` ブロックで並列実行します。
  - 前段の準備ステップ（ツール導入・依存導入・フック検証・変更検知）が失敗すれば並列ブロック全体がスキップされ、ブロック内で 1 つ失敗しても他の並列チェックは最後まで完走するため 1 回の CI で全エラーを確認できます。
  - `GH_TOKEN` は `Run zizmor` と `Validate PR title` ステップのみに渡し、`secretlint` や `remark` からは隔離します。

## PR タイトル検証

- 同一リポジトリの PR かつ `Revert "` で始まるタイトルのときだけ、`revert: "..."` 形式へ自動変換します。fork PR は書き込み権限が無いため対象外です。
- タイトルはイベント payload ではなく `gh pr view` で取得し、直前の変換結果を反映しつつ `${{ }}` 展開による改行注入を防ぎます。
- 呼び出し側の `pnpm exec commitlint` を `env -u GH_TOKEN` 付きで実行し、トークンを隔離します。
- 既製 action（`wagoid/commitlint-github-action` など）は PR タイトル非対応や設定解決の自由度が低いため採用していません。

## Markdown 検証

- `lefthook` の `remark` フック（`--all-files --tag remark`）で Git 管理下の全 `.md`（シンボリックリンクを除く）を対象に検証します。
  - PR 差分だけでなく全体を対象にすることで、Renovate による設定更新 PR でも既存違反を検知します。
- ルート依存が導入済みのため、呼び出し側の `.remarkrc.js` やサブフォルダの `.remarkrc.js`、`.remarkignore` がローカルとまったく同じ挙動で動きます。

## actionlint の構成

`actionlint` には [kjanat/actionlint](https://github.com/kjanat/actionlint) を採用し、mise の `github` backend で checksum と attestation を検証して取得しています。

### 採用理由

- upstream の [rhysd/actionlint](https://github.com/rhysd/actionlint) はリリースが止まっており、parallel steps や `uses: $/path` の自己リポジトリ参照に対応する PR が未マージのままです。caller がこれらの構文を使うと誤検知で落ちます。
- `kjanat/actionlint` は該当修正を含み、CLI と設定形式が upstream と互換です。fork 固有の policy チェックは `.github/actionlint.yaml` で有効化しない限り動きません。
  - 一方で、`matrix` の YAML tag や `on.schedule` の IANA timezone など一部チェックは既定で有効です。
- mise の `github` backend を使うことで、第三者スクリプトの `curl | bash` を避けつつ GitHub API の digest と attestation を検証できます。API エラー時は mise 既定の `provenance_api_failures_fatal = true` により停止します。

### 見送った代替案

| 案 | 見送った理由 |
| --- | --- |
| upstream を継続し `-ignore` で抑制 | 構文チェック全体の抑制になり範囲が広すぎ、ルール抑制禁止の方針に反する |
| upstream の `master` をソースビルド | parallel steps や `uses: $/path` 対応の PR が未マージ |
| 配布スクリプト + `GH_TOKEN` | attestation 検証失敗でも続行してしまい `curl \| bash` も残る |
| `gh release download` + `gh attestation verify` の直書き | OS・arch 判定を含む自前実装が長くなる |
| `npx @kjanat/actionlint` | provenance 未検証のうえ cwd の `package.json` と衝突する |
| `go install` | Go toolchain 導入と毎回ビルドで遅く、個人ドメインへの依存も増える |
| Docker container action | Linux 限定で `ubuntu-slim` や macOS の self-hosted runner で動かない |

### 注意点

- 個人メンテナの fork に依存します。既定有効チェックの追加による影響は利用側の Renovate PR で初めて検知される場合があります。落ちた PR は自動マージされません。
- attestation 検証は新規インストール時のみ実行され、キャッシュヒット時や self-hosted runner の永続バイナリでは再検証されません。
- mise の検証は signer workflow を固定せず、attestation が 1 件も無いリリースでは検証をスキップします。

### 見直しのタイミング

- upstream で対象 PR がマージ・リリースされたら、[追跡 issue](https://github.com/nozomiishii/config/issues/3277) で upstream へ戻すか判断します。
- signer workflow まで検証する必要が出たら、`gh attestation verify --signer-workflow` の直書きへ切り替えます。

## zizmor の構成

- `--persona auditor` 固定で実行し、`--min-severity` や `--no-exit-codes` で警告を緩めません。PR コメントが放置されやすい SARIF upload も使いません。
- 設定ファイルは次の優先順位で選びます。
  - caller リポジトリの `.github/zizmor.yaml`
  - 無い場合は `node_modules/@nozomiishii/config/dist/zizmor/zizmor.yaml`（公開リポジトリ基準、`self-hosted-runner` を有効のまま維持。`nozomiishii/config` 自身は `src/zizmor/zizmor.yaml` を参照）
- self-hosted runner を使う private リポジトリでは、リポジトリ側の `.github/zizmor.yaml` を置いて `self-hosted-runner: disable: true` を上書きします（`zizmor` には設定継承 `extends` が無いため、[`src/zizmor/zizmor.yaml`](https://github.com/nozomiishii/config/blob/main/src/zizmor/zizmor.yaml) の共通ルールも含めて記述します）。

```yaml
rules:
  anonymous-definition:
    disable: true
  secrets-outside-env:
    config:
      allow:
        - OP_SERVICE_ACCOUNT_TOKEN
  # private リポジトリでは自宅 Mac mini の self-hosted runner を使う
  self-hosted-runner:
    disable: true
```
- 承認を得て抑制するときは、継続的な例外を `.github/zizmor.yaml`、単発の例外を該当行の `# zizmor: ignore[<rule>]` に書き、理由を 1 行コメントで添えます。

## caller の `concurrency.group`

caller 側の `concurrency.group` には `${{ github.event.action }}` を含め、push（`synchronize`）とタイトル・本文編集（`edited`）が互いをキャンセルしないように分けます。

```text
Renovate が rebase して push（synchronize）──▶ run A 開始
  │ 数秒後にチェックを外す本文編集（edited）
  ▼
run B 開始 ──▶ 同じ group だと片方を自動キャンセル
               └─ 後発の run がキャンセルされると、必須チェックが CANCELLED のまま止まる
```

- PR タイトル修正時にも再検証するため `pull_request.types` に `edited` を含めています。
- `group` を `${{ github.workflow }}-${{ github.ref }}` だけにすると、Renovate の rebase 直後の本文編集などで `synchronize` と `edited` が同一コミットに重なり、後発 run のキャンセルにより必須チェック全体が `CANCELLED` 判定になって automerge が止まります。
- `edited` を外す案はタイトル修正時に再検証できなくなるため見送り、`edited` だけ条件分岐する案は caller テンプレートが複雑になるため見送っています。
- action ごとに分けるため、PR 作成直後の push で `opened` が最後まで走ったり、`synchronize` と `edited` が同じコミットで 2 回走ったりする場合があります。同一コミットで `edited` が連続して競合したときは手動で再実行します。
- GitHub Actions 側の競合キャンセル判定仕様が変わったとき、または `edited` を外せる仕組みになったときにシンプルな `group` へ戻すか見直します。
