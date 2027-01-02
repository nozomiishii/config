---
title: "remark"
description: "Markdown の lint に remark を採用した理由と、有効にしているルールの内容・無効化方法をまとめています。"
tags:
  - remark
  - markdown
  - lint
aliases:
  - Markdownのlint選定
  - remark-configの選定理由
  - remarkルール一覧
  - remark rules
  - remarkignore
  - remarkのgitignore
  - ignore-path
---

Markdown の検査に `@nozomiishii/config/remark`（remark + `remark-lint`）を使います。mdast で構文を区別するためコード内は誤検知しません。

## 設定ファイル

`package.json` に `"type": "module"` を設定し、`.remarkrc.js` を置きます（`.remarkrc.ts` は自動認識されません）。

```js
export { default } from "@nozomiishii/config/remark";
```

## 設計方針

- 自動修正を行わない検査専用で、全ルールを `error` 登録し `--frail` なしで失敗させます。
- 実行は利用側の `remark-cli` に任せます。JS / TS リンタから独立しているため、Oxlint 移行後も ESLint を残さずに済みます。
- 必要な CLI が `remark-cli` だけなので、`eslint` や `typescript` を持たないリポジトリでも共通 CI（[_recommended.yaml](/ja/docs/workflows/recommended)）から同じ設定で実行できます。
- `unified` ベースのため MDX や Obsidian 構文もプラグインで拡張できます。

## 見送った案

