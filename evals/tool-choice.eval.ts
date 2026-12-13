import { ExactMatch } from "autoevals";
import { evalite } from "evalite";
import { capyTurn } from "./capy";

evalite("capy tool choice", {
  data: [
    { input: "add buy milk to my tasks", expected: ["add_item"] },
    { input: "what's due today?", expected: ["search_items"] },
    { input: "I renewed my passport", expected: ["complete_item"] },
    { input: "push the electricity bill to saturday", expected: ["update_item"] },
    { input: "move netflix to reminders", expected: ["move_item"] },
    { input: "how many things are in my subscriptions bucket?", expected: ["list_items"] },
    { input: "make a new bucket called Groceries", expected: ["create_bucket"] },
    { input: "turn on telegram for my Reminders bucket", expected: ["get_bucket_settings"] },
    { input: "what was the first thing I added?", expected: ["search_items"] },
    { input: "what's the capital of France?", expected: [] },
  ],
  task: async (input) => (await capyTurn(input)).calls.map((call) => call.name),
  scorers: [ExactMatch],
});
