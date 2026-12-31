# Repository Guidelines

単一パッケージ `@nozomiishii/config` のリポジトリ。公開ソースは `src/`、ビルド成果物は `dist/` に分離している。

## セットアップ

```sh
mise run setup
```

## ドキュメントの入口

全体マップは [docs/index.ja.md](docs/index.ja.md) にある。

- [パッケージ設計](docs/maintenance/package-design.ja.md): 単一パッケージ構成・subpath・`src/` と `dist/` の分離
- [ワークフロー設計](docs/maintenance/workflow-design.ja.md): reusable workflow の 3 層構造・パターン選定・Job 命名規則
- [リリース運用](docs/maintenance/release-operations.ja.md): Release Please 設定と npm OIDC 公開
- [導入スキル（nozomiishii-config-setup）](skills/nozomiishii-config-setup/SKILL.md): 利用側リポジトリへの導入手順（Agent Skill）

## ESLint の方針

`warn` / `error` の使い分けや `noInlineConfig` は [ESLint のルール方針](docs/tools/eslint.ja.md#ルール方針)、lint エラーの直し方は [ESLint トラブルシューティング](docs/tools/eslint.ja.md#トラブルシューティング) に置く。

- 各ルールファイルのコメントには概要を掴める短い 1 文だけ書き、詳細は公式ドキュメントへの `@see` リンクに任せる。
- `src/eslint/rules/vitest.ts` は `configs.all` から不要ルールを実体験ベースで off にし、将来 `recommended` へ切り替える予定（追跡: [#2358](https://github.com/nozomiishii/config/issues/2358)）。
