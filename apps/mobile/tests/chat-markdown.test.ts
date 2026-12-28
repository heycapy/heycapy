import { describe, expect, it } from "vitest";
import { aboutItem, parseInlines, parseMarkdown } from "@/capy/markdown";

const LINK = "https://app.test/?bucket=1#item-0193f5a0-0000-7000-8000-000000000007";

describe("the words of an answer", () => {
  it("reads bold, links and code, also inside each other", () => {
    expect(parseInlines(`a **b** \`c_d\` *e* [f](${LINK})`)).toEqual([
      { text: "a " },
      { text: "b", strong: true },
      { text: " c_d e " },
      { text: "f", link: LINK },
    ]);
    expect(parseInlines(`**[f](${LINK})**`)).toEqual([{ text: "f", link: LINK, strong: true }]);
  });

  it("reads an address between < and >, as capy often writes it", () => {
    expect(parseInlines(`Boom! [rent](<${LINK}>) is done`)).toEqual([
      { text: "Boom! " },
      { text: "rent", link: LINK },
      { text: " is done" },
    ]);
  });

  it("never shows the address of an item, also without a name", () => {
    for (const written of [LINK, `<${LINK}>`]) {
      expect(parseInlines(`rent: ${written}.`)).toEqual([
        { text: "rent: " },
        { text: "open it", link: LINK },
        { text: "." },
      ]);
    }
  });

  it("leaves what only looks like markdown alone", () => {
    for (const text of ["2 * 3 * 4", "snake_case_name", "[not a link]", "5 ** 2", "a*"]) {
      expect(parseInlines(text)).toEqual([{ text }]);
    }
    expect(parseInlines("\\*as is\\* 1\\. x")).toEqual([{ text: "*as is* 1. x" }]);
  });
});

describe("the lines of an answer", () => {
  it("splits paragraphs, headings and lists", () => {
    const blocks = parseMarkdown(
      "Hi\nthere\n\n## Today\n- one\n  - two\n2. three\n- [x] four\n---\nBye"
    );
    expect(blocks).toEqual([
      { kind: "text", inlines: [{ text: "Hi\nthere" }] },
      { kind: "heading", inlines: [{ text: "Today" }] },
      { kind: "item", mark: "•", depth: 0, inlines: [{ text: "one" }] },
      { kind: "item", mark: "•", depth: 1, inlines: [{ text: "two" }] },
      { kind: "item", mark: "2.", depth: 0, inlines: [{ text: "three" }] },
      { kind: "item", mark: "✓", depth: 0, inlines: [{ text: "four" }] },
      { kind: "text", inlines: [{ text: "Bye" }] },
    ]);
  });

  it("turns a table from the web into a list, with its items still to open", () => {
    const table = `| Item | Cost |\n| --- | ---: |\n| [Netflix](${LINK}) | ₹499 |\n| Gym | |`;
    expect(parseMarkdown(table)).toEqual([
      { kind: "heading", inlines: [{ text: "Item · Cost" }] },
      {
        kind: "item",
        mark: "•",
        depth: 0,
        inlines: [{ text: "Netflix", link: LINK }, { text: " · ₹499" }],
      },
      { kind: "item", mark: "•", depth: 0, inlines: [{ text: "Gym" }] },
    ]);
  });

  it("shows code as it is", () => {
    expect(parseMarkdown("```\n**x**\n```")).toEqual([
      { kind: "text", inlines: [{ text: "**x**" }] },
    ]);
  });
});

it.each([
  [" — today, 6 pm", "today, 6 pm"],
  [", renews **Fri**", "renews Fri"],
  [": ₹499", "₹499"],
  ["", ""],
])("says %j next to an item as %j", (rest, about) => {
  expect(aboutItem(parseInlines(rest))).toBe(about);
});
