---
title: "ワークフロー一覧"
description: "nozomiishii/config が提供する GitHub Actions の reusable workflow 一覧とバージョン固定方法をまとめています。"
tags:
  - github-actions
  - workflows
aliases:
  - reusable workflows
  - 共通ワークフロー
---

共有設定パッケージとあわせて、GitHub Actions の reusable workflow を `.github/workflows/` から提供しています。

## 提供する reusable workflow

| ワークフロー | 主な用途 | ドキュメント |
| --- | --- | --- |
| [`recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/recommended.yaml) | PR タイトル・秘密情報・Markdown・GitHub Actions の一括検証 | [recommended](/ja/docs/workflows/recommended) |
| [`release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/release-please.yaml) | Release Please 実行と `CHANGELOG.md` 自動整形 | [release-please](/ja/docs/workflows/release-please) |
| [`cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview.yaml) | Cloudflare Workers の PR プレビュー配信・Access 検証・URL コメント | [cloudflare-preview](/ja/docs/workflows/cloudflare-preview) |
| [`cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview-cleanup.yaml) | PR クローズ時の Cloudflare プレビューと一時 D1 の削除 | [cloudflare-preview](/ja/docs/workflows/cloudflare-preview) |
| [`storybook-test.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) | Storybook の VRT・A11y 検証と基準画像の自動更新 | [Storybook・Vitest](/ja/docs/storybook) |
| [`storybook-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) | Storybook の Workers プレビュー配信・Access 検証・URL コメント | [Storybook・Vitest](/ja/docs/storybook) |
| [`storybook-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) | Storybook の Workers 本番配信・Access 検証 | [Storybook・Vitest](/ja/docs/storybook) |

## バージョン固定

[Conventional Commits](https://www.conventionalcommits.org/) と [Release Please](https://github.com/googleapis/release-please) でタグを管理しています。呼び出し側はコミット SHA で固定し、同じ行のコメントにタグ名を添えると Renovate が更新 PR を作成します。

```yaml
uses: nozomiishii/config/.github/workflows/recommended.yaml@<sha> # vX.Y.Z
```

## 関連ドキュメント

- [Workflow 設計規約](/ja/docs/workflows/authoring): パターン選定・Job 命名規則・3 層構造
- [はじめに](/ja/docs/getting-started): 利用側リポジトリの初期導入手順
- [リリース運用](/ja/docs/release-operations): このリポジトリ自身のリリースと npm OIDC 公開
