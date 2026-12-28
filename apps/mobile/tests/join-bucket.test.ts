import { expect, it } from "vitest";
import { joinCall } from "@/buckets/join";

it("sends the code alone, whatever was pasted", () => {
  expect(joinCall("https://heycapy.xyz/join/abcd-2345")).toMatchObject({
    path: "buckets/join",
    method: "POST",
    body: { code: "ABCD2345" },
  });
});
