# Repository Guidelines

単一パッケージ `@nozomiishii/config` のリポジトリ。公開ソースは `src/`、ビルド成果物は `dist/` に分離している。

## セットアップ

```sh
mise run setup
```

## ドキュメントの入口

全体マップは [docs/index.ja.md](docs/index.ja.md) にある。

- [パッケージ設計](docs/package-design.ja.md): 単一パッケージ構成・subpath・`src/` と `dist/` の分離
- [リリース運用](docs/release-operations.ja.md): Release Please 設定と npm OIDC 公開
- [導入スキル（nozomiishii-config-setup）](skills/nozomiishii-config-setup/SKILL.md): 利用側リポジトリへの導入手順（Agent Skill）

## ESLint 設定のルール方針

- 各 rule ファイルのコメントには概要を掴める短い 1 文だけ書き、詳細は公式ドキュメントへの `@see` リンクに委ねる。
- Auto Fix できる rule は `warn`、Auto Fix できない rule は `error` を基本にする。
- `src/eslint/rules/vitest.ts` は `configs.all` から不要ルールを実体験ベースで off にし、将来 `recommended` へ切り替える予定（追跡: [#2358](https://github.com/nozomiishii/config/issues/2358)）。

## ワークフローの 3 層構造

GitHub Actions は `.github/workflows/` 配下にサブディレクトリを持てないため、ファイル名先頭のアンダースコア数で役割を分ける。

| パターン | 層 | 役割 |
| --- | --- | --- |
| `<name>.yaml` | Library | 外部 caller から `uses:` で呼ぶ公開 reusable workflow |
| `_<name>.yaml` | Dogfood | 本リポジトリ自身のイベントで Library を `$/` で検証・運用する caller |
| `__<name>.yaml` | Repo-own | Library を介さない本リポジトリ専用の CI・CD |

- `release.yaml` は npm Trusted Publishers の登録ファイル名と一致させる必要があるため、例外として先頭に `_` を付けずに維持する。
