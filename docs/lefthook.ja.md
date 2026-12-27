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

`node_modules/@nozomiishii/config/dist/lefthook/` 配下を 2 層構成で提供しています。利用側の `node_modules/.bin/` を呼ぶため、使うフックに対応する CLI を `devDependencies` に入れます。

```text
dist/lefthook/
├── recommended.yaml                          ← 下の 4 つをすべて読込
└── hooks/
    ├── commit-msg/commitlint.yaml
    ├── post-merge/update-node-modules.yaml
    ├── pre-commit/remark.yaml
    └── pre-commit/yaml.yaml
```

## 基本設定

リポジトリルートに `lefthook.yaml` を置きます（`hooks/pre-commit/yaml.yaml` は `.yml` を止めるため拡張子は `.yaml` にします）。`recommended.yaml` は `commitlint` と `remark` を動かすため、`@commitlint/cli` と `remark-cli` も一緒に導入します。`format` / `lint` ジョブは `oxfmt` / `eslint` を入れた場合だけ書きます。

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
| `hooks/post-merge/update-node-modules.yaml` | `post-merge` | なし | lockfile 変更時に依存更新（pnpm・bun・npm・yarn 順） |
| `hooks/pre-commit/remark.yaml` | `pre-commit` | `remark-cli` | ステージ済み `.md` を検査 |
| `hooks/pre-commit/yaml.yaml` | `pre-commit` | なし | `.yml` 追加を止め `.yaml` 統一 |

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
