import { JSONDiff } from "autoevals";
import { evalite } from "evalite";
import { capyTurn, type CapyCall } from "./capy";
import { BUCKET, ITEM } from "./fixtures";

// A case pins only the arguments it is about, a model may add a reminder or notes it doesn't care about
function onlyExpectedArgs(output: CapyCall[], expected: CapyCall[]): CapyCall[] {
  return output.map((call, i) => {
    const keys = Object.keys(expected[i]?.args ?? {});
    return {
      name: call.name,
      args: Object.fromEntries(keys.map((k) => [k, call.args[k] ?? null])),
    };
  });
}

evalite<string, CapyCall[], CapyCall[]>("capy input parsing", {
  data: [
    {
      input: "remind me to call mom tomorrow at 6pm",
      expected: [
        {
          name: "add_item",
          args: { bucket_id: BUCKET.reminders, title: "Call mom", deadline: "2026-10-15T18:00:00" },
        },
      ],
    },
    {
      input: "remind me to submit the form this afternoon",
      expected: [
        {
          name: "add_item",
          args: {
            bucket_id: BUCKET.reminders,
            title: "Submit the form",
            deadline: "2026-10-14T14:00:00",
          },
        },
      ],
    },
    {
      input: "add spotify to subscriptions, it's 119 a month",
      expected: [
        {
          name: "add_item",
          args: {
            bucket_id: BUCKET.subscriptions,
            title: "Spotify",
            properties: { monthly_cost: 119 },
          },
        },
      ],
    },
    {
      input: "add hotstar youtube premium and spotify to subscriptions",
      expected: ["Hotstar", "YouTube Premium", "Spotify"].map((title) => ({
        name: "add_item",
        args: { bucket_id: BUCKET.subscriptions, title },
      })),
    },
    {
      input: "add pay rent to tasks, on the last day of every month at 9am",
      expected: [
        {
          name: "add_item",
          args: {
            bucket_id: BUCKET.tasks,
            title: "Pay rent",
            deadline: "2026-10-31T09:00:00",
            recurring_frequency: "monthly",
            recurring_last_day_of_month: true,
          },
        },
      ],
    },
    {
      input: "gym every mon and thu at 7am, put it in tasks",
      expected: [
        {
          name: "add_item",
          args: {
            bucket_id: BUCKET.tasks,
            title: "Gym",
            deadline: "2026-10-15T07:00:00",
            recurring_frequency: "weekly",
            recurring_weekdays: ["mon", "thu"],
          },
        },
      ],
    },
    {
      input: "Sam should take out the trash friday evening",
      expected: [
        {
          name: "add_item",
          args: {
            bucket_id: BUCKET.family,
            title: "Take out the trash",
            deadline: "2026-10-16T18:00:00",
            assignees: ["Sam"],
          },
        },
      ],
    },
    {
      input: "move my passport renewal to next monday at 9",
      expected: [
        { name: "update_item", args: { item_id: ITEM.passport, deadline: "2026-10-19T09:00:00" } },
      ],
    },
  ],
  task: async (input) => (await capyTurn(input)).calls,
  scorers: [
    {
      name: "Arguments",
      description: "Each call's tool and the arguments the case expects",
      scorer: async ({ output, expected = [] }) =>
        (await JSONDiff({ output: onlyExpectedArgs(output, expected), expected })).score ?? 0,
    },
  ],
});
