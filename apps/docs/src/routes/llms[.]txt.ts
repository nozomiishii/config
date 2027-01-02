import { createFileRoute } from "@tanstack/react-router";
import { docsLlms, SITE_ORIGIN, source } from "../lib/source";

function stripLeadingHeading(markdown: string): string {
  return markdown.replace(/^# [^\n]*\n+/, "").trimEnd();
}

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () => {
        const description =
          source.getPage([], "ja")?.data.description ?? "開発ツールの共有設定パッケージ。";
        const body = [
          "# @nozomiishii/config",
          "",
          `> ${description}`,
          "",
          `- [Full Markdown](${SITE_ORIGIN}/llms-full.txt)`,
          "",
          "## 日本語 (ja)",
          "",
          stripLeadingHeading(docsLlms.index("ja")),
          "",
          "## English (en)",
          "",
          stripLeadingHeading(docsLlms.index("en")),
          "",
        ].join("\n");

        return new Response(body, {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      },
    },
  },
});
