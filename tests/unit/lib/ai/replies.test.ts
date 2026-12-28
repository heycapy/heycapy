import { expect, it } from "vitest";
import { takeReplies } from "@/lib/ai/replies";

it("takes the replies out of the answer", () => {
  expect(takeReplies("Which bucket?\n<replies>home | work | groceries</replies>")).toEqual({
    text: "Which bucket?",
    replies: ["home", "work", "groceries"],
  });
});

it.each([
  ["no replies", "Done.", { text: "Done.", replies: [] }],
  ["a missing end tag", "Done.\n<replies>undo that", { text: "Done.", replies: ["undo that"] }],
  ["one per line", "Ok <replies>\na\nb\n</replies>", { text: "Ok", replies: ["a", "b"] }],
  ["empty and double ones", "Ok<replies>a||a| b</replies>", { text: "Ok", replies: ["a", "b"] }],
  ["too many", "Ok<replies>a|b|c|d</replies>", { text: "Ok", replies: ["a", "b", "c"] }],
  [
    "one too long for a button",
    `Ok<replies>${"x".repeat(41)}|a</replies>`,
    { text: "Ok", replies: ["a"] },
  ],
  ["text after them", "Ok<replies>a</replies>\nBye", { text: "Ok\nBye", replies: ["a"] }],
  ["nothing but replies", "<replies>a</replies>", { text: "", replies: ["a"] }],
])("copes with %s", (_, answer, taken) => {
  expect(takeReplies(answer)).toEqual(taken);
});
