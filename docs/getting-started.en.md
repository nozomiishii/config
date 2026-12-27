---
title: "Getting Started"
description: "How to install @nozomiishii/config, pick only the peer dependencies you need, and run the bundled AI setup skill."
tags:
  - getting-started
  - setup
---

```text
[1] Install needed CLIs → [2] Add config files → [3] Add scripts / mise → [4] Verify checks
```

## Pick Tools and Peer Dependencies

Put `lefthook` in `mise.toml` `[tools]` and all other CLIs in `devDependencies`. Follow each tool link for config file examples and tool-specific requirements.

| Config | CLI to add | When to enable |
| --- | --- | --- |
| [commitlint](/en/docs/commitlint) | `@commitlint/cli` | Commit message checks |
| [ESLint](/en/docs/eslint) | `eslint`, `typescript` | JS / TS source code |
| [lefthook](/en/docs/lefthook) | `lefthook` (`mise.toml`) | Automatic Git hooks |
| [oxfmt](/en/docs/oxfmt) | `oxfmt` | Formatting code and configs |
| [remark](/en/docs/remark) | `remark-cli` | Markdown linting |
| [Storybook](/en/docs/storybook) | `storybook`, framework (e.g. `@storybook/tanstack-react`) | UI catalog |
| [TSConfig](/en/docs/tsconfig) | `typescript` | TypeScript project |
| [Vitest (VRT)](/en/docs/storybook) | `vitest`, `@vitest/browser-playwright`, `playwright` | Storybook VRT & a11y tests |

```bash
# Example: install all tools
pnpm add -D @nozomiishii/config @commitlint/cli eslint oxfmt remark-cli storybook @storybook/tanstack-react typescript vitest @vitest/browser-playwright playwright
mise use lefthook
```

## Quick Setup with AI

Paste this prompt to configure only the matching tools using the bundled [nozomiishii-config-setup skill (ja)](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md).

```text
Set up @nozomiishii/config in this repository.
Follow https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md to select the tools and config files matching this repository, install dependencies, add config files and package.json scripts, and verify everything passes.
```

Install it globally to invoke it across repos (e.g. `/nozomiishii-config-setup`).

```bash
npx skills add nozomiishii/config --skill nozomiishii-config-setup -g
```

## Recommended `package.json` Scripts

Add only the scripts for the tools you installed.

```json
{
  "scripts": {
    "eslint": "eslint --max-warnings=0",
    "format": "pnpm oxfmt --check .",
    "format:fix": "pnpm oxfmt .",
    "lint": "pnpm eslint .",
    "lint:fix": "pnpm eslint . --fix",
    "lint:md": "pnpm remark .",
    "oxfmt": "oxfmt",
    "remark": "remark --silently-ignore --no-stdout --quiet --ignore-path .gitignore --ignore-pattern .git",
    "storybook:build": "storybook build",
    "storybook:dev": "storybook dev",
    "test": "vitest",
    "tsc": "tsc"
  }
}
```

Omit `--ignore-path .gitignore` when using `.remarkignore` or when there is no root `.gitignore` (copy needed `.gitignore` patterns into `.remarkignore`; see [remark](/en/docs/remark)).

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

## Verification Checklist

- `mise run setup` succeeds (if `lefthook` is installed)
- Enabled checks pass (`pnpm format`, `pnpm lint`, `pnpm lint:md`, `pnpm tsc`, `pnpm exec commitlint --last`)
- `pnpm storybook:build` and `pnpm test --run --project storybook` succeed (if Storybook / Vitest is installed)

## Related Docs

- [Package Design](/en/docs/package-design)
- [ESLint](/en/docs/eslint)
- [Storybook & Vitest](/en/docs/storybook)
- [TSConfig](/en/docs/tsconfig)
