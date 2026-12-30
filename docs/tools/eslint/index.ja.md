---
title: "ESLint"
description: "@nozomiishii/config/eslint のプリセット構成、ルール方針、import 拡張子と JSDoc の設計判断をまとめています。"
tags:
  - eslint
  - import
  - jsdoc
  - typescript
  - unicorn
aliases:
  - importの拡張子
  - import-x/extensions
  - JSDocの行頭アスタリスク
  - no-asterisk-prefix
---

`@nozomiishii/config/eslint` は `node`・`nextjs`・`tanstackStart` プリセットを提供します。このリポジトリ（`nozomiishii/config`）で `pnpm dev`（`eslint --inspect-config`）を実行すると、`node` プリセットの有効ルールを確認できます。

## 基本セットアップ

```ts
// eslint.config.ts
import { defineConfig, node } from "@nozomiishii/config/eslint";

// 用途に合うプリセットを選ぶ
export default defineConfig([...node({ typescript: { tsconfigRootDir: import.meta.dirname } })]);
```

## ルール方針

| 項目 | 方針 |
| --- | --- |
| Auto Fix 可 / 不可 | 可は `warn`、不可は `error` |
| インライン disable | `noInlineConfig: true` で無効 |
| 違反の直し方 | [ESLint トラブルシューティング](/ja/docs/tools/eslint/troubleshooting) |

## ESLint で import の拡張子を強制しない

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

- 生成ファイル（Paraglide JS `emitTsDeclarations` 等の `.js` + `.d.ts` ペア）は `"never"` 設定だと書いても省いても警告になり回避不能（[import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497)・[Biome#8893](https://github.com/biomejs/biome/issues/8893)）
- `tsc` の base は `allowImportingTsExtensions: true`（`.ts` 付きと拡張子なし両許可）、出力用 `/tsc`・`/lib` は `false` で誤った `.ts` 付き import を検知
- `antfu`・`sxzz`・`@nuxt`・`eslint-config-next`・`SvelteKit`・`eslint-config-xo`（[xo#119](https://github.com/xojs/eslint-config-xo/issues/119)）も無効

### 見送った代替案（import 拡張子）

| 案 | 見送った理由 |
| --- | --- |
| `import-x/extensions` の回避設定（`"": "never"`・`pathGroupOverrides`・resolver 変更） | 非公式な抜け道や特定ツール名埋め込み、検査形骸化 |
| `js: "always"` に切替 | ディレクトリ import 自動修正のバグ（[import-x#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413)） |
| `n/file-extension-in-import` | `.js` + `.d.ts` ペア自動修正不可、recommended 未採用（[n#39](https://github.com/eslint-community/eslint-plugin-n/issues/39)） |
| `no-restricted-syntax` で `.js` 禁止 | 独自 selector の保守コストに見合わない |

### 注意点と見直しのタイミング（import 拡張子）

- 注意: コピペで混ざった不要な `.js` や、`allowImportingTsExtensions: true` のプリセット（`base` 等）で Vite 設定以外に書いた `.ts` 拡張子は自動検知されないためレビューで拾います。
- 見直し: [import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497) と [#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413) が直ったとき。

## ESLint で JSDoc の行頭にアスタリスクを書かない

編集・コピペしやすいよう行頭 `*` を省きます（`eslint-config-xo` と同構成）。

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

### 見送った案（JSDoc）

- `unicorn/no-asterisk-prefix-in-documentation-comments` を `"off"` にして行頭 `*` を残す案は、エディタの `/**` 補完とは相性が良いものの、書きやすさ・コピペしやすさを優先して見送りました。

### 注意点と見直しのタイミング（JSDoc）

- 箇条書きは `*` ではなく `-` を使います（行頭 `* ` は TypeScript が飾り記号とみなして削るため）。
- VS Code のホバー表示では字下げが詰まるため、`@example` は左寄せになります。
- 行頭 `**太字**` は崩れやすいため箇条書きや言い回しで伝えます。
- 見直し: エディタ補完や VS Code ホバーの不便が大きいと感じたとき。
