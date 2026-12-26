---
title: "TSConfig"
description: "src/tsconfig/ に置いている 5 つのプリセットの選び方と、各オプションの選定理由をまとめています。"
tags:
  - typescript
  - tsconfig
aliases:
  - tsconfigの選定理由
  - プリセットの選定理由
---

`src/tsconfig/` に置いている 5 つのプリセットの選び方と、各オプションをその値にした理由をまとめています。各オプションの 1 行説明は JSON ファイル内のコメントに書いています。

```text
tsconfig.json（base）
├─ /tsc             （tsc で JS を出力）
├─ /lib             （.d.ts を配布）
├─ /nextjs          （Next.js）
└─ /tanstack-start  （TanStack Start）
```

## プリセットの選び方

| プリセット | 用途 |
| --- | --- |
| `@nozomiishii/config/tsconfig`（別名 `/base`） | バンドラ（tsdown・Vite・esbuild 等）でビルドするプロジェクト |
| `@nozomiishii/config/tsconfig/tsc` | `tsc` 単体で JS を出力するプロジェクト |
| `@nozomiishii/config/tsconfig/lib` | 型定義（`.d.ts`）を配布するライブラリ |
| `@nozomiishii/config/tsconfig/nextjs` | Next.js アプリ |
| `@nozomiishii/config/tsconfig/tanstack-start` | TanStack Start（Vite）アプリ |

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "@nozomiishii/config/tsconfig",
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

## 全プリセットの共通前提

