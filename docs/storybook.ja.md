---
title: "Storybook・Vitest"
description: "Storybook・Vitest ブラウザ VRT・アクセシビリティ自動検査・MSW のベース設定 subpath、VRT の運用フロー、設計のポイント、同梱 reusable workflow をまとめています。"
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
  - storybook-test.yaml
  - storybook-preview.yaml
  - storybook-deploy.yaml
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
└── pnpm-workspace.yaml  ← publicHoistPattern: ["*storybook*", "msw"]
```

## 基本セットアップ

### `.storybook/main.ts`

同梱アドオン 4 件・`disableTelemetry`・`disableWhatsNewNotifications`・既定の `stories`・`msw/vite`（`mode: "worker-only"`）の `viteFinal` を展開します。

```ts
import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/tanstack-react",
});
```

### `.storybook/preview.tsx`

共通アドオン 4 件（`addon-a11y`・`addon-docs`・`msw-storybook-addon`・`storybook-addon-pseudo-states`）・`MockDate` 固定（`2000-01-01T00:00:00.000Z`）・`a11y.test: "error"`・`controls` / `docs` / `layout` 既定値を展開します。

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

同梱アドオンと `msw` を利用側へ巻き上げて解決するため設定します。

```yaml
publicHoistPattern:
  - "*storybook*"
  - "msw"
```

## VRT の全体の流れ

PR に push されるたびに [storybook-test.yaml](https://github.com/nozomiishii/config/blob/main/.github/workflows/storybook-test.yaml) が `--update` 付きで全 story を実行します。許容閾値（`threshold: 0.2`）を超える見た目変更や新規 story があるときだけ、更新された PNG を PR ブランチへ自動で commit・push します。

```text
PR 作成 / push
└── storybook-test.yaml: Vitest（--update）で全 story を描画・検証
    ├── 描画エラー・play 失敗・A11y 違反あり
    │   └── vitest.setup が撮影をスキップして exit 1（壊れた画像は保存しない）
    └── 全 story 成功
        ├── 基準画像（-screenshots/*.png）に git diff なし（閾値内で一致）
        │   └── 追加 commit なしで完了（Renovate PR はそのまま自動マージ）
        └── git diff あり（見た目変更・新規 story）
            └── nozomiishii-ci[bot] が PNG を自動 commit & push
                └── 後続 CI が差分 0 で完了（Renovate の自動マージは自動停止）
                    └── GitHub の Files changed で Before / After を確認して Merge
```

| ケース | CI 結果 | 通知 | Renovate PR の挙動 | 人間のアクション |
| --- | --- | --- | --- | --- |
| 見た目の変化なし | 成功 | なし | そのまま `automerge` | なし |
| 見た目変更・新規 story あり | PNG 自動 commit 後に成功 | なし | bot commit 検知で `automerge` が自動停止 | GitHub の `Files changed` で画像を確認して問題なければ Merge |
| 描画エラー・`play` 失敗・A11y 違反 | 失敗（`exit 1`） | 失敗通知あり | マージ不可 | Actions ログを確認してコードを修正 |

## 普段の使い方

基準画像の更新は CI に任せ、手元では `Files changed` の確認と必要時のローカル検証だけを行います。

### PR で見た目が変わったとき・新しい story を追加したとき

- そのまま push します。
  - `storybook-test.yaml` が変更・追加された story の基準画像（`src/**/-screenshots/**/*.png`）だけを PR ブランチへ自動 commit・push します。
- GitHub（Web / モバイルアプリ）の `Files changed` タブで、コード差分とあわせて画像の Before / After を見比べます。
  - 意図した変更ならそのままマージし、意図しない崩れならコードを直して push します（次の CI で正しい画像に上書きされます）。
- 続けて手元から push する前に `git pull --rebase` します。
  - 画像差分が出た PR では CI がリモートにコミットを 1 つ積むためです。

### ローカルで実行したいとき

```bash
# Storybook を起動
pnpm storybook:dev

# 全 story のテストと既存基準画像との比較（差分検知）
pnpm test --project storybook

