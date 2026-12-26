---
title: "Overview"
description: "Shared configurations for commitlint, ESLint, lefthook, oxfmt, remark, Storybook, TypeScript, and Vitest in a single package."
tags:
  - index
---

Architecture, setup instructions, and per-tool configuration rationale for `@nozomiishii/config`.

## Overview and Operations

- [Getting Started](/en/docs/getting-started): Install only the peer dependencies you need and run the AI setup skill
- [Setup Skill (nozomiishii-config-setup)](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): Agent Skill for installing `@nozomiishii/config` into consumer repositories
- [Package Design](/en/docs/package-design): Why all eight tools share one package, `peerDependenciesMeta`, and `src/` vs `dist/` separation
- [Release Operations](/en/docs/release-operations): Release Please configuration rationale and npm Trusted Publishers (OIDC) publishing flow

## Per-Tool Configs

- [commitlint](/en/docs/commitlint) (`@nozomiishii/config/commitlint`)
  - Default commit message rules and override examples
  - Required peer dependency: `@commitlint/cli`
  - Official docs: [commitlint](https://commitlint.js.org)
- [ESLint](/en/docs/eslint) (`@nozomiishii/config/eslint`)
  - Presets, severity policy, import extensions, and JSDoc formatting decisions
  - Fix order and pre-approved fixes for common lint errors: [Troubleshooting](/en/docs/eslint/troubleshooting)
  - Required peer dependencies: `eslint`, `typescript`
  - Official docs: [ESLint](https://eslint.org/)
- [lefthook](/en/docs/lefthook) (`node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml`)
  - Hook fragments, `extends` pitfalls, and sharing approach rationale
  - Required peer dependency: None (install via `mise`, etc.)
  - Official docs: [lefthook](https://github.com/evilmartians/lefthook)
- [oxfmt](/en/docs/oxfmt) (`@nozomiishii/config/oxfmt`)
  - Usage, ignore patterns, and `package.json` sorting defaults
  - Required peer dependency: `oxfmt`
  - Official docs: [oxfmt](https://oxc.rs/docs/guide/usage/formatter)
- [remark](/en/docs/remark) (`@nozomiishii/config/remark`)
  - Why `remark` is used, details of all seven rules, and local overrides
  - Required peer dependency: `remark-cli`
  - Official docs: [remark](https://remark.js.org)
- [Storybook & Vitest](/en/docs/storybook) (`@nozomiishii/config/storybook/{main,preview,manager,vitest.setup}`, `@nozomiishii/config/vitest`)
  - Basic setup, design decisions, and bundled reusable workflows
  - Required peer dependencies: `storybook` for Storybook; `vitest`, `@vitest/browser-playwright`, and `playwright` for Vitest
  - Official docs: [Storybook](https://storybook.js.org) / [Vitest](https://vitest.dev)
- [TSConfig](/en/docs/tsconfig) (`@nozomiishii/config/tsconfig`)
  - How to pick among the five presets and rationale for each option
  - Required peer dependency: `typescript`
  - Official docs: [TSConfig](https://www.typescriptlang.org/tsconfig)

## Reusable Workflows

GitHub Actions reusable workflows for Storybook VRT and Cloudflare Workers deployment are also included (planned to move to [nozomiishii/workflows](https://github.com/nozomiishii/workflows) once stabilized).

- [storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml): Run Storybook VRT & a11y checks via Vitest and auto-commit updated screenshots
- [storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml): Deploy per-PR Storybook preview to Cloudflare Workers, verify Access, and comment URL
- [storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml): Deploy production Storybook to Cloudflare Workers on `main` and verify Access
