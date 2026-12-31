---
title: "ESLint"
description: "@nozomiishii/config/eslint のプリセット構成、ルール方針、トラブルシューティング、import 拡張子と JSDoc の設計判断をまとめています。"
tags:
  - eslint
  - troubleshooting
  - import
  - jsdoc
  - typescript
  - unicorn
aliases:
  - ESLint トラブルシューティング
  - lintエラーの直し方
  - noInlineConfig
  - n/no-process-env
  - n/no-process-exit
  - unicorn/no-process-exit
  - n/no-unsupported-features/node-builtins
  - devEngines.runtime
  - no-console
  - importの拡張子
  - import-x/extensions
  - JSDocの行頭アスタリスク
  - no-asterisk-prefix
---

`@nozomiishii/config/eslint` は `node`・`nextjs`・`tanstackStart` プリセットを提供します。`nozomiishii/config` リポジトリで `pnpm dev` を実行すると、`eslint --inspect-config` が起動して `node` プリセットの有効ルールを確認できます。

## 基本セットアップ

```ts
// eslint.config.ts
import { defineConfig, node } from "@nozomiishii/config/eslint";

// 用途に合うプリセットを選ぶ
export default defineConfig([...node({ typescript: { tsconfigRootDir: import.meta.dirname } })]);
```

## ルール方針

