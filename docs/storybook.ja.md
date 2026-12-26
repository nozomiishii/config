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

Storybook・Vitest ブラウザ VRT・アクセシビリティ自動検査の共通ベース設定を `@nozomiishii/config` の subpath として提供します。CI 実行用の reusable workflow も同じリポジトリに同梱しています。

独自ラッパーで隠蔽せず、ESLint や oxfmt と同様に公式 API（`defineMain`・`definePreview`・`mergeConfig`）で展開・上書きして使います。

## 基本セットアップ

利用側リポジトリに配置するファイルごとの設定例です。

### `.storybook/main.ts`

`@nozomiishii/config/storybook/main` の `baseMain` を展開します。同梱アドオン 4 件・`disableTelemetry`・`disableWhatsNewNotifications`・既定の `stories` が含まれます。

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

`@nozomiishii/config/storybook/preview` の `basePreview` を展開します。共通アドオン 3 件・`MockDate` による時刻固定（`2000-01-01T00:00:00.000Z`）・`a11y.test: "error"`・`controls` / `docs` / `layout` 既定値が含まれます。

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

`@nozomiishii/config/storybook/manager` の `baseManagerConfig` と `baseManagerTheme` を使います。`sidebar.showRoots: true` とライトテーマのベースを含み、`brandTitle` や `brandImage` は利用側で指定します。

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

`@nozomiishii/config/storybook/vitest.setup` を 1 行 import します。テスト失敗時の撮影スキップ・撮影前の `blur()`・`toMatchScreenshot` 実行をまとめています。

```ts
import "@nozomiishii/config/storybook/vitest.setup";
```

### `vitest.config.ts`

`@nozomiishii/config/vitest` の `storybookProject` を `mergeConfig` で合成します。`storybookTest`・`test.api.allowWrite: true`・viewport `1920x1200`・`threshold: 0.2`・`-screenshots/` パス解決が含まれます。

```ts
import { storybookProject } from "@nozomiishii/config/vitest";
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

pnpm 環境では同梱アドオンを利用側ワークスペースへ巻き上げて解決するため、`publicHoistPattern` を設定します。

```yaml
publicHoistPattern:
  - "*storybook*"
