---
title: "ESLint"
description: "Presets, severity policy, and design rationale for import extensions and JSDoc formatting in @nozomiishii/config/eslint."
tags:
  - eslint
  - import
  - jsdoc
  - typescript
  - unicorn
---

`@nozomiishii/config/eslint` provides `node`, `nextjs`, and `tanstackStart` presets. Run `pnpm dev` (`eslint --inspect-config`) in this repository (`nozomiishii/config`) to browse rules enabled by the `node` preset locally.

## Basic Setup

```ts
// eslint.config.ts
import { defineConfig, node } from "@nozomiishii/config/eslint";

// Choose the preset that fits your app
export default defineConfig([...node({ typescript: { tsconfigRootDir: import.meta.dirname } })]);
```

## Rule Policy

| Item | Policy |
| --- | --- |
| Auto-fixable / manual | `warn` if auto-fixable, `error` otherwise |
| Inline disables | Disabled via `noInlineConfig: true` |
| Fix order | [ESLint Troubleshooting](/en/docs/tools/eslint/troubleshooting) |

## Do Not Enforce Import Extensions

`import-x/extensions` is disabled so `tsc` owns extension validation.

| Target | Policy |
| --- | --- |
| Standard TS / bundler projects | Do not enforce in ESLint; check via `tsc` |
| Node.js ESM (`bin/**/*.js`, etc.) | Enable per-file in consumer `eslint.config.ts` |

```ts
// Example for files executed directly as Node.js ESM
{
  files: ["bin/**/*.js"],
  rules: {
    "import-x/extensions": ["warn", "ignorePackages"],
    "import-x/no-useless-path-segments": ["warn", { noUselessIndex: false }],
  },
}
```

### Why It Is Disabled

- Generated `.js` + `.d.ts` pairs (e.g. Paraglide JS `emitTsDeclarations`) trigger unavoidable warnings under `"never"` ([import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497), [Biome#8893](https://github.com/biomejs/biome/issues/8893))
- `tsc` base allows both `.ts` and extensionless imports (`allowImportingTsExtensions: true`); `/tsc` and `/lib` set `false` to catch invalid `.ts` extensions
- `antfu`, `sxzz`, `@nuxt`, `eslint-config-next`, `SvelteKit`, and `eslint-config-xo` ([xo#119](https://github.com/xojs/eslint-config-xo/issues/119)) also leave it disabled

### Rejected Alternatives (Import Extensions)

| Alternative | Reason Rejected |
| --- | --- |
| `import-x/extensions` workarounds (`"": "never"`, `pathGroupOverrides`, resolver order) | Unofficial loopholes, tool-specific names, or disables checks |
| Switch to `js: "always"` | Directory import autofix bug ([import-x#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413)) |
| `n/file-extension-in-import` | Cannot autofix `.js` + `.d.ts` pairs; excluded from recommended ([n#39](https://github.com/eslint-community/eslint-plugin-n/issues/39)) |
| Forbid `.js` via `no-restricted-syntax` | Custom selector maintenance outweighs benefit |

### Caveats and When to Revisit (Import Extensions)

- Caveat: Stray `.js` extensions or `.ts` extensions outside Vite configs in presets with `allowImportingTsExtensions: true` (`base`, etc.) are not auto-detected; catch them in review.
- Revisit: Once [import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497) and [#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413) are fixed.

## Omit Leading Asterisks in JSDoc

Leading `*` prefixes are omitted for easier prose editing and copy-paste (same setup as `eslint-config-xo`).

```ts
/**
Sum the provided values.

- Returns 0 for an empty array
*/
```

### Configured Rules

To align with [`unicorn/no-asterisk-prefix-in-documentation-comments`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-asterisk-prefix-in-documentation-comments.md) (in `eslint-plugin-unicorn` recommended), [`src/eslint/rules/jsdoc.ts`](https://github.com/nozomiishii/config/blob/main/src/eslint/rules/jsdoc.ts) adjusts the following rules:

| Rule | Setting | Purpose |
| --- | --- | --- |
| `jsdoc/require-asterisk-prefix` | `["warn", "never"]` | Prevent autofix from adding `*` |
| `jsdoc/check-alignment` | `"off"` | Avoid autofix loop with `unicorn` |
| `jsdoc/no-multi-asterisks` | `["warn", { preventAtMiddleLines: false }]` | Allow `**` in middle lines |

```text
       unicorn removes *    jsdoc adds space
/**          →          /**         →        /**
 * text                 text                   text
 */                     */                     */
                ↑                                │
                └────── unicorn removes it ──────┘
```

### Rejected Alternatives (JSDoc)

- Disabling `unicorn/no-asterisk-prefix-in-documentation-comments` to keep leading `*` fits editor `/**` autocomplete, but prose editing and copy-paste ergonomics were prioritized.

### Caveats and When to Revisit (JSDoc)

- Use `-` instead of `*` for lists (TypeScript strips leading `* ` as decorative syntax).
- VS Code hover collapses leading indentation, so `@example` snippets render flush left.
- Avoid leading `**bold**`; use lists or clear phrasing instead.
- Revisit: If editor autocomplete or VS Code hover friction becomes significant.
