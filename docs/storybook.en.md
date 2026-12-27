---
title: "Storybook & Vitest"
description: "Subpath exports, design rationale, and bundled reusable workflows for Storybook, Vitest browser VRT, and automated accessibility checks."
tags:
  - storybook
  - vitest
  - vrt
  - a11y
  - github-actions
---

Shared base configs for Storybook, Vitest browser VRT, and a11y checks exposed as subpaths. Extend them directly with official APIs (`defineMain`, `definePreview`, `mergeConfig`).

```text
Consumer repository
├── .storybook/
│   ├── main.ts          ← @nozomiishii/config/storybook/main
│   ├── preview.tsx      ← @nozomiishii/config/storybook/preview
│   ├── manager.ts       ← @nozomiishii/config/storybook/manager
│   └── vitest.setup.ts  ← @nozomiishii/config/storybook/vitest.setup
├── vitest.config.ts     ← @nozomiishii/config/vitest
└── pnpm-workspace.yaml  ← publicHoistPattern: ["*storybook*"]
```

## Basic Setup

### `.storybook/main.ts`

Exports four bundled addons, `disableTelemetry`, `disableWhatsNewNotifications`, and default `stories` globs.

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

Spreads three shared addons, fixed `MockDate` (`2000-01-01T00:00:00.000Z`), `a11y.test: "error"`, and `controls` / `docs` / `layout` defaults.

```tsx
import { basePreview } from "@nozomiishii/config/storybook/preview";
import { definePreview } from "@storybook/tanstack-react";
// Optional: adjust to match your app's CSS entry
import "../src/styles/app.css";

export default definePreview({
  ...basePreview,
});
```

### `.storybook/manager.ts`

Provides `sidebar.showRoots: true` and a light base theme; override `brandTitle` and `brandImage` per app.

```ts
import { baseManagerConfig, baseManagerTheme } from "@nozomiishii/config/storybook/manager";
import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  ...baseManagerConfig,
  theme: create({
    ...baseManagerTheme,
    brandTitle: "My App",
  }),
});
```

### `.storybook/vitest.setup.ts`

Skips screenshots on failure, calls `blur()` before capture, and runs `toMatchScreenshot`.

```ts
import "@nozomiishii/config/storybook/vitest.setup";
```

### `vitest.config.ts`

Composes `storybookTest`, `allowWrite: true`, viewport `1920x1200`, `threshold: 0.2`, and `-screenshots/` path resolution.

```ts
import { storybookProject } from "@nozomiishii/config/vitest";
// Optional: when using Tailwind CSS (requires @tailwindcss/vite)
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      mergeConfig(storybookProject({ provider: playwright }), {
        // Optional: when using Tailwind CSS (requires @tailwindcss/vite)
        plugins: [tailwindcss()],
        // Optional: when using tsconfig paths
        resolve: {
          tsconfigPaths: true,
        },
      }),
    ],
  },
});
```

### `pnpm-workspace.yaml`

Hoists bundled addons so bare specifiers resolve in consumer workspaces.

```yaml
publicHoistPattern:
  - "*storybook*"
```

## Key Design Decisions

### Addons and Dependencies

- Bundle only four side-effect-free addons (`dependencies`)
  - `@storybook/addon-a11y`, `@storybook/addon-docs`, `@storybook/addon-vitest`, `storybook-addon-pseudo-states`
  - Core features (Controls, Actions, Viewport, Backgrounds, Test) are not added separately.
  - Addons needing per-repo setup, such as `msw-storybook-addon` (requires `mockServiceWorker.js`) or `@storybook/addon-designs` (for Figma), are installed by consumers.
- Keep `@vitest/browser-playwright` in consumer `peerDependencies`
  - Exact patch match with `vitest` is required, so consumers pass `provider: playwright`.

### Extension Caveats

- Spread nested `parameters` when overriding `basePreview`

