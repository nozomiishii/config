---
title: "ESLint"
description: "Presets, severity policy, troubleshooting, and design rationale for import extensions and JSDoc formatting in @nozomiishii/config/eslint."
tags:
  - eslint
  - troubleshooting
  - import
  - jsdoc
  - typescript
  - unicorn
---

`@nozomiishii/config/eslint` provides `node`, `nextjs`, and `tanstackStart` presets. Run `pnpm dev` in the `nozomiishii/config` repository to launch `eslint --inspect-config` and browse rules enabled by the `node` preset locally.

## Basic Setup

```ts
// eslint.config.ts
import { defineConfig, node } from "@nozomiishii/config/eslint";

// Choose the preset that fits your app
export default defineConfig([...node({ typescript: { tsconfigRootDir: import.meta.dirname } })]);
```

## Rule Policy

| Area | Policy |
| --- | --- |
| Auto-fixable rules | `warn` |
| Non-auto-fixable rules | `error` |
| Inline disables | Disabled via `noInlineConfig: true`; follow [Priority Order for Changing Rules](#priority-order-for-changing-rules) instead |

## Troubleshooting

Fix lint errors with autofix and common patterns first, and agree before changing or disabling rules.

### Fix Order

```text
pnpm lint:fix → Common patterns → Official rule docs example → Discuss with URL & proposal
```

See [Common Rule Fixes](#common-rule-fixes) for the pre-approved patterns.

### Priority Order for Changing Rules

Outside the common patterns below, do not change or disable rules without agreeing first, and prefer options from top to bottom.

```text
Fix @nozomiishii/config itself (open an issue)
  ↓
Adjust in consumer eslint.config.ts (project/overrides)
  ↓
Scope relaxation or "off" to narrow files (last resort)
```

For fixes to `@nozomiishii/config` itself, open an [issue](https://github.com/nozomiishii/config/issues/new).

### Common Rule Fixes

The patterns below are pre-approved and safe to apply without extra sign-off.

#### `n/no-process-env`

Centralize env reads in excluded `**/env.ts` or `**/env.*.ts` files ([n/no-process-env](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-env.md)). To allow specific variables, use `allowedVariables` instead of `"off"`, keep `ignores`, and import `GLOB_SRC` from `@nozomiishii/config/eslint`.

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

#### Disallowing `process.exit()`

Assign `process.exitCode` so pending logs and I/O flush properly ([n/no-process-exit](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-exit.md), [unicorn/no-process-exit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-process-exit.md)).

```ts
// NG
process.exit(1);

// OK
process.exitCode = 1;
```

#### `n/no-unsupported-features/node-builtins`

Without a Node.js version, it assumes `>=16.0.0` ([n/no-unsupported-features/node-builtins](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-unsupported-features/node-builtins.md)). Declare it in `package.json` under `devEngines.runtime`, not `engines`.

```json
{
  "devEngines": {
    "runtime": {
      "name": "node",
      "version": "<your Node.js version>"
    }
  }
}
```

#### `no-console`

`console.warn` and `console.error` are allowed ([no-console](https://eslint.org/docs/latest/rules/no-console)).

```ts
// NG
console.log("started");

// OK
process.stdout.write("started\n");
```

## Do Not Enforce Import Extensions

`import-x/extensions` is disabled so `tsc` owns extension validation.

| Target | Policy |
| --- | --- |
| Standard TS / bundler projects | Do not enforce in ESLint; check via `tsc` |
| Direct Node.js ESM (`bin/**/*.js`, etc.) | Enable per-file in consumer `eslint.config.ts` |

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
- [TSConfig](/en/docs/tools/tsconfig) `base` allows both `.ts` and extensionless imports (`allowImportingTsExtensions: true`); `/tsc` and `/lib` set `false` to catch invalid `.ts` extensions
- `antfu`, `sxzz`, `@nuxt`, `eslint-config-next`, `SvelteKit`, and `eslint-config-xo` ([xo#119](https://github.com/xojs/eslint-config-xo/issues/119)) also leave it disabled

### Rejected Import Extension Alternatives

| Alternative | Reason Rejected |
| --- | --- |
| `import-x/extensions` workarounds (`"": "never"`, `pathGroupOverrides`, resolver changes) | Relies on undocumented behavior, embeds tool-specific names, or disables checks |
| Switch to `js: "always"` | Directory import autofix bug ([import-x#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413)) |
| `n/file-extension-in-import` | Cannot autofix `.js` + `.d.ts` pairs; excluded from recommended ([n#39](https://github.com/eslint-community/eslint-plugin-n/issues/39)) |
| Forbid `.js` via `no-restricted-syntax` | Custom selector maintenance outweighs benefit |

### Import Extension Caveats

Stray `.js` extensions or `.ts` extensions outside Vite configs in presets with `allowImportingTsExtensions: true` (`base`, etc.) are not auto-detected; catch them in review.

### When to Revisit Import Extensions

Revisit once [import-x#497](https://github.com/un-ts/eslint-plugin-import-x/issues/497) and [#413](https://github.com/un-ts/eslint-plugin-import-x/issues/413) are fixed.

## Omit Leading Asterisks in JSDoc

Leading `*` prefixes are omitted for easier prose editing and copy-paste. This matches `eslint-config-xo`.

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

### Rejected JSDoc Alternatives

Disabling `unicorn/no-asterisk-prefix-in-documentation-comments` to keep leading `*` fits editor `/**` autocomplete, but prose editing and copy-paste ergonomics were prioritized.

### JSDoc Caveats

- Use `-` instead of `*` for lists because TypeScript strips leading `* ` as decorative syntax.
- VS Code hover collapses leading indentation, so `@example` snippets render flush left.
- Avoid leading `**bold**`; use lists or clear phrasing instead.

### When to Revisit JSDoc

Revisit if editor autocomplete or VS Code hover friction becomes significant.
