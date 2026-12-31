---
title: "Package Design"
description: "Why shared tool configs ship in a single npm package, how optional peerDependenciesMeta works, and how src/ separates from dist/."
tags:
  - architecture
  - package
---

Shared development tool configs ship in a single npm package, `@nozomiishii/config`.

```text
Repository root
├─ src/                          ← source config files
│   ├─ <JS/TS build entries>/    ← tsdown (entry) → compiled to JS and .d.ts (ESLint, Storybook, etc.)
│   └─ <static configs>/         ← tsdown (copy)  → copied as-is as YAML / JSON (lefthook, TSConfig, zizmor, etc.)
├─ dist/                         ← published to npm
├─ skills/                       ← published to npm (AI setup skill)
├─ docs/                         ← documentation source (excluded from npm)
├─ apps/docs/                    ← docs site (Fumadocs + TanStack Start, excluded from npm)
├─ .github/                      ← reusable workflows and Composite Actions (excluded from npm)
└─ root config files             ← repo dev only (excluded from npm)
```

## How `peerDependenciesMeta` Works

```text
Consumer (e.g. TSConfig only)
├── typescript          ← installed     → peer version checked
└── eslint / storybook  ← not installed → optional: true, no warnings
```

## Key Design Decisions

- Keeping shared configs and [reusable workflows](/en/docs/maintenance/workflow-design) in a single repository keeps CI, releases, and Renovate PRs in one place.
- No bundled CLI binaries (`bin`); consumers install only the CLIs they use. See [Getting Started](/en/docs/getting-started) for per-tool peer dependencies.
- `"files": ["dist", "skills"]` publishes only built configs and the [setup skill (ja)](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md) (no custom scaffolding CLI).

## Rejected Alternatives

| Alternative | Reason Rejected |
| --- | --- |
| Separate npm packages per tool | Workflows, releases, and Renovate PRs multiply with every tool |
| Bundle CLIs with wrapper `bin` | Hides CLI versions and complicates shared CI |
| Require all CLIs without `peerDependenciesMeta` | Triggers unwanted warnings or installs for partial users |

## Caveats

- ESLint plugins and Storybook addons live in `dependencies`, so repos using only a subset of tools still download them (pnpm's shared store keeps disk overhead small).
- See [Storybook & Vitest](/en/docs/tools/storybook) for Storybook / Vitest dependency resolution and setup notes.
- Moving files under `dist/lefthook/` or `dist/zizmor/` is a breaking change because consumers reference explicit paths.

## When to Revisit

Re-evaluate splitting if Oxlint replaces ESLint plugins or if non-JS/TS repos need a minimal preset.