```ts
// NG: shallow spread drops defaults like a11y.test: "error"
definePreview({
  ...basePreview,
  parameters: { layout: "centered" },
});

// OK: spread nested parameters too
definePreview({
  ...basePreview,
  parameters: {
    ...basePreview.parameters,
    layout: "centered",
  },
});
```

- Avoid `mergeConfig` when replacing arrays
  - `mergeConfig` concatenates arrays; replace `test.browser.instances` with object spread.
- Include `Renderer & { csf4: true }` in `basePreview`'s `satisfies`
  - Without `TRenderer["csf4"] extends true` in Storybook 11, `layout`, `a11y.test`, `docs.toc`, and `docs.canvas.sourceState` widen to `string` / `boolean` and fail type checks.

### A11y and VRT Defaults

- Default `a11y.test` to `"error"` (catches `axe-core` violations across every story)

```tsx
// Override only individual stories that need exceptions
export const Legacy = meta.story({
  parameters: { a11y: { test: "todo" } },
});
```

- Set `test.api.allowWrite: true` explicitly
  - `@storybook/addon-vitest` 11.1+ overrides it to `false` by default, blocking Vitest 5 baseline writes.
- Store baselines in `-screenshots/` (leading `-` excludes them from TanStack Router discovery)

```text
src/routes/
├── button.stories.tsx
└── -screenshots/
    └── button.Primary.png
```

## Bundled Reusable Workflows

```text
PR open / update
├── storybook-test.yaml     → VRT & a11y checks (auto-commits updates on same-repo PRs)
└── storybook-preview.yaml  → Workers preview deploy, Access check, URL comment

Merge to main
└── storybook-deploy.yaml   → Workers production deploy, Access check
```

### `storybook-test.yaml`

[storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) runs `--update` on same-repo PRs and auto-commits updated screenshots via GitHub App only when diffs exist; checks diffs only on fork PRs, `push`, or `workflow_dispatch`.

- Prerequisites: `OP_SERVICE_ACCOUNT_TOKEN` (`op://nozomiishii-ci/github/APP_ID`, `APP_PRIVATE_KEY`), `mise.toml` (`node`, `pnpm`, `gh`), `pnpm test --project storybook`

```yaml
storybook-test:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/storybook-test.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `storybook-preview.yaml`

[storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) builds Storybook on same-repo PRs, deploys a Workers preview, verifies Access, and comments the URL.

- Prerequisites: `OP_SERVICE_ACCOUNT_TOKEN`, `mise.toml` (`node`, `pnpm`, `op`, `jq`, `gh`), `pnpm storybook:build`, `cf`, `.env.deploy`, `.storybook/cloudflare.config.ts`

```yaml
storybook-preview:
  permissions:
    contents: read
    pull-requests: write
  uses: nozomiishii/config/.github/workflows/storybook-preview.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `storybook-deploy.yaml`

[storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) builds Storybook on `main` merges, deploys to Workers production, and verifies Access.

- Prerequisites: `OP_SERVICE_ACCOUNT_TOKEN`, `mise.toml` (`node`, `pnpm`, `op`), `pnpm storybook:build`, `cf`, `.env.deploy`, `.storybook/cloudflare.config.ts`, `verify-url`

```yaml
storybook-deploy:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/storybook-deploy.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    verify-url: https://web-storybook.example.workers.dev/
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### Shared Mechanics

- VRT steps and shared Access verification (`cloudflare-access-verify`) live in Composite Actions under `.github/actions/` (`uses: $/.github/actions/...`).
- Deployment steps for preview and deploy are written inline in each workflow.
- `runs-on` defaults to `ubuntu-latest`; private repos pass `self-hosted`.

## When to Revisit

- Move `storybook-{test,preview,deploy}.yaml` and matching `.github/actions/` to [nozomiishii/workflows](https://github.com/nozomiishii/workflows) once stabilized.
- Split into a separate package if dependency weight becomes an issue for non-web repos ([Package Design](/en/docs/package-design)).
