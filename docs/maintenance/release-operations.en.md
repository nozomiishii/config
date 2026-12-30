---
title: "Release Operations"
description: "Release Please configuration rationale and automated publishing flow using npm Trusted Publishers (OIDC)."
tags:
  - release
  - github-actions
---

Automated via [release-please.yaml](/en/docs/workflows/release-please) (self-referenced via `$/`) and [.github/workflows/release.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/release.yaml). `release.yaml` intentionally omits the leading `_` from the 3-layer workflow convention because npm Trusted Publishers (OIDC) matches the registered filename.

```text
push to main
  ↓
Release Please (open / update release PR)
  ↓ merge release PR
new tag created (releases_created == 'true')
  ↓
publish job (pinned to tag ref, npm OIDC publish with provenance)
```

## Release Please Settings Rationale

[.github/.release-please-config.json](https://github.com/nozomiishii/config/blob/main/.github/.release-please-config.json) disallows comments ([official schema](https://github.com/googleapis/release-please/blob/main/schemas/config.json) sets `additionalProperties: false`), so reasons for the key settings live here.

```jsonc
// Excerpt of key settings (comments are explanatory only; the real file is strict JSON)
{
  "bootstrap-sha": "<commit-sha>",                          // Avoid deep scans and API rate limits (see .release-please-config.json for the actual SHA)
  "include-component-in-tag": false,                        // Keep tags at v1.0.0 instead of @nozomiishii/config-v1.0.0
  "pull-request-title-pattern": "chore: release ${version}" // Match commitlint rules (no scopes)
}
```

See [commitlint rules](/en/docs/tools/commitlint) for the title convention.

## npm Publishing Details

- Trigger: `releases_created == 'true'` (only when a new tag is created)
- Checkout: `ref: ${{ needs.release-please.outputs.tag_name }}` (prevents publishing the wrong commit on back-to-back merges)
- Auth: [npm Trusted Publishers (OIDC)](https://docs.npmjs.com/trusted-publishers) with `publishConfig.provenance: true` (no long-lived tokens)

## Repository Settings Source of Truth

Repository settings such as branch protection, squash merge, and required status checks are managed with OpenTofu in [nozomiishii/infra](https://github.com/nozomiishii/infra). Do not edit them directly in the GitHub UI or via `gh api`.
