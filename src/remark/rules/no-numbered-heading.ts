import type { Root } from "mdast";
import { lintRule } from "unified-lint-rule";
import { visit } from "unist-util-visit";

const NUMBERED_HEADING_REGEX = /^\d+(?:\.\d+)*(?:[.)]\s|[．、])/u;

// 見出し先頭の連番（`## 1. ...` など）を禁止する。順序は配置順で表し、差し替え時の番号ズレを防ぐ。
export const noNumberedHeading = lintRule<Root>(
  {
    origin: "remark-lint:no-numbered-heading",
    url: "https://github.com/nozomiishii/config/blob/main/docs/tools/remark.ja.md#no-numbered-heading",
  },
  (tree, file) => {
    visit(tree, "heading", (node) => {
      const [firstChild] = node.children;

      if (firstChild?.type === "text" && NUMBERED_HEADING_REGEX.test(firstChild.value)) {
        file.message(
          "Unexpected numbered heading; remove the leading number and express order by position",
          node,
        );
      }
    });
  },
);
