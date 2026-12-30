---
title: "Workflow Overview"
description: "Overview of reusable GitHub Actions workflows provided by nozomiishii/config and how to pin their versions."
tags:
  - github-actions
  - workflows
---

Alongside the shared config package, `nozomiishii/config` provides reusable GitHub Actions workflows under `.github/workflows/`.

## Available Reusable Workflows

| Workflow | Purpose | Docs |
| --- | --- | --- |
| [`recommended.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/recommended.yaml) | PR title, secret scan, Markdown, and GitHub Actions checks in one job | [recommended](/en/docs/workflows/recommended) |
| [`release-please.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/release-please.yaml) | Run Release Please and format generated `CHANGELOG.md` | [release-please](/en/docs/workflows/release-please) |
| [`cloudflare-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview.yaml) | Deploy Cloudflare Workers PR previews, verify Access, and comment URL | [cloudflare-preview](/en/docs/workflows/cloudflare-preview) |
| [`cloudflare-preview-cleanup.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/cloudflare-preview-cleanup.yaml) | Delete Cloudflare previews and ephemeral D1 databases on PR close | [cloudflare-preview](/en/docs/workflows/cloudflare-preview) |
| [`storybook-test.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) | Storybook VRT and a11y checks with automated baseline commits | [Storybook & Vitest](/en/docs/storybook) |
| [`storybook-preview.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) | Deploy Storybook Workers previews, verify Access, and comment URL | [Storybook & Vitest](/en/docs/storybook) |
| [`storybook-deploy.yaml`](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) | Deploy Storybook to Cloudflare Workers production and verify Access | [Storybook & Vitest](/en/docs/storybook) |

## Version Pinning

Tags are managed with [Conventional Commits](https://www.conventionalcommits.org/) and [Release Please](https://github.com/googleapis/release-please). Pin callers to a full commit SHA with the version tag in a trailing comment so Renovate opens update PRs automatically.

```yaml
uses: nozomiishii/config/.github/workflows/recommended.yaml@<sha> # vX.Y.Z
```

## Related Docs

- [Authoring Workflows](/en/docs/workflows/authoring): Pattern selection, job naming, and 3-layer layout
- [Getting Started](/en/docs/getting-started): Initial setup for consumer repositories
- [Release Operations](/en/docs/release-operations): Release flow and npm OIDC publishing for this repository
