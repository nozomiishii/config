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

Base configurations for Storybook, Vitest browser VRT, and automated accessibility checks are exported as subpaths of `@nozomiishii/config`, alongside bundled GitHub Actions reusable workflows.

Rather than hiding configuration behind custom wrappers, consumers spread and extend these exports with the official APIs (`defineMain`, `definePreview`, `mergeConfig`), matching ESLint and oxfmt.

## Basic Setup

Copy the snippet matching each file into your consumer repository.

### `.storybook/main.ts`

Spreads `baseMain` from `@nozomiishii/config/storybook/main`. Includes the four bundled addons, `disableTelemetry`, `disableWhatsNewNotifications`, and default `stories` globs.

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

Spreads `basePreview` from `@nozomiishii/config/storybook/preview`. Includes three shared addons, a fixed clock via `MockDate` (`2000-01-01T00:00:00.000Z`), `a11y.test: "error"`, and defaults for `controls`, `docs`, and `layout`.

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

Uses `baseManagerConfig` and `baseManagerTheme` from `@nozomiishii/config/storybook/manager`. Provides `sidebar.showRoots: true` and a light base theme; set `brandTitle` and `brandImage` per app.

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

Import `@nozomiishii/config/storybook/vitest.setup` as a single line. Skips screenshots on test failure, calls `blur()` before capture, and runs `toMatchScreenshot`.

```ts
import "@nozomiishii/config/storybook/vitest.setup";
```

### `vitest.config.ts`

Composes `storybookProject` from `@nozomiishii/config/vitest` via `mergeConfig`. Includes `storybookTest`, `test.api.allowWrite: true`, viewport `1920x1200`, `threshold: 0.2`, and `-screenshots/` path resolution.

```ts
import { storybookProject } from "@nozomiishii/config/vitest";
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

In pnpm workspaces, hoist bundled addons so bare specifiers resolve in consumer repositories.

```yaml
publicHoistPattern:
  - "*storybook*"
```

## Key Design Decisions

### Addons and Dependencies

- Bundle only four side-effect-free addons
  - `@storybook/addon-a11y`, `@storybook/addon-docs`, `@storybook/addon-vitest`, and `storybook-addon-pseudo-states` are shipped in `dependencies`.
  - Features built into `storybook` core (Controls, Actions, Viewport, Backgrounds, Test, etc.) are not added separately.
  - Addons needing per-repo setup, such as `msw-storybook-addon` (requires `mockServiceWorker.js`) or `@storybook/addon-designs` (for Figma), are installed by consumers.
- Keep `@vitest/browser-playwright` as a consumer `peerDependency`
  - `@vitest/browser-playwright` requires an exact patch-version match with `vitest`, so consumers pin both together.
  - Passing `storybookProject({ provider: playwright })` from the consumer shares the `1920x1200` viewport config without coupling versions.

### Extension Caveats

- `basePreview` overrides should spread nested `parameters`
  - A shallow spread drops defaults such as `a11y.test: "error"`.

  ```ts
  definePreview({
    ...basePreview,
    parameters: {
      ...basePreview.parameters,
      layout: "centered",
    },
  });
  ```

- Avoid `mergeConfig` when replacing arrays in `storybookProject`
  - `mergeConfig` concatenates arrays, so override `test.browser.instances` with object spread instead.
- Include `Renderer & { csf4: true }` in the `satisfies` clause of `basePreview`
  - In Storybook 11, `ProjectAnnotations` enables `parameters` type checking and literal inference only when `TRenderer["csf4"] extends true`.
  - Using `Renderer` alone widens `layout`, `a11y.test`, `docs.toc`, and `docs.canvas.sourceState` to `string` or `boolean`, causing type errors in consumer `definePreview({ ...basePreview })` calls.

### A11y and VRT Defaults

- Default `a11y.test` to `"error"`
  - Integrating `@storybook/addon-a11y` with `@storybook/addon-vitest` catches `axe-core` violations across every story without writing separate test files.
  - Override individual stories that need exceptions with `parameters: { a11y: { test: "todo" } }`.
- Explicitly set `test.api.allowWrite: true` in `storybookProject`
  - Starting in `@storybook/addon-vitest` 11.1, `allowWrite` is overridden to `false` by default, preventing Vitest 5 `toMatchScreenshot` from saving baseline screenshots unless explicitly enabled.
- Store baseline screenshots in `-screenshots/`
  - The leading `-` keeps stories placed under `src/routes/` excluded from TanStack Router route discovery.

## Bundled Reusable Workflows

Reusable workflows for VRT and Cloudflare Workers Storybook deployment are also included under `.github/workflows/`.

### `storybook-test.yaml`

[storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) runs VRT and a11y checks across all stories with Vitest. On same-repo PRs it runs `--update` and auto-commits updated screenshots via GitHub App; on fork PRs, `push`, or `workflow_dispatch`, it checks diffs only.

- Main prerequisites
  - `OP_SERVICE_ACCOUNT_TOKEN` (`op://nozomiishii-ci/github/APP_ID`, `APP_PRIVATE_KEY`)
  - `mise.toml` with `node`, `pnpm`, and `gh`
  - `pnpm test --project storybook`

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

[storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) builds Storybook per `pull_request`, deploys a Cloudflare Workers preview, verifies Access protection, and comments the URL on the PR.

- Main prerequisites
  - `OP_SERVICE_ACCOUNT_TOKEN`
  - `mise.toml` with `node`, `pnpm`, `op`, `jq`, and `gh`
  - `pnpm storybook:build`, `cf`, `.env.deploy`, `.storybook/cloudflare.config.ts`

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

[storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) builds Storybook on `main` merges, deploys to Cloudflare Workers production, and verifies Access protection.

- Main prerequisites
  - `OP_SERVICE_ACCOUNT_TOKEN`
  - `mise.toml` with `node`, `pnpm`, and `op`
  - `pnpm storybook:build`, `cf`, `.env.deploy`, `.storybook/cloudflare.config.ts`, `verify-url`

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

- VRT steps for `storybook-test.yaml` and the shared Access verification (`cloudflare-access-verify`) are extracted into Composite Actions under `.github/actions/` and referenced with `uses: $/.github/actions/...` (self-repository syntax).
- Deployment steps for `storybook-preview.yaml` and `storybook-deploy.yaml` are written inline in each workflow.
- `runs-on` defaults to `ubuntu-latest`. Private repositories pass `with: { runs-on: self-hosted }`.

## When to Revisit

- Once usage stabilizes across repositories, move `.github/workflows/storybook-{test,preview,deploy}.yaml` and the matching `.github/actions/` to [nozomiishii/workflows](https://github.com/nozomiishii/workflows) to decouple their release cycle from `@nozomiishii/config`.
- If Storybook-related dependency weight becomes an issue for non-web repositories, consider splitting into a separate package ([Package Design](/en/docs/package-design)).
