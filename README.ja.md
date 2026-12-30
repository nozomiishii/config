# @nozomiishii/config

[English](./README.md) | 日本語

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

lint・format・型チェック・テスト・Git hook の共有設定と、GitHub Actions の reusable workflow をまとめたリポジトリです。

## AI で導入する

AI コーディングアプリのチャット欄へ下のプロンプトを貼ると、リポジトリの構成に合うツールと設定ファイルだけを導入できます。

```text
このリポジトリに @nozomiishii/config を導入してください。
https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md の手順に従って、このリポジトリの構成に合うツールと設定ファイルを選び、インストール・設定ファイル配置・package.json scripts 追加・動作確認まで行ってください。
```

複数のリポジトリで繰り返し使う場合は、グローバルへ登録しておくと `/nozomiishii-config-setup` などで呼べます。

```bash
npx skills add nozomiishii/config --skill nozomiishii-config-setup -g
```

## ドキュメント

手動導入・peer 依存・各ツールの設定・設計の詳細はドキュメントサイトにまとめています。

- [ドキュメント](https://config.nozomiishii.dev/ja/docs)
  - [はじめに](https://config.nozomiishii.dev/ja/docs/getting-started): 手動導入・peer 依存
  - [recommended ワークフロー](https://config.nozomiishii.dev/ja/docs/workflows/recommended): 全リポジトリ共通の GitHub Actions CI
- [llms.txt](https://config.nozomiishii.dev/llms.txt) / [llms-full.txt](https://config.nozomiishii.dev/llms-full.txt)

ドキュメントサイトの Markdown ソースは [docs/](https://github.com/nozomiishii/config/tree/main/docs) に置いています。

## ライセンス

MIT
