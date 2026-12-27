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

See [Getting Started](/en/docs/getting-started) for setup steps and required peer dependencies.

| Tool | Entry / Path | Docs |
| --- | --- | --- |
| [commitlint](https://commitlint.js.org) | `@nozomiishii/config/commitlint` | [commitlint](/en/docs/commitlint) |
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | [ESLint](/en/docs/eslint) / [Troubleshooting](/en/docs/eslint/troubleshooting) |
| [lefthook](https://github.com/evilmartians/lefthook) | `node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml` | [lefthook](/en/docs/lefthook) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | `@nozomiishii/config/oxfmt` | [oxfmt](/en/docs/oxfmt) |
| [remark](https://remark.js.org) | `@nozomiishii/config/remark` | [remark](/en/docs/remark) |
| [Storybook](https://storybook.js.org) | `@nozomiishii/config/storybook/{main,preview,manager,vitest.setup}` | [Storybook & Vitest](/en/docs/storybook) |
| [TSConfig](https://www.typescriptlang.org/tsconfig) | `@nozomiishii/config/tsconfig` | [TSConfig](/en/docs/tsconfig) |
| [Vitest](https://vitest.dev) | `@nozomiishii/config/vitest` | [Storybook & Vitest](/en/docs/storybook) |

## Overview and Operations

- [Getting Started](/en/docs/getting-started): Setup steps, peer dependencies, and AI setup skill
- [Setup Skill (nozomiishii-config-setup, ja)](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): Agent Skill instructions for AI setup
- [Storybook Reusable Workflows](/en/docs/storybook): GitHub Actions for VRT, preview, and production deploys
- [Package Design](/en/docs/package-design): Single-package design, `peerDependenciesMeta`, and `src/` vs `dist/`
- [Release Operations](/en/docs/release-operations): Release Please settings rationale and npm OIDC publishing
