---
title: "Overview"
description: "Shared configurations for commitlint, ESLint, lefthook, oxfmt, remark, Storybook, TypeScript, and Vitest in a single package."
tags:
  - index
---

Shared configurations for eight tools bundled into a single npm package (`@nozomiishii/config`).

```text
@nozomiishii/config (npm)
├── dist/            Shared config entries (imported via subpaths)
└── skills/          AI setup skill

Consumer repository
├── Install only needed CLIs (lefthook in mise.toml, others in devDependencies)
└── Spread or extend @nozomiishii/config/* in local config files
```

## Included Configs

| Tool | Entry / Path | Required Peer Dependency | Docs |
| --- | --- | --- | --- |
| [commitlint](https://commitlint.js.org) | `@nozomiishii/config/commitlint` | `@commitlint/cli` | [commitlint](/en/docs/commitlint) |
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | `eslint`, `typescript` | [ESLint](/en/docs/eslint) / [Troubleshooting](/en/docs/eslint/troubleshooting) |
| [lefthook](https://github.com/evilmartians/lefthook) | `node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml` | None (`mise`, etc.) | [lefthook](/en/docs/lefthook) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | `@nozomiishii/config/oxfmt` | `oxfmt` | [oxfmt](/en/docs/oxfmt) |
| [remark](https://remark.js.org) | `@nozomiishii/config/remark` | `remark-cli` | [remark](/en/docs/remark) |
| [Storybook](https://storybook.js.org) | `@nozomiishii/config/storybook/{main,preview,manager,vitest.setup}` | `storybook`, `msw` | [Storybook & Vitest](/en/docs/storybook) |
| [TSConfig](https://www.typescriptlang.org/tsconfig) | `@nozomiishii/config/tsconfig` | `typescript` | [TSConfig](/en/docs/tsconfig) |
| [Vitest](https://vitest.dev) | `@nozomiishii/config/vitest` | `vitest`, `@vitest/browser-playwright`, `playwright` | [Storybook & Vitest](/en/docs/storybook) |

## Reusable Workflows

GitHub Actions reusable workflows for Storybook VRT and Cloudflare Workers deployment (planned to move to [nozomiishii/workflows](https://github.com/nozomiishii/workflows) once stabilized).

| Workflow | Purpose |
| --- | --- |
| [storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) | Run Storybook VRT & a11y checks via Vitest and auto-commit updated screenshots |
| [storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) | Deploy per-PR Storybook preview, verify Access, and comment URL |
| [storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) | Deploy production Storybook on `main` and verify Access |

## Overview and Operations

- [Getting Started](/en/docs/getting-started): Setup steps, peer dependencies, and AI setup skill
- [Setup Skill (nozomiishii-config-setup)](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): Agent Skill instructions for AI setup
- [Package Design](/en/docs/package-design): Single-package design, `peerDependenciesMeta`, and `src/` vs `dist/`
- [Release Operations](/en/docs/release-operations): Release Please settings rationale and npm OIDC publishing
