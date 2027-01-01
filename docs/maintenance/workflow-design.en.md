---
title: "Workflow Design"
description: "Conventions for workflows: file naming, pattern selection, job naming, and checklist for adding new reusable workflows."
tags:
  - github-actions
  - workflows
---

Conventions for organizing, naming, designing, and adding workflows under `.github/workflows/`.

## File Naming

GitHub Actions does not allow subdirectories inside `.github/workflows/`, so filenames distinguish roles consistently across every repository. Event-triggered workflows always use plain `<name>.yaml`.

| Pattern | Role | Position | Examples |
| --- | --- | --- | --- |
| `_<name>.yaml` | Public reusable workflow called via `uses:` from external repositories | Top of the file list | `_recommended.yaml`, `_cloudflare-preview.yaml` |
| `<name>.yaml` | Event-triggered workflow running in this repository | Alphabetical | `recommended.yaml`, `ci.yaml`, `docs-ci.yaml`, `docs-cd.yaml`, `release.yaml` |
| `<name>.reusable.yaml` | Internal reusable workflow called only within the same repository | Next to related workflows | `docs-ci.reusable.yaml` |

Composite Actions under `.github/actions/` follow the same rule: public actions called directly from external repositories via `uses:` are named `_<name>/`, while internal helpers used only by workflows in this repository are named `<name>/`.

## Choosing a Pattern

Pick one of three patterns based on how many tools a workflow bundles and how failures should surface.

```text
Tools bundled in one workflow
  ├─ 1 tool
  │    → Single-tool
  └─ Multiple tools
       ├─ Minimize per-job billing
       │    → Preset
       └─ Identify failing tool by check name
            → Aggregator pattern
```

GitHub Actions bills each job rounded up to whole minutes, so splitting sub-minute checks into separate jobs multiplies per-PR cost. [recommended](/en/docs/workflows/recommended) uses the Preset pattern, and [release-please](/en/docs/workflows/release-please) is a single-tool workflow.

## Job Naming Convention

GitHub composes reusable workflow check names as `<caller-job-name> / <reusable-inner-job-name>`, which directly affects branch protection `required_status_checks`. Match the caller job name to the public workflow's `<name>` without the leading `_` or file extension.

| Pattern | Example public workflow | Inner job name | Composed check name |
| --- | --- | --- | --- |
| Single-tool | `_pull-request.yaml` | Verb describing role (`validate`, `lint`, `scan`, `build`, etc.) | `pull-request / validate` |
| Aggregator pattern | `_github-actions.yaml` | Tool names (`actionlint`, `zizmor`, etc.) plus `required` | `github-actions / actionlint`, `github-actions / required` |
| Preset | `_recommended.yaml` | Single `required` job | `recommended / required` |

- Callers of `_recommended.yaml` must name the job `recommended`, including this repository's `recommended.yaml`.

## Preset Principles

Keep every check inside a single job running reliably:

- Run independent check steps inside a `- parallel:` block so one failure does not skip sibling checks.
  - For sequential steps that must keep running, use `if: ${{ !cancelled() }}` and never `always()`, which also runs on cancelled jobs.
- Gate conditional checks (such as `paths-filter`) at the step `if` level so the job always completes and required checks never hang as pending.
- Identify which tool failed from the step name inside the job.
- Pin tool versions in the caller's `mise.toml` and `package.json` instead of relying on `latest`, and pass config paths explicitly so local and CI runs behave identically.
- Add new checks as steps in the Preset first; split out a single-tool workflow only when standalone usage is needed.

## Aggregator Pattern Principles

Keep separate check names per tool while registering a single required check in branch protection:

- Name workflows after the domain or concern (e.g. `_github-actions.yaml`, `_secret-scan.yaml`), avoiding broad names like `security`.
- When checks are conditional (via `paths-filter`), add a `required` aggregator job using `if: always()` and `needs.*.result`, and register only `<aggregator> / required` in branch protection.
- Always name the aggregator job `required` rather than ambiguous names like `success`.

## Adding a New Workflow

Publish implementation, self-verification caller, and documentation together:

- Implement `on: workflow_call:` in `.github/workflows/_<name>.yaml`.
- Pick inner job names from [Job Naming Convention](#job-naming-convention).
- Add a self-verification caller in `.github/workflows/<name>.yaml` using `$/` with the caller job named `<name>`.
  - Workflows needing write permissions or secrets (such as release publishing) should run on `push: branches: [main]` rather than `pull_request`.
- Add bilingual documentation under `docs/workflows/` and add a row to "Included Workflows" on [Overview](/en/docs).
  - Pages under `docs/workflows/` are listed automatically under `Workflows` in the sidebar.
- Commit with `feat:` under Conventional Commits so Release Please opens a minor release PR automatically.
