---
title: "Storybook & Vitest"
description: "Subpath exports, VRT workflow, design rationale, and bundled reusable workflows for Storybook, Vitest browser VRT, automated accessibility checks, and MSW."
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
└── pnpm-workspace.yaml  ← publicHoistPattern: ["*storybook*", "msw"]
```

## Basic Setup

### `.storybook/main.ts`

Exports four bundled addons, `disableTelemetry`, `disableWhatsNewNotifications`, default `stories` globs, and a `viteFinal` hook with `msw/vite` (`mode: "worker-only"`).

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

Spreads four shared addons (`addon-a11y`, `addon-docs`, `msw-storybook-addon`, `storybook-addon-pseudo-states`), fixed `MockDate` (`2000-01-01T00:00:00.000Z`), `a11y.test: "error"`, and `controls` / `docs` / `layout` defaults.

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

Hoists bundled addons and `msw` so bare specifiers resolve in consumer workspaces.

```yaml
publicHoistPattern:
  - "*storybook*"
  - "msw"
```

## VRT Flow

On every PR push, [storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) runs every story with `--update`. Only when visual changes exceed `threshold: 0.2` or new stories are added does it auto-commit and push updated PNG baselines to the PR branch.

```text
PR open / push
└── storybook-test.yaml: run every story with Vitest (--update)
    ├── render error / play failure / a11y violation
    │   └── vitest.setup skips screenshot and exits 1 (never saves broken baselines)
    └── all stories pass
        ├── no git diff on -screenshots/*.png (within threshold)
        │   └── completes with no extra commit (Renovate automerge proceeds)
        └── git diff exists (visual change / new story)
            └── nozomiishii-ci[bot] auto-commits & pushes updated PNGs
                └── follow-up CI passes with 0 diffs (Renovate automerge pauses)
                    └── review Before / After in GitHub Files changed and merge
```

| Case | CI Result | Notification | Renovate PR Behavior | Human Action |
| --- | --- | --- | --- | --- |
| No visual change | Pass | None | `automerge` proceeds | None |
| Visual change / new story | Pass after auto-commit | None | Bot commit pauses `automerge` | Inspect images in GitHub `Files changed` and merge if expected |
| Render error / `play` failure / a11y violation | Fail (`exit 1`) | Failure alert | Blocked from merge | Check Actions log and fix code |

## Day-to-Day Usage

Let CI update baseline screenshots; locally, focus on reviewing `Files changed` and running targeted checks when needed.

### When UI Changes or New Stories Are Added

- Push your branch as usual.
  - `storybook-test.yaml` commits and pushes only the changed or new baselines (`src/**/-screenshots/**/*.png`) to the PR branch.
- Compare Before / After images alongside the code diff in GitHub's `Files changed` tab (Web or mobile app).
  - Merge if expected; otherwise fix the code and push again (the next CI run overwrites the images).
- Run `git pull --rebase` before pushing follow-up commits locally.
  - Whenever screenshots changed, CI adds a commit on the remote branch.

### Running Locally

```bash
# Start Storybook
pnpm storybook:dev

# Verify all stories and compare against existing baselines
pnpm test --project storybook

# Update baseline screenshots locally
pnpm test --project storybook --update
```

- Font rendering, scrollbar width, and anti-aliasing can differ slightly between macOS and Linux CI runners. Prefer pushing and letting CI update baselines rather than running `--update` locally.

### Deleting or Renaming Stories

Unused baseline PNGs under `-screenshots/` are not deleted automatically. Remove the corresponding PNG files when deleting or renaming stories.

## Key Design Decisions

### Addons and Dependencies

- Bundle shared addons in `@nozomiishii/config`'s `dependencies`
  - `@storybook/addon-a11y`, `@storybook/addon-docs`, `@storybook/addon-vitest`, `storybook-addon-pseudo-states`, `msw-storybook-addon` (+ `msw`)
  - Core features (Controls, Actions, Viewport, Backgrounds, Test) are not added separately.
  - `baseMain.viteFinal` wires `msw({ mode: "worker-only" })` so consumers do not need `msw init` or manual `mockServiceWorker.js` files.
  - Addons requiring per-repo credentials, such as `@storybook/addon-designs` (Figma), remain consumer-installed.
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

- Call `baseMain.viteFinal(config)` when customizing `viteFinal`
  - Overwriting `viteFinal` directly removes `msw({ mode: "worker-only" })`, causing `mockServiceWorker.js` to 404.
- Avoid `mergeConfig` when replacing arrays
  - `mergeConfig` concatenates arrays; replace `test.browser.instances` with object spread.
- Include `Renderer & { csf4: true }` in `basePreview`'s `satisfies`
  - Without `TRenderer["csf4"] extends true` in Storybook 11, `layout`, `a11y.test`, `docs.toc`, and `docs.canvas.sourceState` widen to `string` / `boolean` and fail type checks.

### A11y, VRT Defaults, and Operations

- Default `a11y.test` to `"error"` (catches `axe-core` violations across every story)

```tsx
// Override only individual stories that need exceptions
export const Legacy = meta.story({
  parameters: { a11y: { test: "todo" } },
});
```

- Set `test.api.allowWrite: true` explicitly
  - `@storybook/addon-vitest` 11.1+ overrides it to `false` by default, blocking Vitest 5 baseline writes.
- `toMatchScreenshot --update` compares with `threshold: 0.2` first and skips rewriting unchanged PNGs
  - Prevents noisy diffs on stories whose appearance did not change.
- `@nozomiishii/config/storybook/vitest.setup` skips screenshot capture when `context.task.result?.state === "fail"`
  - Prevents broken DOM from render crashes, `play` failures, or a11y violations from being saved as baselines.
- Store baselines in `-screenshots/` (leading `-` excludes them from TanStack Router discovery)

```text
src/routes/
├── button.stories.tsx
└── -screenshots/
    └── button.Primary.png
```

- Push screenshot commits using the GitHub App (`nozomiishii-ci`) token loaded from 1Password instead of `GITHUB_TOKEN`
  - Pushing with `GITHUB_TOKEN` does not trigger follow-up `pull_request` workflows, leaving required checks stuck. The follow-up CI run executes once and stops cleanly with zero diffs.
  - On Renovate PRs, unchanged UIs automerge without extra commits, while visual diffs add a `nozomiishii-ci[bot]` commit that automatically pauses Renovate `automerge` for human review.
- Separate job-level `concurrency` groups when deploying both production app and Storybook from the same CD workflow
  - Ensures production deploys never wait on a prior Storybook build (`cancel-in-progress: true` on Storybook replaces older builds).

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
