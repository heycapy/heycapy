import { expect, it } from "vitest";
import { BUCKET_KINDS } from "@heycapy/core/buckets/new";
import { KIND_HINTS } from "@/buckets/constants";
import { newBucketCall, usualName } from "@/buckets/new-bucket";

it("sends the name without the spaces around it, and the kind", () => {
  expect(newBucketCall({ name: " garden ", kind: "birthdays" })).toMatchObject({
    path: "buckets",
    method: "POST",
    body: { name: "garden", kind: "birthdays" },
  });
});

it("says what every kind does", () => {
  for (const kind of BUCKET_KINDS) expect(KIND_HINTS[kind]).not.toBe("");
});

it("is named after its kind, with a number when that name is taken", () => {
  expect(usualName("birthdays", ["work", "my birthdays"])).toBe("birthdays");
  expect(usualName("birthdays", ["Birthdays "])).toBe("birthdays 2");
  expect(usualName("work", ["work", "work 2", "WORK 3"])).toBe("work 4");
});
