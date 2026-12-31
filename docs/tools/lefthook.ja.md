---
title: "lefthook"
description: "dist/lefthook/ のフラグメント構成、extends の落とし穴、共有方式の選定理由をまとめています。"
tags:
  - lefthook
  - git-hooks
aliases:
  - lefthookの設定ルール
  - lefthookフラグメント
---

`node_modules/@nozomiishii/config/dist/lefthook/` 配下を 2 層構成で提供しています。Node 製 CLI は利用側の `node_modules/.bin/`、それ以外の CLI は `mise.toml` で導入したコマンドを呼ぶため、使うフックに対応する CLI を揃えます。

```text
dist/lefthook/
├── recommended.yaml            ← hooks/ の全フラグメントを読込
└── hooks/
    └── <hook>/<name>.yaml      ← 個別フラグメント（一覧は下の表）
```

## 基本設定

リポジトリルートに `lefthook.yaml` を置きます（`hooks/pre-commit/yaml.yaml` は `.yml` を止めるため拡張子は `.yaml` にします）。`recommended.yaml` を使う場合は、下の表で必要な CLI が記載されているものをあわせて導入します。`format` / `lint` ジョブは `oxfmt` / `eslint` を入れた場合だけ書きます。self-hosted runner を使う private リポジトリでは、リポジトリ側の `.github/zizmor.yaml` で `self-hosted-runner` を上書きします（[recommended: zizmor の構成](/ja/docs/workflows/recommended#zizmor-の構成)）。

```yaml
# lefthook.yaml（全部まとめて使う場合）
assert_lefthook_installed: true

extends:
  - node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml

pre-commit:
  parallel: true
  jobs:
    - name: format
      run: pnpm format

pre-push:
  jobs:
    - name: lint
      run: pnpm lint
```

```yaml
# lefthook.yaml（個別フラグメントだけ選ぶ場合）
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/pre-commit/yaml.yaml
```

## 使えるフラグメント

| フラグメント | タイミング | 必要な CLI | やること |
| --- | --- | --- | --- |
| `hooks/commit-msg/commitlint.yaml` | `commit-msg` | `@commitlint/cli` | コミットメッセージ検査 |
| `hooks/post-merge/update-node-modules.yaml` | `post-merge` | なし | lockfile 変更時に依存を更新 |
| `hooks/pre-commit/actionlint.yaml` | `pre-commit` | `"github:kjanat/actionlint"`（`mise.toml`） | `.github/workflows/` 変更時にワークフロー構文を検査 |
| `hooks/pre-commit/remark.yaml` | `pre-commit` | `remark-cli` | ステージ済み `.md` を検査 |
| `hooks/pre-commit/secretlint.yaml` | `pre-commit` | `secretlint` | ステージ済みファイルの秘密情報をスキャン |
| `hooks/pre-commit/shellcheck.yaml` | `pre-commit` | `shellcheck`（`mise.toml`） | `.github/**/*.sh` 変更時にシェルスクリプトを検査 |
| `hooks/pre-commit/yaml.yaml` | `pre-commit` | なし | `.yml` 追加を止め `.yaml` 統一 |
| `hooks/pre-commit/zizmor.yaml` | `pre-commit` | `zizmor`（`mise.toml`） | `.github/` 変更時に監査（`.github/zizmor.yaml` が無ければ `dist/zizmor/zizmor.yaml` を使用） |

`recommended` タグが付いた `pre-commit` フラグメント（`actionlint`・`remark`・`secretlint`・`shellcheck`・`zizmor`）は、CI の [recommended.yaml](/ja/docs/workflows/recommended) からも `lefthook run pre-commit --all-files --tag <ツール名>` でそのまま実行されます。ローカルで全ファイル一括検査したい場合は `lefthook run pre-commit --all-files --tag recommended` で同じチェックを走らせられます。

## 設定を書くときの注意点

Lefthook の仕様（[evilmartians/lefthook#1258](https://github.com/evilmartians/lefthook/issues/1258)）による注意点です。

### 相対パスではなく `node_modules/...` から書く

ネストした `extends` もリポジトリルート基準で解決され、相対パスはエラーなく無視されます。

```yaml
# NG
extends:
  - ./hooks/commit-msg/commitlint.yaml
  - ../_shared/common.yaml

# OK
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
```

### `recommended.yaml` と個別フラグメントを混ぜない

二重読み込みで `possible recursion in extends` になります。どちらか一方にします。

```yaml
# NG: recommended.yaml に commitlint.yaml が含まれている
extends:
  - node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml
  - node_modules/@nozomiishii/config/dist/lefthook/hooks/commit-msg/commitlint.yaml
```

## 共有方式の選定理由と見直しのタイミング

npm パッケージ名での `extends` は未対応（[evilmartians/lefthook#1356](https://github.com/evilmartians/lefthook/issues/1356)、追跡 [#3206](https://github.com/nozomiishii/config/issues/3206)）です。

| 方式 | 扱い | 理由 |
| --- | --- | --- |
| `extends`（`node_modules/...`） | 採用 | Renovate 更新に自動連動・オフライン再現可 |
| `remotes`（[公式](https://lefthook.dev/configuration/remotes/)） | 見送り | Renovate 標準非対応（custom regex manager か `refetch_frequency` 運用）・取得時に Git 通信が必要 |

### 見直しのタイミング

- [evilmartians/lefthook#1356](https://github.com/evilmartians/lefthook/issues/1356) が npm パッケージ解決に対応したとき
- Renovate が Lefthook の `remotes` を標準サポートしたとき