# ローカルで基準画像を更新
pnpm test --project storybook --update
```

- macOS（ローカル）と Linux などの CI ランナーではフォントやスクロールバー幅・アンチエイリアスが異なる場合があります。普段はローカルで `--update` せず、push して CI ランナーの画像で自動更新する運用で問題ありません。

### story を削除・リネームしたとき

不要になった古い基準画像（`-screenshots/` 配下の PNG）は自動削除されないため、story の削除・リネーム時に対応する PNG ファイルも一緒に削除します。

## 設計のポイント

### アドオンと依存の分け方

- 共通アドオンは `@nozomiishii/config` の `dependencies` に同梱する
  - `@storybook/addon-a11y`・`@storybook/addon-docs`・`@storybook/addon-vitest`・`storybook-addon-pseudo-states`・`msw-storybook-addon`（+ `msw`）
  - 本体統合済み機能（Controls・Actions・Viewport・Backgrounds・Test）は足しません。
  - `baseMain.viteFinal` に `msw({ mode: "worker-only" })` を組み込むことで、利用側での `msw init` や `mockServiceWorker.js` の配置を不要にしています。
  - 外部トークンが必要な `@storybook/addon-designs` など、個別準備が要るものだけ利用側で入れます。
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

- `baseMain.viteFinal` を利用側で上書きするときは `baseMain.viteFinal(config)` を呼ぶ
  - そのまま上書きすると `msw({ mode: "worker-only" })` が外れて `mockServiceWorker.js` が配信されなくなります。
- 配列を差し替えるときは `mergeConfig` を使わない
  - `mergeConfig` は配列を結合するため、`test.browser.instances` の置き換えはオブジェクト展開で書きます。
- `basePreview` の `satisfies` には `Renderer & { csf4: true }` を含める
  - Storybook 11 では `TRenderer["csf4"] extends true` が無いと `layout`・`a11y.test`・`docs.toc`・`docs.canvas.sourceState` が `string` / `boolean` へ広がり型エラーになります。

### A11y と VRT の既定値・運用設計

- `a11y.test` の既定値は `"error"`（全 story で `axe-core` 違反を自動検知）

```tsx
// 例外的に許容したい story だけ上書き
export const Legacy = meta.story({
  parameters: { a11y: { test: "todo" } },
});
```

- `test.api.allowWrite: true` を明示する
  - `@storybook/addon-vitest` 11.1 以降は既定が `false` のため、無いと Vitest 5 で基準画像を保存できません。
- `toMatchScreenshot --update` は先に `threshold: 0.2` で既存画像と比較し、一致した PNG は書き換えない
  - 見た目が変わっていない story で不要なノイズ差分が出ません。
- `@nozomiishii/config/storybook/vitest.setup` は `context.task.result?.state === "fail"` のとき撮影せず抜ける
  - 描画クラッシュ・`play` 失敗・A11y 違反で壊れた DOM が基準画像として保存されるのを防ぎ、CI を確実に落とします。
- 基準画像は `-screenshots/` に置く（先頭 `-` で TanStack Router のルート認識から自動除外）

```text
src/routes/
├── button.stories.tsx
└── -screenshots/
    └── button.Primary.png
```

- 画像コミットの push には標準の `GITHUB_TOKEN` ではなく、1Password から読み込んだ GitHub App（`nozomiishii-ci`）のトークンを使う
  - 標準トークンでは後続の `pull_request` ワークフローが起動せず required チェックが未実行のまま止まるためです。後続 CI は 1 周だけ走り、2 周目は `git diff` が空になることで自動停止します。
  - Renovate の依存更新 PR では、見た目が変わらないときは追加コミットを出さず `automerge` がそのまま通り、変わったときだけ `nozomiishii-ci[bot]` のコミットを検知して `automerge` が自動停止します。
- CD で本番アプリと Storybook を同じワークフローから配信するときは、job 単位で `concurrency` group を分ける
  - 前の run の Storybook ビルド完了を次の本番アプリ配信が待たずに済むようにするためです（Storybook 側は `cancel-in-progress: true` で最新に差し替えます）。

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
