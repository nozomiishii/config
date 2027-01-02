---
title: "Storybook・Vitest"
description: "Storybook・Vitest ブラウザ VRT・A11y 自動検査・MSW のベース設定 subpath、VRT の運用フロー、設計のポイント、同梱 reusable workflow をまとめています。"
tags:
  - storybook
  - vitest
  - vrt
  - a11y
  - msw
  - github-actions
aliases:
  - Storybook と VRT の設定
  - Storybook と VRT
  - baseMain
  - basePreview
  - storybookProject
  - toMatchScreenshot
  - -screenshots
  - _storybook-test.yaml
  - _storybook-preview.yaml
  - _storybook-deploy.yaml
---

Storybook・Vitest ブラウザ VRT・A11y 自動検査・MSW モックの共通設定を subpath で提供します。公式 API（`defineMain`・`definePreview`・`mergeConfig`）でそのまま展開して使います。

```text
利用側リポジトリ
├── .storybook/
│   ├── main.ts          ← @nozomiishii/config/storybook/main
│   ├── preview.tsx      ← @nozomiishii/config/storybook/preview
│   ├── manager.ts       ← @nozomiishii/config/storybook/manager
│   └── vitest.setup.ts  ← @nozomiishii/config/storybook/vitest.setup
├── vitest.config.ts     ← @nozomiishii/config/vitest
└── pnpm-workspace.yaml  ← publicHoistPattern: ["*storybook*"]
```

## 基本セットアップ

### `.storybook/main.ts`

同梱アドオン・テレメトリ無効化・既定の `stories`・`msw/vite`（`mode: "worker-only"`）の `viteFinal` を展開します。

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

