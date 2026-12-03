import { Parser } from "htmlparser2";
import sanitizeHtml from "sanitize-html";

const htmlPrefix = "khupho-rich-html:v1\n";
const legacyPrefix = "khupho-rich-text:v1\n";

type LegacyNode = {
  type: string;
  text?: string;
  attrs?: { level?: unknown; start?: unknown };
  marks?: { type: string; attrs?: { color?: unknown } }[];
  content?: LegacyNode[];
};

const colorValues = [
  /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i,
  /^rgba?\(\s*[\d.,%\s]+\)$/i,
  /^(?:transparent|currentcolor)$/i,
];

const htmlOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "div", "br", "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li", "strong", "b", "em", "i", "u", "ins", "s", "del", "strike", "span",
  ],
  allowedAttributes: { "*": ["style"], ol: ["start"] },
  allowedStyles: {
    "*": {
      color: colorValues,
      "background-color": colorValues,
      "font-size": [/^\d{1,3}(?:\.\d{1,2})?(?:px|pt|em|rem|%)$/i],
      "text-align": [/^(?:start|end|left|center|right|justify)$/i],
    },
  },
};

const blockTags = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li"]);

const allowedChildren: Record<string, readonly string[]> = {
  doc: ["paragraph", "heading", "bulletList", "orderedList"],
  paragraph: ["text", "hardBreak"],
  heading: ["text", "hardBreak"],
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: ["paragraph", "heading", "bulletList", "orderedList"],
};

function postTextColor(value: unknown): string | undefined {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value)
    ? value
    : undefined;
}

function readNode(value: unknown, allowed: readonly string[], depth: number): LegacyNode | null {
  if (!value || typeof value !== "object" || depth > 80) return null;
  const node = value as LegacyNode;
  const { type } = node;
  if (!type || !allowed.includes(type)) return null;

  if (type === "text") {
    if (typeof node.text !== "string" || node.text.length === 0) return null;
    const marks: NonNullable<LegacyNode["marks"]> = [];
    for (const mark of Array.isArray(node.marks) ? node.marks : []) {
      if (["bold", "italic", "underline", "strike"].includes(mark?.type)) {
        marks.push({ type: mark.type });
      } else if (mark?.type === "textStyle") {
        const color = postTextColor(mark.attrs?.color);
        if (color) marks.push({ type: "textStyle", attrs: { color } });
      }
    }
    return { type, text: node.text, marks };
  }
  if (type === "hardBreak") return { type };

  const content = [];
  for (const item of Array.isArray(node.content) ? node.content : []) {
    const child = readNode(item, allowedChildren[type], depth + 1);
    if (!child) return null;
    content.push(child);
  }
  if (type === "heading") {
    return { type, attrs: { level: node.attrs?.level === 3 ? 3 : 2 }, content };
  }
  if (type === "orderedList") {
    const start = node.attrs?.start;
    return { type, attrs: { start: typeof start === "number" && Number.isSafeInteger(start) && start > 0 ? start : 1 }, content };
  }
  return { type, content };
}

function readLegacyPost(content: string): LegacyNode | null {
  if (!content.startsWith(legacyPrefix)) return null;
  try {
    return readNode(JSON.parse(content.slice(legacyPrefix.length)), ["doc"], 0);
  } catch {
    return null;
  }
}

function escapeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function legacyNodeHtml(node: LegacyNode): string {
  if (node.type === "text") {
    let text = escapeText(node.text ?? "");
    for (const mark of node.marks ?? []) {
      switch (mark.type) {
        case "bold": text = `<strong>${text}</strong>`; break;
        case "italic": text = `<em>${text}</em>`; break;
        case "underline": text = `<u>${text}</u>`; break;
        case "strike": text = `<s>${text}</s>`; break;
        case "textStyle": {
          const color = postTextColor(mark.attrs?.color);
          if (color) text = `<span style="color:${color}">${text}</span>`;
          break;
        }
      }
    }
    return text;
  }

  const children = node.content?.map(legacyNodeHtml).join("") ?? "";
  switch (node.type) {
    case "hardBreak": return "<br>";
    case "paragraph": return `<p>${children || "<br>"}</p>`;
    case "heading": {
      const tag = node.attrs?.level === 3 ? "h3" : "h2";
      return `<${tag}>${children}</${tag}>`;
    }
    case "bulletList": return `<ul>${children}</ul>`;
    case "orderedList": return `<ol start="${node.attrs?.start ?? 1}">${children}</ol>`;
    case "listItem": return `<li>${children}</li>`;
    default: return children;
  }
}

function htmlText(html: string): string {
  const parts: string[] = [];
  const parser = new Parser({
    onopentag(name) {
      if (name === "br" || blockTags.has(name)) parts.push(" ");
    },
    ontext(text) {
      parts.push(text);
    },
    onclosetag(name) {
      if (blockTags.has(name)) parts.push(" ");
    },
  });
  parser.end(html);
  return parts.join("");
}

export function formattedPostHtml(content: string): string | null {
  if (content.startsWith(htmlPrefix)) {
    return sanitizeHtml(content.slice(htmlPrefix.length), htmlOptions);
  }
  const legacy = readLegacyPost(content);
  return legacy ? legacyNodeHtml(legacy) : null;
}

export function postEditorHtml(content: string): string {
  const html = formattedPostHtml(content);
  if (html !== null) return html;
  return content ? `<p>${escapeText(content).replace(/\r\n?|\n/g, "<br>")}</p>` : "";
}

export function postContentFromHtml(value: string): string {
  const html = sanitizeHtml(value, htmlOptions);
  return htmlText(html).trim() ? htmlPrefix + html : "";
}

export function postContentText(content: string): string {
  const html = formattedPostHtml(content);
  return html === null ? content : htmlText(html);
}

export function postExcerpt(content: string, maxLength: number): string {
  const clean = postContentText(content).trim().replace(/\s+/g, " ");
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength).trimEnd() + "…";
}
