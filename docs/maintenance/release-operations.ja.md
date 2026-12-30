---
title: "リリース運用"
description: "Release Please の設定意図と、npm Trusted Publishers（OIDC）を使った自動公開フローをまとめています。"
tags:
  - release
  - github-actions
aliases:
  - リリース運用
  - release-please
  - include-component-in-tag
  - bootstrap-sha
---

本リポジトリ内の [release-please.yaml](/ja/docs/workflows/release-please)（`$/` 自己参照）と [.github/workflows/release.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/release.yaml) で自動化しています。`release.yaml` は npm Trusted Publishers（OIDC）の登録ファイル名と一致させるため、3 層規則の例外として先頭に `_` を付けずに維持しています。

```text
main へ push
  ↓
Release Please（リリース PR 作成・更新）
  ↓ リリース PR マージ
新タグ作成（releases_created == 'true'）
  ↓
publish ジョブ（ref をタグ固定・npm OIDC 公開・provenance 付与）
```

## Release Please の設定意図

[.github/.release-please-config.json](https://github.com/nozomiishii/config/blob/main/.github/.release-please-config.json) はコメント不可（[公式スキーマ](https://github.com/googleapis/release-please/blob/main/schemas/config.json) が `additionalProperties: false`）のため、主要キーの理由をここへ置きます。

```jsonc
// 主要キーの抜粋（コメントは説明用。実ファイルにコメントは書けません）
{
  "bootstrap-sha": "<commit-sha>",                          // 過去履歴の遡り・API 制限回避（実値は .release-please-config.json を参照）
  "include-component-in-tag": false,                        // @nozomiishii/config-v1.0.0 ではなく v1.0.0 に揃える
  "pull-request-title-pattern": "chore: release ${version}" // commitlint（scope 禁止）に合わせる
}
```

`pull-request-title-pattern` の基準は [commitlint のルール](/ja/docs/tools/commitlint) を参照してください。

## npm 公開のポイント

- 公開トリガー: `releases_created == 'true'`（タグ作成時のみ）
- チェックアウト: `ref: ${{ needs.release-please.outputs.tag_name }}`（連続マージ時の誤公開防止）
- 認証: 長期トークン不要の [npm Trusted Publishers（OIDC）](https://docs.npmjs.com/trusted-publishers)（`publishConfig.provenance: true`）

## リポジトリ設定の管理先

ブランチ保護・squash merge・必須チェックなどのリポジトリ設定は [nozomiishii/infra](https://github.com/nozomiishii/infra) の OpenTofu で管理します。GitHub 画面や `gh api` から直接書き換えません。