共通アドオン・`MockDate` による日時固定・A11y 自動検査・`controls` / `docs` / `layout` の既定値を展開します（アドオン一覧と A11y 方針は [設計のポイント](#設計のポイント)、全既定値は [`src/storybook/preview.ts`](https://github.com/nozomiishii/config/blob/main/src/storybook/preview.ts) を参照）。

```tsx
import { basePreview } from "@nozomiishii/config/storybook/preview";
import { definePreview } from "@storybook/tanstack-react";
// 任意: アプリの CSS エントリに合わせて変更
import "../src/styles/app.css";

export default definePreview({
  ...basePreview,
});
```

### `.storybook/manager.ts`

`sidebar.showRoots: true` とライトテーマをベースにし、`brandTitle` や `brandImage` だけ上書きします。

```ts
import { baseManagerConfig, baseManagerTheme } from "@nozomiishii/config/storybook/manager";
import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  ...baseManagerConfig,
  theme: create({
    ...baseManagerTheme,
    brandTitle: "My App",
  }),
});
```

### `.storybook/vitest.setup.ts`

失敗時の撮影スキップ・撮影前の `blur()`・`toMatchScreenshot` 実行を読み込みます。

```ts
import "@nozomiishii/config/storybook/vitest.setup";
```

### `vitest.config.ts`

`storybookTest` と VRT 用のブラウザ・スクリーンショット既定値（viewport・比較しきい値・`-screenshots/` 保存）を合成します（全既定値は [`src/vitest/index.ts`](https://github.com/nozomiishii/config/blob/main/src/vitest/index.ts) を参照）。

```ts
import { storybookProject } from "@nozomiishii/config/vitest";
// 任意: Tailwind CSS を使う場合（@tailwindcss/vite が必要）
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      mergeConfig(storybookProject({ provider: playwright }), {
        // 任意: Tailwind CSS を使う場合（@tailwindcss/vite が必要）
        plugins: [tailwindcss()],
        // 任意: tsconfig の paths 解決を使う場合
        resolve: {
          tsconfigPaths: true,
        },
      }),
    ],
  },
});
```

### `pnpm-workspace.yaml`

同梱アドオンを利用側へ巻き上げて解決します。

```yaml
publicHoistPattern:
  - "*storybook*"
```

## VRT の運用フロー

基準画像の更新は CI（[_storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-test.yaml)）に任せ、手元では GitHub の `Files changed` で Before / After を確認します。

```mermaid
flowchart TD
  push["PR push"] --> run["Vitest (--update) で全 story を検証"]
  run --> err{"エラー / play 失敗 / A11y 違反あり？"}
  err -- "あり" --> fail["画像を保存せず CI 失敗"]
  err -- "なし" --> diff{"-screenshots/*.png に差分あり？"}
  diff -- "なし" --> pass["追加 commit なしで完了 (Renovate は自動マージ)"]
  diff -- "あり" --> bot["bot が PNG を自動 commit・push (Renovate は自動マージ停止)"]
  bot --> rerun["後続 CI が差分 0 で完了"]
  rerun --> merge["Files changed を確認して Merge"]
```

### 普段の手順

- PR で見た目を変えたとき・story を足したときは、そのまま push して CI に基準画像を更新させます。
  - 意図した変更ならそのままマージし、崩れていればコードを直して push し直します。
  - 画像が自動 commit された PR へ続けて push する前に `git pull --rebase` を実行します。
- story を削除・リネームしたときは、不要になった `-screenshots/` 配下の PNG も一緒に削除します。

### ローカル実行

```bash
# Storybook を起動
pnpm storybook:dev

# 全 story の A11y 検査と既存基準画像との比較
pnpm test --project storybook

# ローカルで基準画像を更新（普段は CI の自動更新に任せる）
pnpm test --project storybook --update
```

- OS 差（フォント・スクロールバー幅など）で基準画像がわずかにずれることがあるため、基準画像の更新は原則 CI に任せます。

## 設計のポイント

### 依存パッケージの分け方

- 共通アドオンは `@nozomiishii/config` の `dependencies` に同梱します。
  - `@storybook/addon-a11y`・`@storybook/addon-docs`・`@storybook/addon-vitest`・`storybook-addon-pseudo-states`・`msw-storybook-addon`（+ `msw`）
  - 本体統合済み機能（Controls・Actions・Viewport・Backgrounds・Test）は足しません。
  - `baseMain.viteFinal` の `msw({ mode: "worker-only" })` で `mockServiceWorker.js` を配信・出力するため、利用側の `msw init` は不要です。
  - `msw` を `peerDependencies` ではなく `dependencies` に置いているのは、`msw-storybook-addon` の必須 peer（`msw: ^2.0.0`）により `msw` 未導入パッケージへ `msw@2` が自動取得されるのを防ぐためです。
  - story ファイルから `import { http, HttpResponse } from "msw"` のように直接 import する場合は、間接依存に頼らず直接の依存先を明示するため利用側の `devDependencies` にも `msw` を入れます。
  - 外部トークンが要る `@storybook/addon-designs` など、個別準備が必要なアドオンは利用側で入れます。
- `@vitest/browser-playwright` は optional な `peerDependencies` とします。
  - `vitest` のパッチ版まで厳密一致が必要なため、利用側で `provider: playwright` を渡して組管理します。

### 拡張時の注意点

- `basePreview` の `parameters` を上書きするときはネストも展開します。

```ts
// NG: 浅いスプレッドで a11y.test: "error" 等が消える
definePreview({
  ...basePreview,
  parameters: { layout: "centered" },
});

// OK: ネストも展開する
definePreview({
  ...basePreview,
  parameters: {
    ...basePreview.parameters,
    layout: "centered",
  },
});
```

- `baseMain.viteFinal` を拡張するときは `baseMain.viteFinal(config)` を呼びます。
  - そのまま上書きすると `msw/vite` が外れて `mockServiceWorker.js` が 404 になります。
- 配列を差し替えるときは `mergeConfig` を使いません。
  - `mergeConfig` は配列を結合するため、`test.browser.instances` の置き換えはオブジェクト展開で書きます。
- `basePreview` の `satisfies` には `Renderer & { csf4: true }` を含めます。
  - Storybook 11 では `TRenderer["csf4"] extends true` が無いと `layout` や `a11y.test` の型が広がり型エラーになります。

### A11y の既定値

- `a11y.test` の既定値は `"error"` で、全 story の `axe-core` 違反を自動で落とします。

```tsx
// 例外的に許容したい story だけ上書き
export const Legacy = meta.story({
  parameters: { a11y: { test: "todo" } },
});
```

### VRT の既定値

- `test.api.allowWrite: true` を明示します。
  - `@storybook/addon-vitest` 11.1 以降は既定が `false` のため、無いと基準画像を保存できません。
- `threshold: 0.2` で一致した PNG は書き換えず、失敗時（`state === "fail"`）は撮影をスキップします。
  - ノイズ差分や壊れた DOM の保存を防ぎます。
- 基準画像は `-screenshots/` に置きます。
  - 先頭 `-` で TanStack Router のルート認識から自動で外れます。

```text
src/routes/
├── button.stories.tsx
└── -screenshots/
    └── button.Primary.png
```

## 同梱する reusable workflow

```text
PR 作成 / 更新
├── _storybook-test.yaml     → VRT・A11y 検証（同一 repo PR は画像更新を自動 commit）
└── _storybook-preview.yaml  → Workers preview 配信・Access 検証・URL コメント

main マージ
└── _storybook-deploy.yaml   → Workers 本番配信・Access 検証
```

### `_storybook-test.yaml`

[_storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-test.yaml) は、同一リポジトリの PR では `--update` で検証し、差分があるときだけ GitHub App 経由で画像を自動 commit・push します。fork PR・`push`・`workflow_dispatch` では差分検知のみ実行します。

- 前提: `OP_SERVICE_ACCOUNT_TOKEN`（`op://nozomiishii-ci/github/APP_ID`・`APP_PRIVATE_KEY`）・`mise.toml`（`node`・`pnpm`・`gh`）・`pnpm test --project storybook`
- 自動 commit の push には `GITHUB_TOKEN` ではなく GitHub App（`nozomiishii-ci`）のトークンを使います。
  - 標準の `GITHUB_TOKEN` では後続 CI が起動せず required チェックが止まるためです。
  - Renovate PR では差分があるときだけ bot commit が積まれ、自動で `automerge` が止まります。

```yaml
storybook-test:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_storybook-test.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `_storybook-preview.yaml`

[_storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-preview.yaml) は、同一リポジトリの PR ごとにビルド・Workers preview 配信・Access 検証を行い、初回のみ preview URL を PR へコメントします。fork PR や `pull_request` 以外のイベントではジョブをスキップします。

- 前提: `OP_SERVICE_ACCOUNT_TOKEN`・`mise.toml`（`node`・`pnpm`・`op`・`jq`・`gh`）・`pnpm storybook:build`・`cf`・`.env.deploy`・`.storybook/cloudflare.config.ts`

```yaml
storybook-preview:
  permissions:
    contents: read
    pull-requests: write
  uses: nozomiishii/config/.github/workflows/_storybook-preview.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `_storybook-deploy.yaml`

[_storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/_storybook-deploy.yaml) は、`main` マージ時にビルド・Workers 本番配信・Access 検証を行います。

- 前提: `OP_SERVICE_ACCOUNT_TOKEN`・`mise.toml`（`node`・`pnpm`・`op`）・`pnpm storybook:build`・`cf`・`.env.deploy`・`.storybook/cloudflare.config.ts`・`verify-url`
- CD で本番アプリと Storybook を同じワークフローから配信するときは、job 単位で `concurrency` group を分けます。
  - Storybook ビルドの完了を本番アプリ配信が待たずに済むようにするためです。Storybook 側は `cancel-in-progress: true` にします。

```yaml
storybook-deploy:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/_storybook-deploy.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    verify-url: https://web-storybook.example.workers.dev/
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### 共通の仕組み

- VRT 処理と共用 Access 検証（`cloudflare-access-verify`）は `.github/actions/` の Composite Action（`uses: $/.github/actions/...`）です。
- preview / deploy の配信手順は各ワークフローへ直書きしています。
- 既定の `runs-on` は `ubuntu-latest`、private リポジトリでは `self-hosted` を渡します。
- その他の reusable workflow は [概要](/ja/docs) を参照してください。

## 見直しのタイミング

- 非 Web リポジトリで依存の重さが問題になったら別パッケージ分割を検討します（[パッケージ設計](/ja/docs/maintenance/package-design)）。
