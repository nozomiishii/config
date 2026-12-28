---
title: "Troubleshooting"
description: "How to resolve lint errors from @nozomiishii/config/eslint and pre-approved fixes for common rules."
tags:
  - eslint
  - troubleshooting
---

Fix order for lint errors under `@nozomiishii/config/eslint` and pre-approved rule patterns.

## Fix Order

```text
pnpm lint:fix → Official rule docs example → Common patterns → Discuss with URL & proposal
```

See [Common Rule Fixes](#common-rule-fixes) for the pre-approved patterns.

## Changing Rules (Priority Order)

Outside the pre-approved patterns below, agree before editing and prefer options from top to bottom.

```text
Fix @nozomiishii/config itself (open an issue)
  ↓
Adjust in consumer eslint.config.ts (project/overrides)
  ↓
Scope relaxation or "off" to narrow files (last resort)
```

For fixes to `@nozomiishii/config` itself, open an [issue](https://github.com/nozomiishii/config/issues/new).

## Common Rule Fixes

The patterns below are pre-approved and safe to apply without extra sign-off.

### `n/no-process-env`

Centralize env reads in excluded `**/env.ts` or `**/env.*.ts` files ([docs](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-env.md)). To allow specific variables, use `allowedVariables` instead of `"off"`, keep `ignores`, and import `GLOB_SRC` from `@nozomiishii/config/eslint`.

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

### Disallowing `process.exit()`

Assign `process.exitCode` so pending logs and I/O flush properly ([n/no-process-exit](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-process-exit.md), [unicorn/no-process-exit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-process-exit.md)).

```ts
// NG
process.exit(1);

// OK
process.exitCode = 1;
```

### `n/no-unsupported-features/node-builtins`

Without a Node.js version, it assumes `>=16.0.0` ([docs](https://github.com/eslint-community/eslint-plugin-n/blob/master/docs/rules/no-unsupported-features/node-builtins.md)). Declare it in `devEngines.runtime`, not `engines`.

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

### `no-console`

`console.warn` and `console.error` are allowed ([docs](https://eslint.org/docs/latest/rules/no-console)).

```ts
// NG
console.log("started");

// OK
process.stdout.write("started\n");
```
