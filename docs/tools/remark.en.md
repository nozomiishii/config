---
title: "remark"
description: "Why remark is used for Markdown linting, the enabled rules, and how to disable a rule locally."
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

## Design Approach

- Lint-only without autofix. Every rule is registered at `error` so runs fail without `--frail`.
- Runs via the consumer's `remark-cli`. Independent of the JS / TS linter, so migrating to Oxlint won't keep ESLint around for Markdown.
- Needs only `remark-cli`, making shared CI ([_recommended.yaml](/en/docs/workflows/recommended)) consistent even for repos without `eslint` or `typescript`.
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
| [`no-numbered-heading`](#no-numbered-heading) | Custom | Disallow numbered headings |
| [`no-strong`](#no-strong) | Custom | Disallow bold text |
| [`no-em-dash`](#no-em-dash) | Custom | Disallow em dashes |
| [`no-raw-encoded-url`](#no-raw-encoded-url) | Custom | Disallow raw percent-encoded URLs |
| [`gmail-url-format`](#gmail-url-format) | Custom | Require email-scoped `Rfc822msgid` or `#inbox` Gmail URLs |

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

### `no-numbered-heading`

Export: `noNumberedHeading`. Express order by heading position and avoid renumbering diffs by disallowing leading numbers (`1. `, `1) `, `1.2. `, `1．`, `1、`). Version headings such as `## 2.0 Changes` are allowed.

```markdown
OK: ## Setup / ## 2.0 Changes
NG: ## 1. Setup / ## 1) Setup / ## 1．Setup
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

### `gmail-url-format`

Export: `gmailUrlFormat`. Prevents account mix-ups and unstable search links by requiring email-scoped `Rfc822msgid` (or `#inbox`) Gmail URLs in both Markdown links and YAML frontmatter.

```text
OK: https://mail.google.com/mail/u/user@gmail.com#search/Rfc822msgid%3Aabc%40example.com
OK: https://mail.google.com/mail/u/user@gmail.com#inbox
NG: https://mail.google.com/mail/u/0/#inbox
NG: https://mail.google.com/mail/u/user@gmail.com#all/1a24127a9afb9c3c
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
- Shared CI ([_recommended.yaml](/en/docs/workflows/recommended)) installs only root dependencies via `pnpm install --workspace-root`, so any custom plugins referenced by `.remarkrc.js` must live in root `devDependencies`.

## When to Revisit

Re-evaluate if Oxlint adds Markdown linting including custom rules.
