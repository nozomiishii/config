---
title: "oxfmt"
description: "How to use @nozomiishii/config/oxfmt, its ignore patterns, and package.json sorting defaults."
tags:
  - oxfmt
  - formatter
---

Shared formatter configuration for [Oxfmt](https://oxc.rs/docs/guide/usage/formatter/config-file-reference).

## Config File

```ts
// oxfmt.config.ts
export { default } from "@nozomiishii/config/oxfmt";
```

```ts
// Extending or overriding options
import config from "@nozomiishii/config/oxfmt";
import { defineConfig } from "oxfmt";

export default defineConfig({
  ...config,
});
```

## Included Options

```ts
import type { OxfmtConfig } from "oxfmt";

export default {
  ignorePatterns: [
    // Auto-generated and overwritten by TanStack Router
    "**/routeTree.gen.ts",
    // Markdown checks are handled by remark
    "*.md",
    "*.mdx",
    // Overwritten automatically by Claude Code
    "**/.claude/settings.json",
  ],
  sortPackageJson: {
    // Sort package.json keys and scripts alphabetically
    sortScripts: true,
  },
} satisfies OxfmtConfig;
```

See [remark](/en/docs/remark) for Markdown linting details.
