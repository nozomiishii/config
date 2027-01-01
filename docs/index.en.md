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
| [ESLint](https://eslint.org/) | `@nozomiishii/config/eslint` | [ESLint](/en/docs/tools/eslint) |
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
| [`_recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_recommended.yaml) | PR title, secret scan, Markdown, and GitHub Actions checks in one job | [recommended](/en/docs/workflows/recommended) |
| [`_release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_release-please.yaml) | Run Release Please and format generated `CHANGELOG.md` | [release-please](/en/docs/workflows/release-please) |
| [`_cloudflare-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-deploy.yaml) | Build, migrate D1, deploy, health-check, and roll back Cloudflare Workers in production | [cloudflare-deploy](/en/docs/workflows/cloudflare-deploy) |
| [`_cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview.yaml) | Deploy Cloudflare Workers PR previews, verify Access, and comment URL | [cloudflare-preview](/en/docs/workflows/cloudflare-preview) |
| [`_cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_cloudflare-preview-cleanup.yaml) | Delete Cloudflare previews and ephemeral D1 databases on PR close | [cloudflare-preview](/en/docs/workflows/cloudflare-preview) |
| [`_storybook-test.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-test.yaml) | Storybook VRT and a11y checks with automated baseline commits | [Storybook & Vitest](/en/docs/tools/storybook) |
| [`_storybook-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-preview.yaml) | Deploy Storybook Workers previews, verify Access, and comment URL | [Storybook & Vitest](/en/docs/tools/storybook) |
| [`_storybook-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-deploy.yaml) | Deploy Storybook to Cloudflare Workers production and verify Access | [Storybook & Vitest](/en/docs/tools/storybook) |

## Included Actions

Composite Actions under `.github/actions/` can be composed directly inside repository CD workflows.

| Action | Purpose | Docs |
| --- | --- | --- |
| [`_cloudflare-health-check`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-health-check/action.yaml) | Post-deploy HTTPS health checks with optional Cloudflare Access auth | [cloudflare-deploy](/en/docs/workflows/cloudflare-deploy) |
| [`_cloudflare-rollback`](https://github.com/nozomiishii/config/blob/main/.github/actions/_cloudflare-rollback/action.yaml) | Roll back a Cloudflare Worker to the previous deployment | [cloudflare-deploy](/en/docs/workflows/cloudflare-deploy) |

## Maintenance

- [Setup Skill](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md): `nozomiishii-config-setup` Agent Skill instructions for AI setup (ja)
- [Package Design](/en/docs/maintenance/package-design): Single-package design, `peerDependenciesMeta`, and `src/` vs `dist/`
- [Workflow Design](/en/docs/maintenance/workflow-design): Workflow file naming, pattern selection, and job naming
- [Release Operations](/en/docs/maintenance/release-operations): Release Please settings rationale and npm OIDC publishing
