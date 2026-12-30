# @nozomiishii/config

English | [日本語](./README.ja.md)

<!-- Main Image -->
<br>
<div align="center">
  <img src="https://media.giphy.com/media/3o7bujyYv1d9ZVD3z2/giphy.gif" alt="Coding" width="480" />
</div>
<div align="right">
  <small>via Adult Swim Games on GIPHY</small>
</div>
<br>

<!-- shields -->
<div align="center">
  <a target="_blank" href="https://badge.fury.io/js/@nozomiishii%2Fconfig">
    <img alt="npm version" src="https://badge.fury.io/js/@nozomiishii%2Fconfig.svg">
  </a>
  <a target="_blank" href="https://open.vscode.dev/nozomiishii/config">
    <img alt="Open in VSCode" src="https://img.shields.io/static/v1?logo=visualstudiocode&label=&message=Open%20in%20VSCode&labelColor=2c2c32&color=007acc&logoColor=007acc">
  </a>
  <a target="_blank" href="https://twitter.com/nozomiishii_dev">
    <img alt="twitter" src="https://img.shields.io/twitter/follow/nozomiishii_dev?style=social&label=Follow">
  </a>
</div>
<br>

Shared configurations for linting, formatting, type-checking, testing, and Git hooks, together with reusable GitHub Actions workflows.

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

## Documentation

Manual setup, peer dependencies, per-tool guides, and design decisions live on the docs site.

- [Documentation](https://config.nozomiishii.dev/en/docs)
  - [Getting Started](https://config.nozomiishii.dev/en/docs/getting-started): manual setup & peer dependencies
  - [recommended workflow](https://config.nozomiishii.dev/en/docs/workflows/recommended): shared GitHub Actions CI for all repositories
- [llms.txt](https://config.nozomiishii.dev/llms.txt) / [llms-full.txt](https://config.nozomiishii.dev/llms-full.txt)

Markdown sources for the docs site live in [docs/](https://github.com/nozomiishii/config/tree/main/docs).

## License

MIT
