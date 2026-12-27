---
title: "TSConfig"
description: "How to choose among the five TSConfig presets under src/tsconfig/ and the rationale behind each compiler option."
tags:
  - typescript
  - tsconfig
---

How to choose among the five presets in `src/tsconfig/` and why each option is set (one-line comments live in the JSON files).

```text
tsconfig.json (base)
├─ /tsc             (emit JS with tsc)
├─ /lib             (publish .d.ts)
├─ /nextjs          (Next.js)
└─ /tanstack-start  (TanStack Start)
```

## Choosing a Preset

| Preset | Use Case |
| --- | --- |
| `@nozomiishii/config/tsconfig` (alias `/base`) | Bundlers (tsdown, Vite, esbuild) |
| `@nozomiishii/config/tsconfig/tsc` | Emit JS with `tsc` |
| `@nozomiishii/config/tsconfig/lib` | Libraries publishing `.d.ts` |
| `@nozomiishii/config/tsconfig/nextjs` | Next.js apps |
| `@nozomiishii/config/tsconfig/tanstack-start` | TanStack Start (Vite) apps |

Extend the matching preset in `tsconfig.json`.

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "@nozomiishii/config/tsconfig",
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

## Shared Assumptions

- Targets TypeScript 6.0+ (`strict` and `noUncheckedSideEffectImports` default to `true` and are omitted; [TS 6.0 release notes](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/), `exactOptionalPropertyTypes` bug [microsoft/TypeScript#63232](https://github.com/microsoft/TypeScript/issues/63232) fixed in 6.0.3)
- Add `declare module "*.css";` when importing CSS side effects directly ([reference](https://www.typescriptlang.org/tsconfig/#noUncheckedSideEffectImports))
- Typecheck-only (`noEmit: true`) by default; only `/tsc` and `/lib` flip `noEmit: false` and `allowImportingTsExtensions: false`

## Base (`tsconfig.json`) Design

### Module Resolution and Transpilation

- `module: "preserve"`: implies `moduleResolution: "bundler"` ([reference](https://www.typescriptlang.org/tsconfig/module.html#preserve))
- `noEmit: true`: leave JS emit to bundlers
- `allowImportingTsExtensions: true`: allow `.ts` relative imports for Vite configs; extensionless imports stay valid ([Vite#21546](https://github.com/vitejs/vite/issues/21546), [Vite#22850](https://github.com/vitejs/vite/pull/22850))
- `esModuleInterop`, `allowJs`, `resolveJsonModule: true`: CJS / `.js` / `.json` imports (`/lib` sets `allowJs: false`)
- `forceConsistentCasingInFileNames: true`: prevent macOS vs Linux CI casing bugs
- `moduleDetection: "force"`: treat every file as a module to avoid global collisions ([guide](https://www.totaltypescript.com/cannot-redeclare-block-scoped-variable))
- `isolatedModules: true`: restrict to syntax safe for single-file transpilers
- `verbatimModuleSyntax: true`: require explicit `import type` / `export type`
- `erasableSyntaxOnly: true`: forbid `enum` etc. for native Node TS and `tsgo` ([TS 5.8](https://devblogs.microsoft.com/typescript/announcing-typescript-5-8/))

### Strictness and Speed

- `noUncheckedIndexedAccess: true`: extra check beyond `strict`; include `undefined` on index reads
- `exactOptionalPropertyTypes: true`: extra check beyond `strict`; forbid passing `undefined` explicitly to `x?: T`
- `noImplicitOverride: true`: require `override` on overridden methods
- `skipLibCheck: true`: skip re-checking `node_modules` `.d.ts` files ([video](https://www.youtube.com/watch?v=zu-EgnbmcLY))

### Target Runtime and Standard Library

- `target: "ES2025"`: Iterator helpers, Set methods, and `Promise.try` for Node 22+ and modern browsers ([Node Target Mapping](https://github.com/microsoft/TypeScript/wiki/Node-Target-Mapping))
- `lib: ["ES2025", "ESNext.Disposable"]`: skip unfinished `ESNext` APIs while adding Node 24+ `using` / `await using` types ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Symbol/dispose), [caniuse](https://caniuse.com/wf-explicit-resource-management); Safari lacks support in browser code)

## Variant Differences

Each snippet shows the `compilerOptions` overrides.

### `/tsc` (`tsconfig.tsc.json`)

```jsonc
{
  "moduleResolution": "NodeNext",
  "module": "NodeNext",
  "noEmit": false,
  "allowImportingTsExtensions": false, // incompatible with noEmit: false
  "outDir": "${configDir}/dist",
  "sourceMap": true
}
```

Emits Node ESM directly with `tsc`.

### `/lib` (`tsconfig.lib.json`)

```jsonc
{
  "noEmit": false,
  "allowImportingTsExtensions": false,
  "declaration": true,
  "isolatedDeclarations": true, // requires explicit types on exports
  "allowJs": false,             // incompatible with isolatedDeclarations (TS5053)
  "outDir": "${configDir}/dist"
}
```

For libraries emitting `.d.ts` in parallel with tools like tsdown ([`isolatedDeclarations` reference](https://www.typescriptlang.org/tsconfig/isolatedDeclarations.html)). This repo runs `tsc` on the base preset, so `/lib`-only regressions are not caught automatically in CI.

### `/nextjs` (`tsconfig.nextjs.json`)

```jsonc
{
  "incremental": true,           // speed up checks with .tsbuildinfo
  "moduleResolution": "Bundler",
  "module": "ESNext",
  "jsx": "react-jsx",            // required by Next.js
  "lib": ["dom", "ESNext"],      // dom.iterable merged into dom in TS 6.0
  "plugins": [{ "name": "next" }]
}
```

Matches Next.js defaults ([writeConfigurationDefaults.ts](https://github.com/vercel/next.js/blob/canary/packages/next/src/lib/typescript/writeConfigurationDefaults.ts), [comparison gist](https://gist.github.com/privatenumber/3d2e80da28f84ee30b77d53e1693378f)).

### `/tanstack-start` (`tsconfig.tanstack-start.json`)

```jsonc
{
  "moduleResolution": "Bundler",
  "module": "ESNext",
  "verbatimModuleSyntax": false, // avoid pulling server modules into client bundles
  "jsx": "react-jsx",
  "lib": ["DOM", "DOM.Iterable", "ES2025", "ESNext.Disposable"],
  "types": ["vite/client"]
}
```

Aligned with the [official build-from-scratch guide](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch).

- `target` inherits `ES2025`, satisfying `ES2022` minimum ([Vite](https://vite.dev/guide/features.html#typescript) controls emit target)
- Re-declares base `ES2025` and `ESNext.Disposable` (for `await using`, e.g. Playwright) because `lib` overrides replace base; `types: ["vite/client"]` adds asset and `import.meta.env` types ([Vite client types](https://vite.dev/guide/features.html#client-types))
