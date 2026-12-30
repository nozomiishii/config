import { llms, loader, update } from "fumadocs-core/source";
import { defineDocs } from "fumadocs-mdx/macro";
import { i18n } from "@/lib/i18n";

export const SITE_ORIGIN = "https://config.nozomiishii.dev";

interface VirtualMetaEntry {
  locale: "en" | "ja";
  pages: string[];
  path: string;
}

const ROOT_PAGES = [
  "---Introduction---",
  "index",
  "getting-started",
  "package-design",
  "release-operations",
  "---Workflows---",
  "...workflows",
  "---Tools---",
  "...",
];

const WORKFLOW_PAGES = [
  "index",
  "recommended",
  "release-please",
  "cloudflare-preview",
  "...",
  "authoring",
];

const VIRTUAL_META: VirtualMetaEntry[] = [
  {
    locale: "ja",
    pages: ROOT_PAGES,
    path: "meta.json",
  },
  {
    locale: "en",
    pages: ROOT_PAGES,
    path: "meta.json",
  },
  {
    locale: "ja",
    pages: WORKFLOW_PAGES,
    path: "workflows/meta.json",
  },
  {
    locale: "en",
    pages: WORKFLOW_PAGES,
    path: "workflows/meta.json",
  },
];

const docs = defineDocs({
  dir: "../../docs",
  docs: {
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
});

const docsSource = update(docs.toFumadocsSource())
  .files((files) => [
    ...VIRTUAL_META.map(({ locale, pages, path }) => ({
      data: {
        info: { fullPath: path, path },
        pages,
      },
      locale,
      path,
      type: "meta" as const,
    })),
    ...files,
  ])
  .build();

export const docsClient = docs.client();

export const source = loader(docsSource, {
  baseUrl: "/docs",
  i18n,
  pageTree: {
    transformers: [
      {
        root(node) {
          const toolsIndex = node.children.findIndex(
            (child) => child.type === "separator" && child.name === "Tools",
          );

          if (toolsIndex === -1) {
            return node;
          }

          const sortKey = (child: (typeof node.children)[number]): string => {
            if (child.type === "page") {
              return child.url;
            }

            if (child.type === "folder") {
              return child.index?.url ?? (typeof child.name === "string" ? child.name : "");
            }

            return "";
          };

          return {
            ...node,
            children: [
              ...node.children.slice(0, toolsIndex + 1),
              ...node.children
                .slice(toolsIndex + 1)
                .toSorted((a, b) => sortKey(a).localeCompare(sortKey(b))),
            ],
          };
        },
      },
    ],
  },
});

export const docsLlms = llms(source, {
  renderPage: async (page) =>
    `# ${page.data.title} (${page.url})\n\n${await page.data.getText("processed")}`,
  renderUrl: (item) => `${SITE_ORIGIN}/llms.mdx${item.url}.md`,
});
