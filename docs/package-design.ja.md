---
title: "パッケージ設計"
description: "8 ツールの共有設定を 1 パッケージにまとめた理由、peerDependenciesMeta、src/ と dist/ の分離方針をまとめています。"
tags:
  - architecture
  - package
aliases:
  - パッケージ設計
  - 単一パッケージ構成
  - peerDependenciesMeta
  - tsdown
---

8 ツールの共有設定を単一 npm パッケージ `@nozomiishii/config` で配布しています。

```text
リポジトリ全体
├─ src/                          ← 配布する設定の元ファイル
│   ├─ commitlint/  ─┐
│   ├─ eslint/       │
│   ├─ oxfmt/        │ tsdown (entry) → JS と .d.ts にビルド
│   ├─ remark/       │
│   ├─ storybook/    │
│   ├─ vitest/      ─┘
│   ├─ lefthook/    ─┐ tsdown (copy)  → YAML / JSON をそのままコピー
│   └─ tsconfig/    ─┘
├─ dist/                         ← npm 公開対象
├─ skills/                       ← npm 公開対象（AI 導入スキル）
├─ docs/                         ← ドキュメント本体（npm 対象外）
├─ apps/docs/                    ← ドキュメントサイト（Fumadocs + TanStack Start、npm 対象外）
├─ .github/workflows/            ← CI・reusable workflow（npm 対象外）
└─ ルートの設定ファイル           ← このリポジトリ専用（npm 対象外）
```

## `peerDependenciesMeta` の仕組み

```text
利用側（例: TSConfig だけ導入）
├── typescript          ← 導入済み → peer バージョン検証あり
└── eslint / storybook  ← 未導入   → optional: true なので警告なし
```

## 設計のポイント

- 単一パッケージに集約し、CI・リリース・Renovate PR の管理を 1 回で済ませる。
- 実行用 CLI（`bin`）は同梱せず、使うものだけ利用側が入れる（`@commitlint/cli`・`eslint`・`oxfmt`・`remark-cli`・`storybook`・`typescript`・`vitest`・`@vitest/browser-playwright`・`playwright` は `devDependencies`、`lefthook` は `mise.toml` の `[tools]` または `devDependencies`）。
- `"files": ["dist", "skills"]` で公開物をビルド済み設定と [導入スキル](https://github.com/nozomiishii/config/blob/main/skills/nozomiishii-config-setup/SKILL.md) のみに絞る（専用生成 CLI は持たない）。

## 見送った案

| 案 | 見送った理由 |
| --- | --- |
| ツールごとに別パッケージ分割 | ワークフロー・リリース・Renovate 更新が 8 倍になる |
| CLI 同梱 + ラッパー `bin` 配布 | CLI バージョンや設定探索が隠れ、共通 CI と組みにくい |
| `peerDependenciesMeta` なしで全 CLI 必須 | 一部だけ使いたいリポジトリで不要な警告・導入が起きる |

## 注意点

- ESLint プラグイン群・Storybook アドオン群（`@storybook/addon-docs` 経由の `react` / `react-dom` 含む）は `dependencies` のため、TSConfig や oxfmt だけ使うリポジトリでも依存数は増える（pnpm ストア共有でローカル負荷は小さい）。
- Storybook / Vitest 利用側は `pnpm-workspace.yaml` に `publicHoistPattern: ["*storybook*", "msw"]` を書く。
- `dist/lefthook/` 配下はパス直指定されるため配置変更は破壊的変更になる。

## 見直しのタイミング

Oxlint 移行で ESLint プラグイン群が不要になったとき、または非 JS/TS 向けに軽量設定だけ切り出したくなったときに分割を再検討します。
