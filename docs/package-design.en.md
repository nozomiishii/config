---
title: "Package Design"
description: "Why all eight tool configs ship in a single npm package, how optional peerDependenciesMeta works, and how src/ separates from dist/."
tags:
  - architecture
  - package
---

Shared configs for eight tools ship in a single npm package, `@nozomiishii/config`.

```text
Repository root
├─ src/                          ← source config files
│   ├─ commitlint/  ─┐
│   ├─ eslint/       │
│   ├─ oxfmt/        │ tsdown (entry) → compiled to JS and .d.ts
│   ├─ remark/       │
│   ├─ storybook/    │
│   ├─ vitest/      ─┘
│   ├─ lefthook/    ─┐ tsdown (copy)  → copied as-is (YAML / JSON)
│   └─ tsconfig/    ─┘
├─ dist/                         ← published to npm
├─ skills/                       ← published to npm (AI setup skill)
├─ docs/                         ← documentation source (excluded from npm)
├─ apps/docs/                    ← docs site (Fumadocs + TanStack Start, excluded from npm)
├─ .github/workflows/            ← CI & reusable workflows (excluded from npm)
└─ root config files             ← repo dev only (excluded from npm)
```

## How `peerDependenciesMeta` Works

```text
Consumer (e.g. TSConfig only)
├── typescript          ← installed     → peer version checked
└── eslint / storybook  ← not installed → optional: true, no warnings
```

## Key Design Decisions

- Single package keeps CI, releases, and Renovate PRs in one place.
- No bundled CLI binaries (`bin`); consumers install only what they use (`@commitlint/cli`, `eslint`, `msw`, `oxfmt`, `remark-cli`, `storybook`, `typescript`, `vitest`, `@vitest/browser-playwright`, `playwright` in `devDependencies`; `lefthook` in `mise.toml` `[tools]` or `devDependencies`).
- `"files": ["dist", "skills"]` publishes only built configs and the [setup skill](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md) (no custom scaffolding CLI).

## Rejected Alternatives

| Alternative | Reason Rejected |
| --- | --- |
| Separate npm packages per tool | Multiplies workflows, releases, and Renovate PRs by 8x |
| Bundle CLIs with wrapper `bin` | Hides CLI versions and complicates shared CI |
| Require all CLIs without `peerDependenciesMeta` | Triggers unwanted warnings or installs for partial users |

## Caveats

- ESLint plugins and Storybook addons (including `react` / `react-dom` via `@storybook/addon-docs`) live in `dependencies`, so even TSConfig- or oxfmt-only repos download them (pnpm's shared store keeps disk overhead small).
- Storybook / Vitest consumers must set `publicHoistPattern: ["*storybook*"]` in `pnpm-workspace.yaml`.
- Moving files under `dist/lefthook/` is a breaking change because consumers reference explicit paths.

## When to Revisit

Re-evaluate splitting if Oxlint replaces ESLint plugins or if non-JS/TS repos need a minimal preset.
