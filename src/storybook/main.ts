import type { InlineConfig } from "vite";
import { msw } from "msw/vite";

/**
Storybook の main.ts 用ベース設定。
*/
export const baseMain = {
  addons: [
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@storybook/addon-vitest",
    "storybook-addon-pseudo-states",
  ],

  core: {
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },

  stories: [
    {
      directory: "../src",
      files: "**/*.stories.tsx",
    },
  ],

  // アプリ本体の vite.config.ts に MSW を混ぜず、Storybook / Vitest 実行時だけ mockServiceWorker.js を配信・出力する。
  // msw-storybook-addon は virtual:msw を使わないため、storybook build でも出力される mode: "worker-only" を指定する。
  viteFinal: (config: InlineConfig): InlineConfig => ({
    ...config,
    plugins: [...(config.plugins ?? []), msw({ mode: "worker-only" })],
  }),
};
