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

  // msw init や mockServiceWorker.js の手動配置を不要にするため、MSW の Vite プラグインで配信・出力する
  viteFinal: <T extends { plugins?: unknown[] }>(config: T): T => ({
    ...config,
    plugins: [...(config.plugins ?? []), msw({ mode: "worker-only" })],
  }),
};
