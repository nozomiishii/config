import type { A11yTypes } from "@storybook/addon-a11y";
import type { DocsTypes } from "@storybook/addon-docs";
import type { PseudoTypes } from "storybook-addon-pseudo-states";
import type { PreviewAddonEntry } from "storybook/internal/csf";
import type { ProjectAnnotations, Renderer } from "storybook/internal/types";
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import MockDate from "mockdate";
import addonMsw from "msw-storybook-addon";
import storybookAddonPseudoStates from "storybook-addon-pseudo-states";

// dist/storybook/preview.d.ts から msw-storybook-addon の import が消えて StoryContext["msw"] の型拡張が失われるのを防ぐ
export type { MswApi } from "msw-storybook-addon";

/**
Storybook の preview.tsx 用ベース設定。
`definePreview({ ...basePreview, ... })` のように展開して利用する。
*/
export const basePreview = {
  addons: [addonA11y(), addonDocs(), addonMsw(), storybookAddonPseudoStates()],

  beforeAll: () => {
    // VRT のスナップショットで日時が揺れないように現在時刻を固定する（UTC/JST で同日かつダミーと一目で分かる基準日）
    MockDate.set("2000-01-01T00:00:00.000Z");

    return () => {
      MockDate.reset();
    };
  },

  parameters: {
    a11y: {
      // テストコードを増やさずに全 story で axe-core の違反をエラーとして検知する
      test: "error",
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    docs: {
      canvas: {
        sourceState: "shown",
      },
      toc: true,
    },
    layout: "fullscreen",
  },
} satisfies ProjectAnnotations<A11yTypes & DocsTypes & PseudoTypes & Renderer & { csf4: true }> & {
  addons: PreviewAddonEntry[];
};
