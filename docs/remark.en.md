---
title: "remark"
description: "Why remark is used for Markdown linting, the seven enabled rules, and how to disable a rule locally."
tags:
  - remark
  - markdown
  - lint
---

Markdown linting uses `@nozomiishii/config/remark` (remark + `remark-lint`). Parsing via mdast avoids false positives inside code blocks and inline code.

## Config File

Set `"type": "module"` in `package.json` and add `.remarkrc.js` (`.remarkrc.ts` is not auto-loaded).

```js
export { default } from "@nozomiishii/config/remark";
```

## Policy and Why remark

- Lint-only (no autofix). Every rule is registered at `error` so runs fail without `--frail`.
- Runs via the consumer's `remark-cli`. Independent of the JS / TS linter, so migrating to Oxlint won't keep ESLint around for Markdown.
- Needs only `remark-cli`, making shared CI (`nozomiishii/workflows` `recommended.yaml`) simple even for repos without `eslint` or `typescript`.
- Built on `unified`, so MDX or Obsidian plugins can be added later.

## Rejected Alternatives

| Alternative | Reason Rejected |
| --- | --- |
| ESLint (`@eslint/markdown` + custom plugins) | Oxlint lacks support, keeping ESLint alive even in shared CI |
| `markdownlint-cli2` + custom rules | `MD029` cannot forbid ordered lists outright; harder AST extensions |
| Custom `defineConfig` `overrides` | Rejected by `unified-engine` ([unifiedjs/unified-engine#56](https://github.com/unifiedjs/unified-engine/issues/56)); subdirectory `.remarkrc.js` and inline comments are simpler |

## Enabled Rules

| Rule | Implementation | Requirement |
| --- | --- | --- |
| [`fenced-code-flag`](#fenced-code-flag) | Official | Require language flags on fenced code blocks |
| [`heading-increment`](#heading-increment) | Official | Disallow skipping heading levels |
| [`no-multiple-toplevel-headings`](#no-multiple-toplevel-headings) | Official | Disallow multiple `#` headings per file |
| [`no-ordered-list`](#no-ordered-list) | Custom | Disallow ordered lists |
| [`no-strong`](#no-strong) | Custom | Disallow bold text |
| [`no-em-dash`](#no-em-dash) | Custom | Disallow em dashes |
| [`no-raw-encoded-url`](#no-raw-encoded-url) | Custom | Disallow raw percent-encoded URLs |

### `fenced-code-flag`

Export: `remarkLintFencedCodeFlag` ([`remark-lint-fenced-code-flag`](https://github.com/remarkjs/remark-lint/tree/main/packages/remark-lint-fenced-code-flag)). Requires a language flag for proper syntax highlighting.

```text
OK: ```ts
NG: ```
```

### `heading-increment`

Export: `remarkLintHeadingIncrement` ([`remark-lint-heading-increment`](https://github.com/remarkjs/remark-lint/tree/main/packages/remark-lint-heading-increment)). Prevents broken outlines (starting at `##` or repeated `##` is fine).

```markdown
OK: ## Heading → ### Subheading
NG: ## Heading → #### Subheading
```

### `no-multiple-toplevel-headings`

Export: `remarkLintNoMultipleToplevelHeadings` ([`remark-lint-no-multiple-toplevel-headings`](https://github.com/remarkjs/remark-lint/tree/main/packages/remark-lint-no-multiple-toplevel-headings)). Keeps one top-level topic per file (zero `#` headings is fine).

```markdown
OK: 0 or 1 # heading
NG: both # Title A and # Title B
```

### `no-ordered-list`

Export: `noOrderedList`. Top-to-bottom order is clear without numbers, avoiding renumbering diffs.

```markdown
OK: - Step A
NG: 1. Step A / 1) Step A
```

### `no-strong`

Export: `noStrong`. Prevents skimming past context; use headings, lists, and tables for emphasis.

```markdown
OK: ## Key Point / - Important item
NG: **Important** / __Important__
```

### `no-em-dash`

Export: `noEmDash`. Stands out as a generated-prose tic and reads awkwardly in Japanese technical writing; use headings, lists, or punctuation.

```text
OK: Config is JSON. Check the official docs.
NG: Config is JSON — check the official docs.
```

### `no-raw-encoded-url`

Export: `noRawEncodedUrl`. Reviewers cannot tell where encoded URLs point; use labeled links.

```markdown
OK: [Example page](https://example.com/%E3%81%82)
NG: https://example.com/%E3%81%82
```

## Disabling a Rule Locally

Place a `.remarkrc.js` in a subdirectory or use `<!--lint disable <rule>-->` inline.

```js
import remarkConfig, { noOrderedList } from "@nozomiishii/config/remark";

export default {
  plugins: [remarkConfig, [noOrderedList, false]],
};
```

## Ignore Configuration

By default `remark-cli` only skips `node_modules` and auto-discovers `.remarkignore`; exclude `.gitignore` and `.git` explicitly.

```text
Using .remarkignore or no root .gitignore?
├── NO  → --ignore-path .gitignore --ignore-pattern .git
│         (exclusions live in: root .gitignore)
└── YES → --ignore-pattern .git
          (exclusions live in: .remarkignore)
```

### Ignore Caveats

- Passing `--ignore-path` disables `.remarkignore` auto-discovery; copy needed patterns when switching.
- `--ignore-path .gitignore` reads only the root file. Without a root `.gitignore`, `remark` exits with `Cannot find file` even with `--silently-ignore`, and subdirectory `.gitignore` files are not read (move patterns to the root or add `--ignore-pattern`).
- `hooks/pre-commit/remark.yaml` omits both flags because pre-commit checks staged files only, keeping `.remarkignore` auto-discovery active.

## Caveats

- Root `.remarkrc.js` cannot centralize per-file exceptions; subdirectory configs must re-import the base preset.
- `remark-lint` has no `--fix` flag.
- Shared CI (`recommended.yaml`) does not install consumer `devDependencies`, so `.remarkrc.js` may only use exports from `@nozomiishii/config/remark` ([recommended.yaml design](https://github.com/nozomiishii/workflows/blob/main/docs/recommended.yaml%E3%81%AE%E8%A8%AD%E8%A8%88.md)).

## When to Revisit

Re-evaluate if Oxlint adds Markdown linting including custom rules.
