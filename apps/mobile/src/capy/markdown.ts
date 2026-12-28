export type Inline = { text: string; strong?: true; link?: string };

export type Block =
  | { kind: "text" | "heading"; inlines: Inline[] }
  | { kind: "item"; mark: string; depth: number; inlines: Inline[] };

// Stands in for an item's address that came without a name
const OPEN_ITEM = "open it";
const INLINE =
  /\\([\\`*_{}[\]()#+\-.!|~>])|\*\*(.+?)\*\*|\[((?:\\.|[^\]\\])+)\]\((?:<([^>\n]+)>|([^)\s]+))\)|<?(https?:\/\/[^\s<>()]+#item-[\da-f-]+)>?|`([^`]+)`|\*([^*\s](?:[^*]*[^*\s])?)\*/g;
const LIST_LINE = /^(\s*)(?:[-*+]|(\d+)[.)])\s+(?:\[([ xX])\]\s+)?(.+)$/;
const HEADING = /^#{1,6}\s+(.+?)\s*#*$/;
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const FENCE = /^\s*```/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;

// Words that look the same are one piece
function joined(inlines: Inline[]): Inline[] {
  const pieces: Inline[] = [];
  for (const inline of inlines) {
    const last = pieces.at(-1);
    if (last && last.strong === inline.strong && last.link === inline.link) {
      last.text += inline.text;
    } else pieces.push({ ...inline });
  }
  return pieces;
}

export function parseInlines(text: string): Inline[] {
  const inlines: Inline[] = [];
  let from = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > from) inlines.push({ text: text.slice(from, match.index) });
    const [whole, escaped, strong, label, framed, bare, item, code, soft] = match;
    if (escaped) inlines.push({ text: escaped });
    else if (strong)
      inlines.push(...parseInlines(strong).map((part) => ({ ...part, strong: true as const })));
    else if (item) inlines.push({ text: OPEN_ITEM, link: item });
    else if (label) {
      const link = framed ?? bare;
      inlines.push(...parseInlines(label).map((part) => ({ ...part, link })));
    } else if (code) inlines.push({ text: code });
    else if (soft) inlines.push(...parseInlines(soft));
    from = match.index + whole.length;
  }
  if (from < text.length) inlines.push({ text: text.slice(from) });
  return joined(inlines);
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim())
    .filter((cell) => cell !== "")
    .join(" · ");

// The part of markdown capy writes. A table from the web's chat becomes a list, one line per row
export function parseMarkdown(markdown: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let fenced = false;

  function endParagraph() {
    if (paragraph.length > 0) {
      blocks.push({ kind: "text", inlines: parseInlines(paragraph.join("\n")) });
    }
    paragraph = [];
  }
  function add(block: Block) {
    endParagraph();
    blocks.push(block);
  }

  const lines = markdown.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (FENCE.test(line)) {
      endParagraph();
      fenced = !fenced;
      return;
    }
    if (fenced) return add({ kind: "text", inlines: [{ text: line }] });
    if (line.trim() === "" || RULE.test(line)) return endParagraph();
    if (line.trim().startsWith("|")) {
      if (TABLE_RULE.test(line)) return;
      const heads = TABLE_RULE.test(lines[index + 1] ?? "");
      const inlines = parseInlines(cells(line));
      return add(
        heads ? { kind: "heading", inlines } : { kind: "item", mark: "•", depth: 0, inlines }
      );
    }
    const heading = HEADING.exec(line);
    if (heading) return add({ kind: "heading", inlines: parseInlines(heading[1]) });
    const item = LIST_LINE.exec(line);
    if (item) {
      const [, indent, number, ticked, text] = item;
      const mark = ticked ? (ticked === " " ? "○" : "✓") : number ? `${number}.` : "•";
      return add({
        kind: "item",
        mark,
        depth: indent.length >= 2 ? 1 : 0,
        inlines: parseInlines(text),
      });
    }
    paragraph.push(line.replace(/^\s*>\s?/, "").trimEnd());
  });
  endParagraph();
  return blocks;
}

// What is said about the item a list line starts with: "— today" is "today"
export function aboutItem(inlines: Inline[]): string {
  return inlines
    .map(({ text }) => text)
    .join("")
    .replace(/^[\s,:;·–—-]+/, "")
    .trim();
}
