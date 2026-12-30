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
  "---Tools---",
  "...tools",
  "---Workflows---",
  "...workflows",
  "---Maintenance---",
  "...maintenance",
];

const MAINTENANCE_PAGES = ["package-design", "workflow-design", "release-operations", "..."];

const SORTED_SECTIONS = new Set(["Tools", "Workflows"]);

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
    pages: MAINTENANCE_PAGES,
    path: "maintenance/meta.json",
  },
  {
    locale: "en",
    pages: MAINTENANCE_PAGES,
    path: "maintenance/meta.json",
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
          const sortKey = (child: (typeof node.children)[number]): string => {
            if (child.type === "page") {
              return child.url;
            }

            if (child.type === "folder") {
              return child.index?.url ?? (typeof child.name === "string" ? child.name : "");
            }

            return "";
          };

          const children: typeof node.children = [];
          let index = 0;

          while (index < node.children.length) {
            const current = node.children[index];

            if (!current) {
              break;
            }

            children.push(current);
            index += 1;

            if (
              current.type !== "separator" ||
              typeof current.name !== "string" ||
              !SORTED_SECTIONS.has(current.name)
            ) {
              continue;
            }

            const start = index;

            while (index < node.children.length && node.children[index]?.type !== "separator") {
              index += 1;
            }

            children.push(
              ...node.children
                .slice(start, index)
                .toSorted((a, b) => sortKey(a).localeCompare(sortKey(b))),
            );
          }

          return {
            ...node,
            children,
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