| 案 | 見送った理由 |
| --- | --- |
| ESLint（`@eslint/markdown` + 自作プラグイン） | Oxlint 非対応のため ESLint が残り、共通 CI でも ESLint 環境が必要になる |
| `markdownlint-cli2` + カスタムルール | `MD029` で番号付きリスト自体を禁止できず AST 拡張も書きにくい |
| 自前 `defineConfig` の `overrides` | `unified-engine` 標準では不採用（[unifiedjs/unified-engine#56](https://github.com/unifiedjs/unified-engine/issues/56)）。サブフォルダ `.remarkrc.js` とコメントで割り切るほうがシンプル |

## ルール一覧

| ルール | 実装 | 内容 |
| --- | --- | --- |
| [`fenced-code-flag`](#fenced-code-flag) | 公式 | コードブロックの言語指定を必須 |
| [`heading-increment`](#heading-increment) | 公式 | 見出しレベルの飛ばしを禁止 |
| [`no-multiple-toplevel-headings`](#no-multiple-toplevel-headings) | 公式 | `#` 見出しの 2 個以上を禁止 |
| [`no-ordered-list`](#no-ordered-list) | カスタム | 番号付きリストを禁止 |
| [`no-numbered-heading`](#no-numbered-heading) | カスタム | 見出しの連番を禁止 |
| [`no-strong`](#no-strong) | カスタム | 太字を禁止 |
| [`no-em-dash`](#no-em-dash) | カスタム | em dash を禁止 |
| [`no-raw-encoded-url`](#no-raw-encoded-url) | カスタム | パーセントエンコード済み URL の直貼りを禁止 |
| [`gmail-url-format`](#gmail-url-format) | カスタム | メールアドレス指定の `Rfc822msgid` / `#inbox` 以外の Gmail URL を禁止 |

### `fenced-code-flag`

export: `remarkLintFencedCodeFlag`（[`remark-lint-fenced-code-flag`](https://github.com/remarkjs/remark-lint/tree/main/packages/remark-lint-fenced-code-flag)）。ハイライトが効くよう言語指定を必須にします。

```text
OK: ```ts
NG: ```
```

### `heading-increment`

export: `remarkLintHeadingIncrement`（[`remark-lint-heading-increment`](https://github.com/remarkjs/remark-lint/tree/main/packages/remark-lint-heading-increment)）。アウトライン崩れを防ぐため階層飛ばしを禁止します（先頭 `##` や `##` の連続は OK）。

```markdown
OK: ## 見出し → ### 小見出し
NG: ## 見出し → #### 小見出し
```

### `no-multiple-toplevel-headings`

export: `remarkLintNoMultipleToplevelHeadings`（[`remark-lint-no-multiple-toplevel-headings`](https://github.com/remarkjs/remark-lint/tree/main/packages/remark-lint-no-multiple-toplevel-headings)）。主題を 1 つに絞るため `#` を 2 つ以上置けません（`#` なしは OK）。

```markdown
OK: # タイトル が 0〜1 個
NG: # タイトルA と # タイトルB が混在
```

### `no-ordered-list`

export: `noOrderedList`。順番は上から読めば分かり、差し替え時の番号ズレ差分も防げるため箇条書きに統一します。

```markdown
OK: - 手順A
NG: 1. 手順A / 1) 手順A
```

### `no-numbered-heading`

export: `noNumberedHeading`。順序は配置順で分かり、見出しを差し替えたときの番号ズレも防げるため先頭の連番（`1. `・`1) `・`1.2. `・`1．`・`1、`）を禁止します。バージョン表記（`## 2.0 の変更点` など）は対象外です。

```markdown
OK: ## セットアップ / ## 2.0 の変更点
NG: ## 1. セットアップ / ## 1) セットアップ / ## 1．セットアップ
```

### `no-strong`

export: `noStrong`。太字だけ拾い読みされやすいため、見出し・箇条書き・表で構造を示します。

```markdown
OK: ## 要点 / - 重要項目
NG: **重要** / __重要__
```

### `no-em-dash`

export: `noEmDash`。生成文の癖として目立ちやすいため、見出し・箇条書き・句読点で区切ります。

```text
OK: 設定は JSON です。詳細は公式を確認します。
NG: 設定は JSON — 詳細は公式を確認します。
```

### `no-raw-encoded-url`

export: `noRawEncodedUrl`。開かずに内容が判別できないためラベル付きリンクにします。

```markdown
OK: [日本語ページ](https://example.com/%E3%81%82)
NG: https://example.com/%E3%81%82
```

### `gmail-url-format`

export: `gmailUrlFormat`。複数アカウントでの取り違えや検索結果のぶれを防ぐため、本文リンクと frontmatter の Gmail URL はメールアドレス指定の `Rfc822msgid` 形式（受信トレイは `#inbox`）に統一します。

```text
OK: https://mail.google.com/mail/u/user@gmail.com#search/Rfc822msgid%3Aabc%40example.com
OK: https://mail.google.com/mail/u/user@gmail.com#inbox
NG: https://mail.google.com/mail/u/0/#inbox
NG: https://mail.google.com/mail/u/user@gmail.com#all/1a24127a9afb9c3c
```

## 一部だけルールを無効化する

サブフォルダに `.remarkrc.js` を置くか、ファイル内で `<!--lint disable <rule>-->` を使います。

```js
import remarkConfig, { noOrderedList } from "@nozomiishii/config/remark";

export default {
  plugins: [remarkConfig, [noOrderedList, false]],
};
```

## 除外設定

`remark-cli` は既定で `node_modules` を飛ばし `.remarkignore` を自動探索するだけなので、`.gitignore` や `.git` は明示して除外します。

```text
.remarkignore を使う or ルートに .gitignore が無い？
├── NO  → --ignore-path .gitignore --ignore-pattern .git
│         （除外を書く場所: ルート .gitignore）
└── YES → --ignore-pattern .git
          （除外を書く場所: .remarkignore）
```

### 除外設定の注意点

- `--ignore-path` 指定時は `.remarkignore` の自動探索が止まるため、必要パターンを移します。
- `--ignore-path .gitignore` はルートのみ参照します。無いと `--silently-ignore` 付きでも `Cannot find file` で終了し、サブディレクトリ側は読まれません。
- `hooks/pre-commit/remark.yaml` はステージ済みのみ対象のため両方省略し、`.remarkignore` 自動探索を活かします。

## 注意点

- ルート `.remarkrc.js` 1 箇所で特定ファイルの例外一覧管理はできません。サブフォルダ側は自動継承しないためベースを再読み込みします。
- `remark-lint` には `--fix` がありません。
- 共通 CI（[_recommended.yaml](/ja/docs/workflows/recommended)）は `pnpm install --workspace-root` でルート依存のみを導入するため、`.remarkrc.js` から参照するカスタムプラグインはルートの `devDependencies` に置きます。

## 見直しのタイミング

Oxlint が Markdown の lint（カスタムルール含む）に対応したときに見直します。