- TypeScript 6.0 以降を前提にしています
  - TS 6.0 で既定が `true` になった `strict` と `noUncheckedSideEffectImports` は重複指定していません（[TS 6.0 リリースノート](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)、`exactOptionalPropertyTypes` との併用バグ [microsoft/TypeScript#63232](https://github.com/microsoft/TypeScript/issues/63232) は 6.0.3 で修正済み）。
  - `noUncheckedSideEffectImports` が有効なため、CSS などのアセットを直接 import するプロジェクトでは `declare module "*.css";` の型宣言を追加します（[公式リファレンス](https://www.typescriptlang.org/tsconfig/#noUncheckedSideEffectImports)）。
- 既定では `tsc` を型チェック専用（`noEmit: true`）にしています
  - JS 出力はバンドラに任せ、`tsc` で出力する `/tsc` と `/lib` だけ `noEmit: false` を上書きします。
  - `noEmit: false` と `allowImportingTsExtensions: true` は併用できないため、`/tsc` と `/lib` では `allowImportingTsExtensions: false` へ戻しています。

## base（`tsconfig.json`）の設計

全バリアントの土台となる基本設定です。

### モジュール解決とトランスパイル

- `module: "preserve"`
  - import / export を変換せず残し、`moduleResolution: "bundler"` を自動で有効にします（[公式リファレンス](https://www.typescriptlang.org/tsconfig/module.html#preserve)）。
- `noEmit: true`
  - `tsc` を型チェック専用にし、JS 出力はバンドラへ任せます。
- `allowImportingTsExtensions: true`
  - Node ネイティブ ESM が求める `.ts` 付き相対 import（Vite 設定など）を通します。拡張子なしも引き続き有効です（[Vite#21546](https://github.com/vitejs/vite/issues/21546)・[Vite#22850](https://github.com/vitejs/vite/pull/22850)）。
- `esModuleInterop: true`・`allowJs: true`・`resolveJsonModule: true`
  - CommonJS・`.js`・`.json` を標準的に import できるようにします。`/lib` では `allowJs: false` で打ち消します。
- `forceConsistentCasingInFileNames: true`
  - macOS と Linux（CI）の間でファイル名の大文字・小文字違いによるエラーを防ぎます。
- `moduleDetection: "force"`
  - 全ファイルをモジュールとして扱い、別ファイル間の同名変数衝突を防ぎます（[解説](https://www.totaltypescript.com/cannot-redeclare-block-scoped-variable)）。
- `isolatedModules: true`
  - ファイル単位で変換するツール（tsdown・Vite・esbuild）で壊れない書き方だけ許可します。
- `verbatimModuleSyntax: true`
  - `import type` / `export type` を明示させ、変換後に不要な import が残るのを防ぎます。
- `erasableSyntaxOnly: true`
  - `enum` や runtime `namespace` など型除去だけでは消せない構文を禁止し、Node ネイティブ TS 実行や `tsgo` でも動く範囲に絞ります（[TS 5.8 リリースノート](https://devblogs.microsoft.com/typescript/announcing-typescript-5-8/)）。

### 型チェックの厳格さと速度

- `noUncheckedIndexedAccess: true`
  - `strict` に含まれない追加チェックです。配列やオブジェクトの添字アクセスに `undefined` を含めて安全に扱います。
- `exactOptionalPropertyTypes: true`
  - `strict` に含まれない追加チェックです。`x?: T` へ明示的に `undefined` を渡せないようにします。
- `noImplicitOverride: true`
  - 継承クラスのメソッド上書き時に `override` の明示を必須にします。
- `skipLibCheck: true`
  - `node_modules` 内の `.d.ts` 再検査を省いて型チェックを速くします（[解説動画](https://www.youtube.com/watch?v=zu-EgnbmcLY)）。

### 対象ランタイムと標準ライブラリ

- `target: "ES2025"`
  - Node 22+ や主要モダンブラウザで対応済みの Iterator helpers・Set メソッド・`Promise.try` を使います（[Node Target Mapping](https://github.com/microsoft/TypeScript/wiki/Node-Target-Mapping)）。
- `lib: ["ES2025", "ESNext.Disposable"]`
  - `ESNext` 全体だと未実装 API（Temporal 等）まで通るため、`ES2025` に Node 24+ で使える `using` / `await using` 用型だけ足します（[MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Symbol/dispose)・[caniuse](https://caniuse.com/wf-explicit-resource-management)）。
  - Safari は未対応のためブラウザコードでは注意します。

## バリアントごとの差分

### `/tsc`（`tsconfig.tsc.json`）

`tsc` 単体で JS を出力する Node / CLI プロジェクト向けです。

- `module: "NodeNext"`・`moduleResolution: "NodeNext"`
  - バンドラ前提の `preserve` から、Node 向け ESM 出力へ切り替えます。
- `noEmit: false`
  - JS ファイルの出力を有効にします。
- `allowImportingTsExtensions: false`
  - `noEmit: false` では `tsc` がエラーにするため無効へ戻します。
- `outDir: "${configDir}/dist"`・`sourceMap: true`
  - 出力先を `dist` に揃え、デバッグ用ソースマップを出力します。

### `/lib`（`tsconfig.lib.json`）

型定義（`.d.ts`）を配布するライブラリ向けです。

- `noEmit: false`・`allowImportingTsExtensions: false`
  - 型定義の出力を有効にし、`tsc` の併用エラーを避けます。
- `declaration: true`
  - `.d.ts` ファイルを生成します。
- `isolatedDeclarations: true`
  - tsdown 等が `.d.ts` を並列に高速生成できるようにします。全 export に明示的な型注釈が必要です（[公式リファレンス](https://www.typescriptlang.org/tsconfig/isolatedDeclarations.html)）。
- `allowJs: false`
  - `isolatedDeclarations` と `allowJs: true` は併用不可（TS5053）のため base の許可を打ち消します。
- `outDir: "${configDir}/dist"`
  - 出力先を `dist` に揃えます。
- 注意点
  - このリポジトリ自身の `tsc` は base プリセットを使うため、`/lib` 単体の不整合は CI で自動検知されません。

### `/nextjs`（`tsconfig.nextjs.json`）

Next.js アプリ向けです。

- `incremental: true`
  - `.tsbuildinfo` を使った差分チェックで再検査を速くします。
- `module: "ESNext"`・`moduleResolution: "Bundler"`
  - Next.js 公式の推奨値に合わせます。
- `jsx: "react-jsx"`
  - Next.js が React automatic runtime を必須とするため指定します（[Next.js writeConfigurationDefaults.ts](https://github.com/vercel/next.js/blob/canary/packages/next/src/lib/typescript/writeConfigurationDefaults.ts)）。
- `lib: ["dom", "ESNext"]`
  - Next.js 公式の既定に合わせてブラウザ DOM 型と `ESNext` を指定します。TS 6.0 で `dom.iterable` は `dom` に統合済みです（[比較 gist](https://gist.github.com/privatenumber/3d2e80da28f84ee30b77d53e1693378f)）。
- `plugins: [{ "name": "next" }]`
  - Next.js のエディタ向け型チェックプラグインを有効にします。

### `/tanstack-start`（`tsconfig.tanstack-start.json`）

TanStack Start（Vite）アプリ向けです。[公式の build-from-scratch 手順](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch)を基準にしています。

- `module: "ESNext"`・`moduleResolution: "Bundler"`
  - TanStack Start・Vite 公式の推奨値に合わせます。
  - `target` は公式の最低要件 `ES2022` を base の `ES2025` が満たすため上書きしません。出力ターゲットは Vite 側の設定が使われます（[Vite の TypeScript](https://vite.dev/guide/features.html#typescript)）。
- `jsx: "react-jsx"`
  - React automatic runtime を有効にします。
- `verbatimModuleSyntax: false`
  - サーバー側モジュールがクライアントバンドルへ混ざるのを防ぐため公式案内に従い無効にします。
- `lib: ["DOM", "DOM.Iterable", "ES2025", "ESNext.Disposable"]`
  - DOM 型を足しつつ、上書きで消える base の `ES2025` と `ESNext.Disposable` を補います。
  - `ESNext.Disposable` は Playwright 等で `await using` を使うために残しています。
- `types: ["vite/client"]`
  - アセット import や `import.meta.env` の型を有効にします（[Vite client types](https://vite.dev/guide/features.html#client-types)）。