```

## 設計のポイント

### アドオンと依存の分け方

- 同梱するアドオンは全プロジェクトで副作用なく使える 4 つに絞る
  - `@storybook/addon-a11y`・`@storybook/addon-docs`・`@storybook/addon-vitest`・`storybook-addon-pseudo-states` を `dependencies` に同梱しています。
  - `storybook` 本体に統合済みの機能（Controls・Actions・Viewport・Backgrounds・Test など）は追加しません。
  - `mockServiceWorker.js` が必要な `msw-storybook-addon` や Figma 連携向けの `@storybook/addon-designs` など、個別準備が必要なアドオンは利用側で追加します。
- `@vitest/browser-playwright` は同梱せず利用側の `peerDependencies` に置く
  - `@vitest/browser-playwright` は `vitest` のパッチバージョンまで厳密一致を求めるため、利用側で `vitest` と組にして管理します。
  - `storybookProject({ provider: playwright })` のように利用側から関数を渡すことで、viewport `1920x1200` の設定だけを共通化しています。

### 拡張時の注意点

- `basePreview` の拡張ではネストした `parameters` を展開して上書きする
  - 浅いスプレッドだと `a11y.test: "error"` などの既定値が消えます。

  ```ts
  definePreview({
    ...basePreview,
    parameters: {
      ...basePreview.parameters,
      layout: "centered",
    },
  });
  ```

- `storybookProject` の配列を差し替える場合は `mergeConfig` を使わない
  - `mergeConfig` は配列を結合するため、`test.browser.instances` などを置き換えたい場合はオブジェクトの展開で上書きします。
- `basePreview` の `satisfies` には `Renderer & { csf4: true }` を含める
  - Storybook 11 の `ProjectAnnotations` は `TRenderer["csf4"] extends true` のときだけ `parameters` の型検査とリテラル推論が有効になります。
  - `Renderer` だけだと `layout`・`a11y.test`・`docs.toc`・`docs.canvas.sourceState` が `string` や `boolean` へ広がり、利用側の `definePreview({ ...basePreview })` で型エラーになります。

### A11y と VRT の既定値

- `a11y.test` は既定で `"error"` にする
  - `@storybook/addon-a11y` と `@storybook/addon-vitest` の連携により、個別のテストコードを書かずに全 story で `axe-core` の違反を自動検知します。
  - 例外的に許容したい story だけ `parameters: { a11y: { test: "todo" } }` で個別に上書きします。
- `storybookProject` で `test.api.allowWrite: true` を明示する
  - `@storybook/addon-vitest` 11.1 以降は既定で `allowWrite` を `false` に上書きするため、明示しないと Vitest 5 の `toMatchScreenshot` で基準画像を保存できません。
- 基準画像の保存先ディレクトリ名は `-screenshots/` にする
  - 先頭に `-` を付けることで、`src/routes/` 配下に story を置いても TanStack Router のルート認識から自動除外されます。

## 同梱する reusable workflow

VRT と Cloudflare Workers への Storybook 配信ワークフローも `.github/workflows/` に同梱しています。

### `storybook-test.yaml`

[storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) は Vitest で全 story の VRT・A11y を検証します。同一リポジトリの PR では `--update` で画像を更新して GitHub App で自動 commit・push し、fork PR・`push`・`workflow_dispatch` では差分検知のみ実行します。

- 主な前提
  - `OP_SERVICE_ACCOUNT_TOKEN`（`op://nozomiishii-ci/github/APP_ID`・`APP_PRIVATE_KEY`）
  - `mise.toml` に `node`・`pnpm`・`gh`
  - `pnpm test --project storybook`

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

[storybook-preview.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-preview.yaml) は `pull_request` ごとに Storybook をビルドして Cloudflare Workers preview へ配信し、Access 保護検証のうえ PR へ URL をコメントします。

- 主な前提
  - `OP_SERVICE_ACCOUNT_TOKEN`
  - `mise.toml` に `node`・`pnpm`・`op`・`jq`・`gh`
  - `pnpm storybook:build`・`cf`・`.env.deploy`・`.storybook/cloudflare.config.ts`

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

[storybook-deploy.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-deploy.yaml) は `main` マージ時に Storybook をビルドして Cloudflare Workers 本番へ配信し、Access 保護検証を実行します。

- 主な前提
  - `OP_SERVICE_ACCOUNT_TOKEN`
  - `mise.toml` に `node`・`pnpm`・`op`
  - `pnpm storybook:build`・`cf`・`.env.deploy`・`.storybook/cloudflare.config.ts`・`verify-url`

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

- `storybook-test.yaml` の VRT 処理と複数箇所で共用する Access 検証（`cloudflare-access-verify`）は `.github/actions/` 配下の Composite Action へ切り出し、`uses: $/.github/actions/...`（self-repository syntax）で参照しています。
- `storybook-preview.yaml`・`storybook-deploy.yaml` のデプロイ手順は各ワークフローへ直書きしています。
- 既定の `runs-on` は `ubuntu-latest` です。private リポジトリでは `with: { runs-on: self-hosted }` を渡します。

## 見直しのタイミング

- 各リポジトリでの運用が安定したら、`.github/workflows/storybook-{test,preview,deploy}.yaml` と対応する `.github/actions/` を [nozomiishii/workflows](https://github.com/nozomiishii/workflows) へ切り出し、リリース周期を `@nozomiishii/config` から分離します。
- Storybook 系の依存増加が非 Web リポジトリで問題になったときは、別パッケージへの分割を検討します（[パッケージ設計](/ja/docs/package-design)）。
