---
title: "Workflow Design"
description: "Conventions for reusable workflows: 3-layer file layout, pattern selection, job naming, and checklist for adding new workflows."
tags:
  - github-actions
  - workflows
---

Conventions for organizing, naming, designing, and adding reusable workflows under `.github/workflows/`.

## 3-Layer Workflow Layout

GitHub Actions does not allow subdirectories inside `.github/workflows/`, so leading underscores separate layers by responsibility.

| Pattern | Layer | Role |
| --- | --- | --- |
| `<name>.yaml` | Library | Public reusable workflow called via `uses:` from external repositories |
| `_<name>.yaml` | Dogfood | Caller workflow that tests and runs a Library workflow via `$/` in this repository |
| `__<name>.yaml` | Repo-own | Repository-specific CI/CD that does not call a Library workflow |

- `release.yaml` is an intentional exception without a leading `_` because npm Trusted Publishers (OIDC) matches the registered workflow filename.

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

GitHub composes reusable workflow check names as `<caller-job-name> / <reusable-inner-job-name>`, which directly affects branch protection `required_status_checks`. Match the caller job name to the workflow filename without its extension.

| Pattern | Example workflow | Inner job name | Composed check name |
| --- | --- | --- | --- |
| Single-tool | `pull-request.yaml` | Verb describing role (`validate`, `lint`, `scan`, `build`, etc.) | `pull-request / validate` |
| Aggregator pattern | `github-actions.yaml` | Tool names (`actionlint`, `zizmor`, etc.) plus `required` | `github-actions / actionlint`, `github-actions / required` |
| Preset | `recommended.yaml` | Single `required` job (tools run in `parallel:` steps) | `recommended / required` |

- Callers of `recommended.yaml` must name the job `recommended`, including Dogfood callers (`_<name>.yaml`).

## Preset Principles

Keep every check inside a single job running reliably:

- Run independent check steps inside a `- parallel:` block so one failure does not skip sibling checks (for sequential steps that must keep running, use `if: ${{ !cancelled() }}` and never `always()`, which also runs on cancelled jobs).
- Gate conditional checks (such as `paths-filter`) at the step `if` level so the job always completes and required checks never hang as pending.
- Identify which tool failed from the step name inside the job.
- Pin tool versions in the caller's `mise.toml` and `package.json` instead of relying on `latest`, and pass config paths explicitly so local and CI runs behave identically.
- Add new checks as steps in the Preset first; split out a single-tool workflow only when standalone usage is needed.

## Aggregator Pattern Principles

Keep separate check names per tool while registering a single required check in branch protection:

- Name workflows after the domain or concern (e.g. `github-actions`, `secret-scan`), avoiding broad names like `security`.
- When checks are conditional (via `paths-filter`), add a `required` aggregator job using `if: always()` and `needs.*.result`, and register only `<aggregator> / required` in branch protection.
- Always name the aggregator job `required` rather than ambiguous names like `success`.

## Adding a New Workflow

Publish implementation, Dogfood verification, and documentation together:

- Implement `on: workflow_call:` in `.github/workflows/<name>.yaml`.
- Pick inner job names from [Job Naming Convention](#job-naming-convention).
- Add a Dogfood caller in `.github/workflows/_<name>.yaml` with the caller job named `<name>`.
  - Workflows needing write permissions or secrets (such as release publishing) should run on `push: branches: [main]` rather than `pull_request`.
- Add bilingual documentation under `docs/workflows/` and add a row to "Included Workflows" on [Overview](/en/docs).
  - Pages under `docs/workflows/` are listed automatically under `Workflows` in the sidebar.
- Commit with `feat:` under Conventional Commits so Release Please opens a minor release PR automatically.
