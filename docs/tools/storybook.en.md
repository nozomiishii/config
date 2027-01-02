---
title: "Storybook & Vitest"
description: "Subpath exports, VRT workflow, design rationale, and bundled reusable workflows for Storybook, Vitest browser VRT, a11y checks, and MSW."
tags:
  - storybook
  - vitest
  - vrt
  - a11y
  - msw
  - github-actions
---

Shared base configs for Storybook, Vitest browser VRT, a11y checks, and MSW mocking exposed as subpaths. Extend them directly with official APIs (`defineMain`, `definePreview`, `mergeConfig`).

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

Exports bundled addons, telemetry opt-out, default `stories` globs, and a `viteFinal` hook with `msw/vite` (`mode: "worker-only"`).

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

Spreads shared addons, fixed `MockDate`, automated a11y checks, and `controls` / `docs` / `layout` defaults (see [Key Design Decisions](#key-design-decisions) for the addon list and a11y policy, and [`src/storybook/preview.ts`](https://github.com/nozomiishii/config/blob/main/src/storybook/preview.ts) for all defaults).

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

Composes `storybookTest` with browser and screenshot VRT defaults (viewport, threshold, and `-screenshots/` path resolution; see [`src/vitest/index.ts`](https://github.com/nozomiishii/config/blob/main/src/vitest/index.ts) for all defaults).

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

## VRT Workflow

Let CI ([_storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-test.yaml)) update baseline screenshots, and review Before / After diffs in GitHub `Files changed`.

```mermaid
flowchart TD
  push["PR push"] --> run["Vitest (--update) verifies all stories"]
  run --> err{"Error / play failure / a11y violation?"}
  err -- "Yes" --> fail["Skip capture and fail CI"]
  err -- "No" --> diff{"Diff on -screenshots/*.png?"}
  diff -- "No" --> pass["Done with no extra commit (Renovate automerges)"]
  diff -- "Yes" --> bot["Bot auto-commits & pushes PNGs (Renovate pauses)"]
  bot --> rerun["Follow-up CI passes with 0 diffs"]
  rerun --> merge["Review Files changed and merge"]
```

### Day-to-Day Steps

- Push UI changes or new stories as usual and let CI update the baselines.
  - Merge if expected; fix the code and push again if broken.
  - Run `git pull --rebase` before pushing follow-up commits after a bot screenshot commit.
- Delete the corresponding PNGs under `-screenshots/` when removing or renaming stories.

### Running Locally

```bash
# Start Storybook
pnpm storybook:dev

# Run a11y checks and compare against existing baselines
pnpm test --project storybook

# Update baselines locally (prefer letting CI update them)
pnpm test --project storybook --update
```

- OS differences (fonts, scrollbar width) can cause minor pixel diffs, so prefer letting CI update baselines.

## Key Design Decisions

### Dependency Placement

- Bundle shared addons in `@nozomiishii/config`'s `dependencies`.
  - `@storybook/addon-a11y`, `@storybook/addon-docs`, `@storybook/addon-vitest`, `storybook-addon-pseudo-states`, `msw-storybook-addon` (+ `msw`)
  - Core features (Controls, Actions, Viewport, Backgrounds, Test) are not added separately.
  - `baseMain.viteFinal` wires `msw({ mode: "worker-only" })` so consumers do not need `msw init`.
  - `msw` stays in `dependencies` rather than `peerDependencies` to prevent `msw-storybook-addon`'s required `msw: ^2.0.0` peer from auto-installing `msw@2` in packages that do not install `msw`.
  - When stories import directly from `"msw"` (e.g., `import { http, HttpResponse } from "msw"`), also declare `msw` in consumer `devDependencies` so direct dependencies are explicit instead of relying on transitive resolution.
  - Addons requiring per-repo credentials (such as `@storybook/addon-designs`) remain consumer-installed.
- Keep `@vitest/browser-playwright` as an optional `peerDependency`.
  - `@vitest/browser-playwright` requires an exact patch match with `vitest`, so consumers pass `provider: playwright`.

### Extension Caveats

- Spread nested `parameters` when overriding `basePreview`.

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

- Call `baseMain.viteFinal(config)` when customizing `viteFinal`.
  - Overwriting it directly drops `msw/vite` and causes `mockServiceWorker.js` to 404.
- Avoid `mergeConfig` when replacing arrays.
  - `mergeConfig` concatenates arrays; replace `test.browser.instances` with object spread.
- Include `Renderer & { csf4: true }` in `basePreview`'s `satisfies`.
  - Without `TRenderer["csf4"] extends true` in Storybook 11, `layout` and `a11y.test` widen and fail type checks.

### A11y Defaults

- Default `a11y.test` to `"error"` to fail on `axe-core` violations across every story.

```tsx
// Override only individual stories that need exceptions
export const Legacy = meta.story({
  parameters: { a11y: { test: "todo" } },
});
```

### VRT Defaults

- Set `test.api.allowWrite: true` explicitly.
  - `@storybook/addon-vitest` 11.1+ defaults to `false`, which blocks baseline writes.
- Skip rewriting PNGs within `threshold: 0.2` and skip capture on failures (`state === "fail"`).
  - Prevents noisy diffs and never saves broken DOM screenshots.
- Store baselines in `-screenshots/`.
  - The leading `-` excludes them from TanStack Router discovery.

```text
src/routes/
├── button.stories.tsx
└── -screenshots/
    └── button.Primary.png
```

## Bundled Reusable Workflows

```text
PR open / update
├── _storybook-test.yaml     → VRT & a11y checks (auto-commits updates on same-repo PRs)
└── _storybook-preview.yaml  → Workers preview deploy, Access check, URL comment

Merge to main
└── _storybook-deploy.yaml   → Workers production deploy, Access check
```

### `_storybook-test.yaml`

[_storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-test.yaml) runs `--update` on same-repo PRs and auto-commits updated screenshots via GitHub App only when diffs exist; checks diffs only on fork PRs, `push`, or `workflow_dispatch`.

- Prerequisites: `OP_SERVICE_ACCOUNT_TOKEN` (`op://nozomiishii-ci/github/APP_ID`, `APP_PRIVATE_KEY`), `mise.toml` (`node`, `pnpm`, `gh`), `pnpm test --project storybook`
- Screenshot commits are pushed with the GitHub App (`nozomiishii-ci`) token instead of `GITHUB_TOKEN`.
  - `GITHUB_TOKEN` pushes do not trigger follow-up CI, leaving required checks stuck.
  - On Renovate PRs, bot commits are added only when visuals change, automatically pausing `automerge`.

```yaml
storybook-test:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_storybook-test.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `_storybook-preview.yaml`

[_storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-preview.yaml) builds Storybook on same-repo PRs, deploys a Workers preview, verifies Access, and posts the preview URL comment once per PR. On fork PRs or non-`pull_request` events, the job is skipped.

- Prerequisites: `OP_SERVICE_ACCOUNT_TOKEN`, `mise.toml` (`node`, `pnpm`, `op`, `jq`, `gh`), `pnpm storybook:build`, `cf`, `.env.deploy`, `.storybook/cloudflare.config.ts`

```yaml
storybook-preview:
  permissions:
    contents: read
    pull-requests: write
  uses: nozomiishii/config/.github/workflows/_storybook-preview.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `_storybook-deploy.yaml`

[_storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-deploy.yaml) builds Storybook on `main` merges, deploys to Workers production, and verifies Access.

- Prerequisites: `OP_SERVICE_ACCOUNT_TOKEN`, `mise.toml` (`node`, `pnpm`, `op`), `pnpm storybook:build`, `cf`, `.env.deploy`, `.storybook/cloudflare.config.ts`, `verify-url`
- Separate job-level `concurrency` groups when deploying both production app and Storybook from the same CD workflow.
  - Prevents production deploys from waiting on Storybook builds. Set `cancel-in-progress: true` on the Storybook job.

```yaml
storybook-deploy:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_storybook-deploy.yaml@<sha> # vX.Y.Z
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
- See [Overview](/en/docs) for other reusable workflows.

## When to Revisit

- Split into a separate package if dependency weight becomes an issue for non-web repos ([Package Design](/en/docs/maintenance/package-design)).
