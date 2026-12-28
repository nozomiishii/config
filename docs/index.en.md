---
title: "Overview"
description: "Shared configurations for commitlint, ESLint, lefthook, oxfmt, remark, Storybook, TypeScript, and Vitest in a single package."
tags:
  - index
---

Shared configurations for eight tools bundled into a single npm package, `@nozomiishii/config`.

## Quick Setup with AI

Paste this prompt into your AI coding app to install only the tools and config files that fit your repository.

```text
Set up @nozomiishii/config in this repository.
Follow https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md to select the tools and config files matching this repository, install dependencies, add config files and package.json scripts, and verify everything passes.
```

If you reuse this across multiple repositories, install the skill globally so you can invoke it as `/nozomiishii-config-setup`.

```bash
npx skills add nozomiishii/config --skill nozomiishii-config-setup -g
```

For manual setup and the peer dependency table, see [Getting Started](/en/docs/getting-started).

## Included Configs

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

## Design and Operations

- [Setup Skill](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): `nozomiishii-config-setup` Agent Skill instructions for AI setup (ja)
- [Storybook Reusable Workflows](/en/docs/storybook): GitHub Actions for VRT, preview, and production deploys
- [Package Design](/en/docs/package-design): Single-package design, `peerDependenciesMeta`, and `src/` vs `dist/`
- [Release Operations](/en/docs/release-operations): Release Please settings rationale and npm OIDC publishing
