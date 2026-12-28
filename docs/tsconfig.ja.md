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

`src/tsconfig/` の 5 プリセットの選び方と設定理由です（1 行説明は JSON 内コメントに記載）。

```text
tsconfig.json（base）
├─ /tsc             （tsc で JS 出力）
├─ /lib             （.d.ts 配布）
├─ /nextjs          （Next.js）
└─ /tanstack-start  （TanStack Start）
```

## プリセットの選び方

| プリセット | 用途 |
| --- | --- |
| `@nozomiishii/config/tsconfig`（別名 `/base`） | バンドラ（tsdown・Vite・esbuild） |
| `@nozomiishii/config/tsconfig/tsc` | `tsc` 単体で JS 出力 |
| `@nozomiishii/config/tsconfig/lib` | `.d.ts` 配布ライブラリ |
| `@nozomiishii/config/tsconfig/nextjs` | Next.js アプリ |
| `@nozomiishii/config/tsconfig/tanstack-start` | TanStack Start（Vite）アプリ |

`tsconfig.json` で選んだプリセットを継承します。

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "@nozomiishii/config/tsconfig",
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

## 共通前提

- TypeScript 6.0+ 前提（既定 `true` の `strict`・`noUncheckedSideEffectImports` は省略。[TS 6.0 リリースノート](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)、`exactOptionalPropertyTypes` 併用バグ [microsoft/TypeScript#63232](https://github.com/microsoft/TypeScript/issues/63232) は 6.0.3 で修正済み）
- CSS 直接 import 時は `declare module "*.css";` を追加（[公式](https://www.typescriptlang.org/tsconfig/#noUncheckedSideEffectImports)）
- 既定は型チェック専用（`noEmit: true`）。出力する `/tsc`・`/lib` のみ `noEmit: false` と `allowImportingTsExtensions: false` へ戻す

## base（`tsconfig.json`）の設計

### モジュール解決とトランスパイル

- `module: "preserve"`: `moduleResolution: "bundler"` 自動有効（[公式](https://www.typescriptlang.org/tsconfig/module.html#preserve)）
- `noEmit: true`: JS 出力はバンドラへ任せる
- `allowImportingTsExtensions: true`: Vite 設定等の `.ts` 相対 import を許可（拡張子なしも有効。[Vite#21546](https://github.com/vitejs/vite/issues/21546)・[Vite#22850](https://github.com/vitejs/vite/pull/22850)）
- `esModuleInterop`・`allowJs`・`resolveJsonModule: true`: CJS / `.js` / `.json` import 用（`/lib` のみ `allowJs: false`）
- `forceConsistentCasingInFileNames: true`: macOS と Linux CI の大文字・小文字差を防ぐ
- `moduleDetection: "force"`: 全ファイルをモジュール化し変数衝突を防ぐ（[解説](https://www.totaltypescript.com/cannot-redeclare-block-scoped-variable)）
- `isolatedModules: true`: 単一ファイル変換ツールで安全な構文のみ許可
- `verbatimModuleSyntax: true`: `import type` / `export type` を明示させる
- `erasableSyntaxOnly: true`: `enum` 等を禁止し Node ネイティブ TS や `tsgo` でも動かす（[TS 5.8](https://devblogs.microsoft.com/typescript/announcing-typescript-5-8/)）

### 型チェックの厳格さと速度

- `noUncheckedIndexedAccess: true`: `strict` 外の追加チェック。添字アクセスに `undefined` を含める
- `exactOptionalPropertyTypes: true`: `strict` 外の追加チェック。`x?: T` への明示的 `undefined` 代入を禁止
- `noImplicitOverride: true`: 上書きメソッドに `override` を必須化
- `skipLibCheck: true`: `node_modules` 内 `.d.ts` の再検査を省略（[解説動画](https://www.youtube.com/watch?v=zu-EgnbmcLY)）

### 対象ランタイムと標準ライブラリ

- `target: "ES2025"`: Node 22+・モダンブラウザ向け（Iterator helpers・Set メソッド・`Promise.try`。[Node Target Mapping](https://github.com/microsoft/TypeScript/wiki/Node-Target-Mapping)）
- `lib: ["ES2025", "ESNext.Disposable"]`: 未実装 `ESNext` を避けつつ Node 24+ の `using` / `await using` 型のみ追加（[MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Symbol/dispose)・[caniuse](https://caniuse.com/wf-explicit-resource-management)。Safari 未対応のためブラウザコードは注意）

## バリアントごとの差分

各コードは `compilerOptions` 内の抜粋です。

### `/tsc`（`tsconfig.tsc.json`）

```jsonc
{
  "moduleResolution": "NodeNext",
  "module": "NodeNext",
  "noEmit": false,
  "allowImportingTsExtensions": false, // noEmit: false と併用不可
  "outDir": "${configDir}/dist",
  "sourceMap": true
}
```

`tsc` 単体で Node 向け ESM を出力します。

### `/lib`（`tsconfig.lib.json`）

```jsonc
{
  "noEmit": false,
  "allowImportingTsExtensions": false,
  "declaration": true,
  "isolatedDeclarations": true, // 全 export に明示的な型注釈が必要
  "allowJs": false,             // isolatedDeclarations と併用不可 (TS5053)
  "outDir": "${configDir}/dist"
}
```

`.d.ts` を並列生成（tsdown 等）できるライブラリ向けです（[`isolatedDeclarations` 公式](https://www.typescriptlang.org/tsconfig/isolatedDeclarations.html)）。このリポジトリの `tsc` は base を使うため、`/lib` 単体の不整合は CI で自動検知されません。

### `/nextjs`（`tsconfig.nextjs.json`）

```jsonc
{
  "incremental": true,           // .tsbuildinfo で差分チェックを高速化
  "moduleResolution": "Bundler",
  "module": "ESNext",
  "jsx": "react-jsx",            // Next.js 必須
  "lib": ["dom", "ESNext"],      // TS 6.0 で dom.iterable は dom に統合済み
  "plugins": [{ "name": "next" }]
}
```

Next.js 公式既定に合わせています（[writeConfigurationDefaults.ts](https://github.com/vercel/next.js/blob/canary/packages/next/src/lib/typescript/writeConfigurationDefaults.ts)・[比較 gist](https://gist.github.com/privatenumber/3d2e80da28f84ee30b77d53e1693378f)）。

### `/tanstack-start`（`tsconfig.tanstack-start.json`）

```jsonc
{
  "moduleResolution": "Bundler",
  "module": "ESNext",
  "verbatimModuleSyntax": false, // サーバー側のクライアント混入を防ぐ
  "jsx": "react-jsx",
  "lib": ["DOM", "DOM.Iterable", "ES2025", "ESNext.Disposable"],
  "types": ["vite/client"]
}
```

[公式の build-from-scratch 手順](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch) 基準です。

- `target` は base の `ES2025` が最低要件 `ES2022` を満たすため未指定（出力ターゲットは [Vite 設定](https://vite.dev/guide/features.html#typescript) が決定）
- `lib` 上書きで消える base の `ES2025` と `ESNext.Disposable`（Playwright 等の `await using` 用）を書き直している。`types: ["vite/client"]` はアセット import と `import.meta.env` 型用（[Vite client types](https://vite.dev/guide/features.html#client-types)）
