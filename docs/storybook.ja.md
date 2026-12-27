---
title: "Storybook・Vitest"
description: "Storybook・Vitest ブラウザ VRT・アクセシビリティ自動検査のベース設定 subpath、設計のポイント、同梱 reusable workflow をまとめています。"
tags:
  - storybook
  - vitest
  - vrt
  - a11y
  - github-actions
aliases:
  - Storybook と VRT の設定
  - baseMain
  - basePreview
  - storybookProject
  - storybook-test.yaml
  - storybook-preview.yaml
  - storybook-deploy.yaml
---

Storybook・Vitest ブラウザ VRT・A11y 自動検査の共通設定を subpath で提供します。公式 API（`defineMain`・`definePreview`・`mergeConfig`）でそのまま展開して使います。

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

同梱アドオン 4 件・`disableTelemetry`・`disableWhatsNewNotifications`・既定の `stories` を展開します。

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

共通アドオン 3 件・`MockDate` 固定（`2000-01-01T00:00:00.000Z`）・`a11y.test: "error"`・`controls` / `docs` / `layout` 既定値を展開します。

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

`storybookTest`・`allowWrite: true`・viewport `1920x1200`・`threshold: 0.2`・`-screenshots/` 保存を合成します。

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

同梱アドオンを利用側へ巻き上げて解決するため設定します。

```yaml
publicHoistPattern:
  - "*storybook*"
```

## 設計のポイント

### アドオンと依存の分け方

- 同梱アドオンは副作用のない 4 件だけ（`dependencies`）
  - `@storybook/addon-a11y`・`@storybook/addon-docs`・`@storybook/addon-vitest`・`storybook-addon-pseudo-states`
  - 本体統合済み機能（Controls・Actions・Viewport・Backgrounds・Test）は足しません。
  - `mockServiceWorker.js` が必要な `msw-storybook-addon` や Figma 連携向けの `@storybook/addon-designs` など、個別準備が要るものは利用側で入れます。
- `@vitest/browser-playwright` は利用側の `peerDependencies`
  - `vitest` のパッチ版まで厳密一致が必要なため、利用側で `provider: playwright` を渡して組管理します。

### 拡張時の注意点

- `basePreview` はネストした `parameters` を展開して上書きする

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

- 配列を差し替えるときは `mergeConfig` を使わない
  - `mergeConfig` は配列を結合するため、`test.browser.instances` の置き換えはオブジェクト展開で書きます。
- `basePreview` の `satisfies` には `Renderer & { csf4: true }` を含める
  - Storybook 11 では `TRenderer["csf4"] extends true` が無いと `layout`・`a11y.test`・`docs.toc`・`docs.canvas.sourceState` が `string` / `boolean` へ広がり型エラーになります。

### A11y と VRT の既定値

- `a11y.test` の既定値は `"error"`（全 story で `axe-core` 違反を自動検知）

```tsx
// 例外的に許容したい story だけ上書き
export const Legacy = meta.story({
  parameters: { a11y: { test: "todo" } },
});
```

- `test.api.allowWrite: true` を明示する
  - `@storybook/addon-vitest` 11.1 以降は既定が `false` のため、無いと Vitest 5 で基準画像を保存できません。
- 基準画像は `-screenshots/` に置く（先頭 `-` で TanStack Router のルート認識から自動除外）

```text
src/routes/
├── button.stories.tsx
└── -screenshots/
    └── button.Primary.png
```

## 同梱する reusable workflow

```text
PR 作成 / 更新
├── storybook-test.yaml     → VRT・A11y 検証（同一 repo PR は画像更新を自動 commit）
└── storybook-preview.yaml  → Workers preview 配信・Access 検証・URL コメント

main マージ
└── storybook-deploy.yaml   → Workers 本番配信・Access 検証
```

### `storybook-test.yaml`

[storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) は、同一リポジトリの PR では `--update` で検証し、差分があるときだけ GitHub App 経由で画像を自動 commit・push します。fork PR・`push`・`workflow_dispatch` では差分検知のみ実行します。

- 前提: `OP_SERVICE_ACCOUNT_TOKEN`（`op://nozomiishii-ci/github/APP_ID`・`APP_PRIVATE_KEY`）・`mise.toml`（`node`・`pnpm`・`gh`）・`pnpm test --project storybook`

```yaml
storybook-test:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/storybook-test.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `storybook-preview.yaml`

[storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) は、同一リポジトリの PR ごとにビルド・Workers preview 配信・Access 検証・URL コメントを行います。

- 前提: `OP_SERVICE_ACCOUNT_TOKEN`・`mise.toml`（`node`・`pnpm`・`op`・`jq`・`gh`）・`pnpm storybook:build`・`cf`・`.env.deploy`・`.storybook/cloudflare.config.ts`

```yaml
storybook-preview:
  permissions:
    contents: read
    pull-requests: write
  uses: nozomiishii/config/.github/workflows/storybook-preview.yaml@<sha> # vX.Y.Z
  with:
    working-directory: apps/web
    runs-on: self-hosted
  secrets:
    OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
```

### `storybook-deploy.yaml`

[storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) は、`main` マージ時にビルド・Workers 本番配信・Access 検証を行います。

- 前提: `OP_SERVICE_ACCOUNT_TOKEN`・`mise.toml`（`node`・`pnpm`・`op`）・`pnpm storybook:build`・`cf`・`.env.deploy`・`.storybook/cloudflare.config.ts`・`verify-url`

```yaml
storybook-deploy:
  permissions:
    contents: read
  uses: nozomiishii/config/.github/workflows/storybook-deploy.yaml@<sha> # vX.Y.Z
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

## 見直しのタイミング

- 運用が安定したら `storybook-{test,preview,deploy}.yaml` と関連 `.github/actions/` を [nozomiishii/workflows](https://github.com/nozomiishii/workflows) へ切り出します。
- 非 Web リポジトリで依存の重さが問題になったら別パッケージ分割を検討します（[パッケージ設計](/ja/docs/package-design)）。
