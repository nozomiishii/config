---
title: "Getting Started"
description: "Manual setup steps for @nozomiishii/config, required peer dependencies, recommended scripts, and mise tasks."
tags:
  - getting-started
  - setup
---

To let an AI agent handle setup, paste the prompt on [Overview](/en/docs). Use this page for manual setup or to check the setup reference.

```text
Install needed CLIs → Add config files → Add scripts / mise → Add shared CI → Verify checks
```

## Pick Tools and Peer Dependencies

Install `@nozomiishii/config` together with the peer dependencies for the tools you use. Put `lefthook`, `gh`, `shellcheck`, `zizmor`, and `"github:kjanat/actionlint"` in `mise.toml` `[tools]`, and all other packages in `devDependencies`. Repositories calling the shared [recommended.yaml](/en/docs/workflows/recommended) workflow (including non-JS/TS repositories) declare `node`, `pnpm`, `lefthook`, `gh`, `shellcheck`, `zizmor`, and `"github:kjanat/actionlint"` in `mise.toml`, and install `@nozomiishii/config`, `@commitlint/cli`, `remark-cli`, and `secretlint` in root `package.json`.

| Config | Peer dependencies / CLIs | When to enable |
| --- | --- | --- |
| [commitlint](/en/docs/tools/commitlint) | `@commitlint/cli` | Commit message checks |
| [ESLint](/en/docs/tools/eslint) | `eslint`, `typescript` | JS / TS source code |
| [lefthook](/en/docs/tools/lefthook) | `lefthook` (`mise.toml`) | Automatic Git hooks (`dist/lefthook/recommended*.yaml` also requires `@commitlint/cli`, `remark-cli`, `secretlint`, and `shellcheck`, `zizmor`, `"github:kjanat/actionlint"` in `mise.toml`) |
| [oxfmt](/en/docs/tools/oxfmt) | `oxfmt` | Formatting code and configs |
| [remark](/en/docs/tools/remark) | `remark-cli` | Markdown linting |
| secretlint | `secretlint` | Secret scanning (zero-config recommended rules) |
| [Storybook](/en/docs/tools/storybook) | `storybook`, `vite`, framework (e.g. `@storybook/tanstack-react`) | UI catalog |
| [TSConfig](/en/docs/tools/tsconfig) | `typescript` | TypeScript project |
| [Vitest (VRT)](/en/docs/tools/storybook) | `vitest`, `@vitest/browser-playwright`, `playwright` | Storybook VRT & a11y tests |

```bash
# Example: install only the tools you need from the table above
pnpm add -D @nozomiishii/config eslint oxfmt typescript
mise use lefthook
```

## Add Config Files

Create only the config files for the tools you enabled by following each linked tool page in the table above. Check each page for tool-specific requirements as well.

## Recommended `package.json` Scripts

Add only the scripts for the tools you installed. Pair `format` with `oxfmt`, `lint` with `eslint`, and `lint:md` with `remark`.

```json
{
  "scripts": {
    "eslint": "eslint --max-warnings=0",
    "format": "pnpm oxfmt --check .",
    "format:fix": "pnpm oxfmt .",
    "lint": "pnpm eslint .",
    "lint:fix": "pnpm eslint . --fix",
    "lint:md": "pnpm remark .",
    "lint:secret": "secretlint \"**/*\"",
    "oxfmt": "oxfmt",
    "remark": "remark --silently-ignore --no-stdout --quiet --ignore-path .gitignore --ignore-pattern .git",
    "storybook:build": "storybook build",
    "storybook:dev": "storybook dev",
    "test": "vitest",
    "tsc": "tsc"
  }
}
```

See [remark](/en/docs/tools/remark) for `.remarkignore` and `.gitignore` handling.

## Add a Setup Task to `mise.toml`

Include `lefthook install` in `[tasks.setup]` when using `lefthook`.

```toml
[tasks.setup]
description = "Install tools, dependencies, and git hooks"
run = '''
mise install
pnpm install
lefthook install
'''
```

## Add the Shared CI Workflow

Add `.github/workflows/recommended.yaml` to run PR title, secret scan, Markdown, and GitHub Actions checks in CI using the same configs as local development. See [recommended](/en/docs/workflows/recommended) for the caller template and [Overview](/en/docs) for other reusable workflows.

## Verification Checklist

- When `lefthook` is enabled: `mise run setup` succeeds
- Every check, build, and test script you added passes without errors (use `pnpm test --run --project storybook` for Vitest, and `pnpm exec commitlint --last` for `commitlint`)

## Related Docs

- [Package Design](/en/docs/maintenance/package-design)
- [Workflow Design](/en/docs/maintenance/workflow-design)
- [Release Operations](/en/docs/maintenance/release-operations)
- [ESLint Troubleshooting](/en/docs/tools/eslint/troubleshooting)
