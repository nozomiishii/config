---
title: "Overview"
description: "Shared tool configurations and reusable GitHub Actions workflows in a single repository."
tags:
  - index
---

Shared development tool configurations (npm package `@nozomiishii/config`) and reusable GitHub Actions workflows in a single repository.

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
| [commitlint](https://commitlint.js.org) | `@nozomiishii/config/commitlint` | [commitlint](/en/docs/tools/commitlint) |
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | [ESLint](/en/docs/tools/eslint) / [Troubleshooting](/en/docs/tools/eslint/troubleshooting) |
| [lefthook](https://github.com/evilmartians/lefthook) | `node_modules/@nozomiishii/config/dist/lefthook/recommended.yaml` | [lefthook](/en/docs/tools/lefthook) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | `@nozomiishii/config/oxfmt` | [oxfmt](/en/docs/tools/oxfmt) |
| [remark](https://remark.js.org) | `@nozomiishii/config/remark` | [remark](/en/docs/tools/remark) |
| [Storybook](https://storybook.js.org) | `@nozomiishii/config/storybook/*` | [Storybook & Vitest](/en/docs/tools/storybook) |
| [TSConfig](https://www.typescriptlang.org/tsconfig) | `@nozomiishii/config/tsconfig` | [TSConfig](/en/docs/tools/tsconfig) |
| [Vitest](https://vitest.dev) | `@nozomiishii/config/vitest` | [Storybook & Vitest](/en/docs/tools/storybook) |

## Included Workflows

Reusable GitHub Actions workflows are provided from `.github/workflows/`. Pin callers to a full commit SHA with the release tag in a trailing comment (`# vX.Y.Z`) so Renovate opens update PRs automatically.

| Workflow | Purpose | Docs |
| --- | --- | --- |
| [`recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/recommended.yaml) | PR title, secret scan, Markdown, and GitHub Actions checks in one job | [recommended](/en/docs/workflows/recommended) |
| [`release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/release-please.yaml) | Run Release Please and format generated `CHANGELOG.md` | [release-please](/en/docs/workflows/release-please) |
| [`cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview.yaml) | Deploy Cloudflare Workers PR previews, verify Access, and comment URL | [cloudflare-preview](/en/docs/workflows/cloudflare-preview) |
| [`cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview-cleanup.yaml) | Delete Cloudflare previews and ephemeral D1 databases on PR close | [cloudflare-preview](/en/docs/workflows/cloudflare-preview) |
| [`storybook-test.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) | Storybook VRT and a11y checks with automated baseline commits | [Storybook & Vitest](/en/docs/tools/storybook) |
| [`storybook-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) | Deploy Storybook Workers previews, verify Access, and comment URL | [Storybook & Vitest](/en/docs/tools/storybook) |
| [`storybook-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) | Deploy Storybook to Cloudflare Workers production and verify Access | [Storybook & Vitest](/en/docs/tools/storybook) |

## Maintenance

- [Setup Skill](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): `nozomiishii-config-setup` Agent Skill instructions for AI setup (ja)
- [Package Design](/en/docs/maintenance/package-design): Single-package design, `peerDependenciesMeta`, and `src/` vs `dist/`
- [Workflow Design](/en/docs/maintenance/workflow-design): 3-layer workflow layout, pattern selection, and job naming
- [Release Operations](/en/docs/maintenance/release-operations): Release Please settings rationale and npm OIDC publishing