| 対象 | 方針 |
| --- | --- |
| Auto Fix できるルール | `warn` |
| Auto Fix できないルール | `error` |
| インライン disable | `noInlineConfig: true` で無効。調整は [ルール自体を変えたいときの優先順](#ルール自体を変えたいときの優先順) に従う |

## トラブルシューティング

lint エラーは自動修正と定番パターンで直し、ルール自体の変更や無効化は相談してから進めます。

### 直し方の順番

```text
pnpm lint:fix → 定番パターン → 公式ドキュメントの修正例 → URL と修正案を添えて相談
```

定番パターンは [よく出るルール別の直し方](#よく出るルール別の直し方) を参照してください。

### ルール自体を変えたいときの優先順

定番パターンを除き、ルールの変更や無効化は独断で行わず、先に相談したうえで上から検討します。

```text
@nozomiishii/config 本体を直す（Issue 作成）
  ↓
利用側 eslint.config.ts（project/overrides）で調整
  ↓
対象 files を絞って緩和 / "off"（最終手段）
```

本体修正が必要な場合は [Issue を作成](https://github.com/nozomiishii/config/issues/new) します。

### よく出るルール別の直し方

次のパターンは事前承認済みのため相談せず適用できます。

#### `n/no-process-env`

環境変数は除外済みの `**/env.ts`・`**/env.*.ts` へ集約します（[n/no-process-env](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-env.md)）。一部だけ許可する場合は `"off"` にせず `allowedVariables` を使い、`ignores` も残します。`GLOB_SRC` は `@nozomiishii/config/eslint` から import します。

```ts
{
  files: [GLOB_SRC],
  ignores: ["**/env.ts", "**/env.*.ts"],
  name: "project/overrides",
  rules: {
    "n/no-process-env": ["error", { allowedVariables: ["HOME", "PATH"] }],
  },
}
```

#### `process.exit()` の禁止

ログや I/O の強制終了を防ぐため `process.exitCode` を使います（[n/no-process-exit](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-exit.md)・[unicorn/no-process-exit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-process-exit.md)）。

```ts
// NG
process.exit(1);

// OK
process.exitCode = 1;
```

#### `n/no-unsupported-features/node-builtins`

バージョン未指定だと `>=16.0.0` 扱いになります（[n/no-unsupported-features/node-builtins](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-unsupported-features/node-builtins.md)）。`package.json` の `engines` ではなく `devEngines.runtime` に書きます。

```json
{
  "devEngines": {
    "runtime": {
      "name": "node",
      "version": "<使用する Node.js バージョン>"
    }
  }
}
```

#### `no-console`

`console.warn` と `console.error` は許可しています（[no-console](https://eslint.org/docs/latest/rules/no-console)）。

```ts
// NG
console.log("started");

// OK
process.stdout.write("started\n");
```

## import の拡張子を強制しない

`import-x/extensions` は無効にし、拡張子の検査は `tsc` に任せます。

| 対象 | 扱い |
| --- | --- |
| 通常の TS / バンドラ構成 | ESLint で強制せず `tsc` で検査 |
| Node.js 直接実行 ESM（`bin/**/*.js` 等） | 対象リポジトリの `eslint.config.ts` で個別有効化 |

```ts
// Node.js が直接実行する ESM がある場合の例
{
  files: ["bin/**/*.js"],
  rules: {
    "import-x/extensions": ["warn", "ignorePackages"],
    "import-x/no-useless-path-segments": ["warn", { noUselessIndex: false }],
  },
}
```

### 無効にしている理由

- 生成ファイル（Paraglide JS `emitTsDeclarations` 等の `.js` + `.d.ts` ペア）は `"never"` 設定だと書いても省いても警告が出て回避できない（[import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497)・[Biome#8893](https://github.com/biomejs/biome/issues/8893)）
- [TSConfig](/ja/docs/tools/tsconfig) の `base` は `.ts` 付きと拡張子なしを両方許可（`allowImportingTsExtensions: true`）し、出力用 `/tsc`・`/lib` は `false` で誤った `.ts` 付き import を検知
- `antfu`・`sxzz`・`@nuxt`・`eslint-config-next`・`SvelteKit`・`eslint-config-xo`（[xo#119](https://github.com/xojs/eslint-config-xo/issues/119)）も無効

### import 拡張子で見送った案

| 案 | 見送った理由 |
| --- | --- |
| `import-x/extensions` の回避設定（`"": "never"`・`pathGroupOverrides`・resolver 設定変更） | 公式仕様外の挙動への依存、特定ツール名の埋め込み、または検査の無効化につながる |
| `js: "always"` に切替 | ディレクトリ import 自動修正のバグ（[import-x#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413)） |
| `n/file-extension-in-import` | `.js` + `.d.ts` ペア自動修正不可、recommended 未採用（[n#39](https://github.com/eslint-community/eslint-plugin-n/issues/39)） |
| `no-restricted-syntax` で `.js` 禁止 | 独自 selector の保守コストに見合わない |

### import 拡張子の注意点

コピペで混ざった不要な `.js` や、`allowImportingTsExtensions: true` のプリセット（`base` 等）で Vite 設定以外に書いた `.ts` 拡張子は自動検知されないためレビューで拾います。

### import 拡張子の見直しのタイミング

[import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497) と [#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413) が直ったときに見直します。

## JSDoc の行頭にアスタリスクを書かない

編集・コピペしやすいよう行頭 `*` を省きます。`eslint-config-xo` と同じ構成です。

```ts
/**
値を合計する。

- 空配列のときは 0 を返す
*/
```

### 設定しているルール

`eslint-plugin-unicorn` recommended の [`unicorn/no-asterisk-prefix-in-documentation-comments`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-asterisk-prefix-in-documentation-comments.md) に合わせ、[`src/eslint/rules/jsdoc.ts`](https://github.com/nozomiishii/config/blob/main/src/eslint/rules/jsdoc.ts) で次のルールを調整しています。

| ルール | 設定値 | 役割 |
| --- | --- | --- |
| `jsdoc/require-asterisk-prefix` | `["warn", "never"]` | 自動修正で `*` を足させない |
| `jsdoc/check-alignment` | `"off"` | `unicorn` との無限ループ防止 |
| `jsdoc/no-multi-asterisks` | `["warn", { preventAtMiddleLines: false }]` | 中間行 `**` の誤認防止 |

```text
       unicorn が * を消す   jsdoc が空白を足す
/**          →          /**         →        /**
 * 説明                 説明                   説明
 */                     */                     */
                ↑                                │
                └────── unicorn がまた消す ───────┘
```

### JSDoc で見送った案

`unicorn/no-asterisk-prefix-in-documentation-comments` を `"off"` にして行頭 `*` を残す案は、エディタの `/**` 補完とは相性が良いものの、書きやすさ・コピペしやすさを優先して見送りました。

### JSDoc の注意点

- 箇条書きは `*` ではなく `-` を使います。行頭 `* ` は TypeScript が飾り記号とみなして削るためです。
- VS Code のホバー表示では字下げが詰まるため、`@example` は左寄せになります。
- 行頭 `**太字**` は崩れやすいため箇条書きや言い回しで伝えます。

### JSDoc の見直しのタイミング

エディタ補完や VS Code ホバーの不便が大きいと感じたときに見直します。
