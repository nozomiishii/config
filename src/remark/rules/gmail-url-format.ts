import type { Root } from "mdast";
import { lintRule } from "unified-lint-rule";
import { visit } from "unist-util-visit";

const GMAIL_URL_REGEX = /https?:\/\/mail\.google\.com[^\s<>()[\]"']*/gu;
const GMAIL_ACCOUNT_REGEX = /^https:\/\/mail\.google\.com\/mail\/u\/[^/\s#?@]+@[^/\s#?@]+(#.*)$/u;
const ANGLE_BRACKET_REGEX = /%3[ce]|[<>]/iu;
const RFC822_PREFIX = "#search/Rfc822msgid%3A";
const MESSAGE =
  "Use an email-scoped Gmail URL: `https://mail.google.com/mail/u/<email>#search/Rfc822msgid%3A<urlencoded-message-id>` (strip `<>`) or `https://mail.google.com/mail/u/<email>#inbox`";

function isValidGmailUrl(url: string): boolean {
  const match = GMAIL_ACCOUNT_REGEX.exec(url);

  if (!match) {
    return false;
  }

  const hash = match[1] ?? "";

  if (hash === "#inbox") {
    return true;
  }

  if (!hash.startsWith(RFC822_PREFIX)) {
    return false;
  }

  const messageId = hash.slice(RFC822_PREFIX.length);

  return (
    !ANGLE_BRACKET_REGEX.test(messageId) &&
    !messageId.includes("@") &&
    messageId.includes("%40") &&
    !messageId.startsWith("%40") &&
    !messageId.endsWith("%40")
  );
}

// Gmail リンクの番号指定（/mail/u/0/）や曖昧な検索 URL を禁止し、メールアドレス指定の Rfc822msgid / #inbox 形式を促す。
export const gmailUrlFormat = lintRule<Root>(
  {
    origin: "remark-lint:gmail-url-format",
    url: "https://github.com/nozomiishii/config/blob/main/docs/tools/remark.ja.md#gmail-url-format",
  },
  (tree, file) => {
    visit(tree, "link", (node, _index, parent) => {
      if (node.url.includes("mail.google.com") && !isValidGmailUrl(node.url)) {
        file.message(MESSAGE, node.position ? node : parent);
      }
    });

    visit(tree, "yaml", (node) => {
      for (const [url] of node.value.matchAll(GMAIL_URL_REGEX)) {
        if (!isValidGmailUrl(url)) {
          file.message(MESSAGE, node);
        }
      }
    });
  },
);
