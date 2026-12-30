import { describe, expect, it } from "vitest";
import { sentTitle, withoutSent } from "@/item-form/sent-title";

// What ends up in the title, from what the phone reports after "milk" was added at 1000
function typed(texts: string[], at = 1010, before = "") {
  let sent: Parameters<typeof withoutSent>[2] = sentTitle("milk", 1000);
  let title = before;
  return texts.map((text) => {
    const next = withoutSent(text, title, sent, at);
    ({ sent } = next);
    title = next.text;
    return title;
  });
}

describe("typing on right after adding an item", () => {
  it("takes off the added title while the phone still has it", () => {
    expect(typed(["milkb", "milkbr", "bre", "brea"])).toEqual(["b", "br", "bre", "brea"]);
  });

  it("leaves another item that starts the same", () => {
    expect(typed(["m", "mi", "mil", "milk", "milk 2"])).toEqual([
      "m",
      "mi",
      "mil",
      "milk",
      "milk 2",
    ]);
    expect(typed(["milk powder"], 3000)).toEqual(["milk powder"]);
  });

  it("leaves a title that wasn't added after all", () => {
    expect(typed(["milk 2"], 1010, "milk")).toEqual(["milk 2"]);
  });
});
