import { describe, expect, it } from "vitest";
import {
  findHashToken,
  hashOptions,
  hashTimeValue,
  stripOptions,
  type HashContext,
  type HashDetail,
} from "@/lib/items/hash-token";

describe("findHashToken", () => {
  it("finds a # at the end of the words typed so far", () => {
    expect(findHashToken("pay bill #tom", 13)).toEqual({ start: 9, end: 13, query: "tom" });
    expect(findHashToken("#", 1)).toEqual({ start: 0, end: 1, query: "" });
    expect(findHashToken("#6pm pay bill", 4)).toEqual({ start: 0, end: 4, query: "6pm" });
  });

  it("only looks at the text before the cursor", () => {
    expect(findHashToken("pay #am bill", 7)).toEqual({ start: 4, end: 7, query: "am" });
    expect(findHashToken("pay #am bill", 12)).toBeNull();
  });

  it("ignores a # inside a word", () => {
    expect(findHashToken("room a#2", 8)).toBeNull();
    expect(findHashToken("c#", 2)).toBeNull();
  });

  it("is over once a space follows the token, so '#1 priority' stays text", () => {
    expect(findHashToken("#1 priority", 11)).toBeNull();
    expect(findHashToken("buy milk #tom ", 14)).toBeNull();
  });

  it("stays literal while an IME is composing", () => {
    expect(findHashToken("buy #to", 7, true)).toBeNull();
  });
});

const details: HashDetail[] = [
  { id: "repeat", name: "repeat", required: false, set: false },
  { id: "field:amount", name: "amount", required: true, set: false },
  { id: "field:category", name: "category", required: true, set: true },
];

const at = (hour: number, minute = 0) => new Date(2031, 2, 7, hour, minute);

function context(now: Date, date = "2031-03-07"): HashContext {
  return { now, date, details };
}

const timeLabels = (ctx: HashContext) =>
  hashOptions("", ctx).flatMap((option) => (option.kind === "time" ? [option.label] : []));

const labels = (query: string, ctx: HashContext) =>
  hashOptions(query, ctx).map((option) => ("label" in option ? option.label : option.name));

describe("hashOptions", () => {
  it("lists days, times, then the details for a bare #", () => {
    expect(labels("", context(at(8)))).toEqual([
      "today",
      "tomorrow",
      "weekend",
      "9 am",
      "noon",
      "3 pm",
      "6 pm",
      "repeat",
      "amount",
      "category",
    ]);
  });

  it("resolves the days on the local calendar", () => {
    expect(hashOptions("", context(at(8))).slice(0, 3)).toEqual([
      { kind: "when", label: "today", date: "2031-03-07" },
      { kind: "when", label: "tomorrow", date: "2031-03-08" },
      { kind: "when", label: "weekend", date: "2031-03-08" },
    ]);
  });

  it("takes the next saturday for the weekend, never today", () => {
    const saturday = new Date(2031, 2, 8, 8);
    const weekend = hashOptions("wee", context(saturday, "2031-03-08"))[0];
    expect(weekend).toEqual({ kind: "when", label: "weekend", date: "2031-03-15" });
  });

  it("hides times already past while the day is today", () => {
    expect(timeLabels(context(at(13)))).toEqual(["3 pm", "6 pm"]);
    expect(timeLabels(context(at(15)))).toEqual(["6 pm"]);
  });

  it("keeps every time once another day is chosen", () => {
    expect(timeLabels(context(at(20), "2031-03-09"))).toEqual(["9 am", "noon", "3 pm", "6 pm"]);
  });

  it("narrows by the start of the word, ignoring case and spaces", () => {
    expect(labels("TOM", context(at(8)))).toEqual(["tomorrow"]);
    expect(labels("to", context(at(8)))).toEqual(["today", "tomorrow"]);
    expect(labels("3pm", context(at(8)))).toEqual(["3 pm"]);
    expect(labels("cat", context(at(8)))).toEqual(["category"]);
  });

  it("offers weekdays from two letters", () => {
    expect(labels("s", context(at(8)))).toEqual([]);
    expect(hashOptions("fri", context(at(8)))).toEqual([
      { kind: "when", label: "friday", date: "2031-03-14" },
    ]);
    expect(labels("tu", context(at(8)))).toEqual(["tuesday"]);
  });

  it("turns a typed time into an option", () => {
    const ctx = context(at(8), "2031-03-09");
    expect(hashOptions("6pm", ctx)).toEqual([{ kind: "time", label: "6 pm", time: "18:00" }]);
    expect(hashOptions("17:30", ctx)).toEqual([{ kind: "time", label: "5:30 pm", time: "17:30" }]);
    expect(hashOptions("12am", ctx)).toEqual([{ kind: "time", label: "12 am", time: "00:00" }]);
    expect(hashOptions("12pm", ctx)).toEqual([{ kind: "time", label: "12 pm", time: "12:00" }]);
  });

  it("offers both halves of the day for a bare hour, evening first", () => {
    expect(hashOptions("5", context(at(8), "2031-03-09"))).toEqual([
      { kind: "time", label: "5 pm", time: "17:00" },
      { kind: "time", label: "5 am", time: "05:00" },
    ]);
  });

  it("does not repeat a preset time the person typed out", () => {
    const options = hashOptions("9am", context(at(8)));
    expect(options).toEqual([{ kind: "time", label: "9 am", time: "09:00" }]);
  });

  it("rejects times that cannot exist", () => {
    const ctx = context(at(8), "2031-03-09");
    expect(hashOptions("25:00", ctx)).toEqual([]);
    expect(hashOptions("6:75pm", ctx)).toEqual([]);
    expect(hashOptions("13pm", ctx)).toEqual([]);
  });

  it("carries what the editor needs about a detail", () => {
    expect(hashOptions("amo", context(at(8)))).toEqual([
      { kind: "detail", id: "field:amount", name: "amount", required: true, set: false },
    ]);
  });

  it("is empty when nothing matches", () => {
    expect(hashOptions("zzz", context(at(8)))).toEqual([]);
  });
});

describe("hashTimeValue", () => {
  it("reads a 24 hour time as the editor's clock value", () => {
    expect(hashTimeValue("18:00")).toEqual({ hour: "6", min: "00", ampm: "pm" });
    expect(hashTimeValue("00:05")).toEqual({ hour: "12", min: "05", ampm: "am" });
    expect(hashTimeValue("12:30")).toEqual({ hour: "12", min: "30", ampm: "pm" });
  });
});

describe("stripOptions", () => {
  const name = (option: ReturnType<typeof hashOptions>[number]) =>
    "label" in option ? option.label : option.name;
  const strip = (hasDate: boolean, now = at(8)) =>
    stripOptions(hashOptions("", context(now)), hasDate).map(name);

  it("offers required fields, then the days, then the other fields while no day is set", () => {
    expect(strip(false)).toEqual(["amount", "today", "tomorrow", "weekend", "repeat"]);
  });

  it("offers the times instead of the days once a day is set, past times hidden", () => {
    expect(strip(true, at(8))).toEqual(["amount", "9 am", "noon", "3 pm", "6 pm", "repeat"]);
    expect(strip(true, at(13))).toEqual(["amount", "3 pm", "6 pm", "repeat"]);
  });
});
