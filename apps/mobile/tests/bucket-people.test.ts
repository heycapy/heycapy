import { describe, expect, it } from "vitest";
import { inviteText, peopleCalls, timeLeft } from "@/bucket-settings/invites";

const NOW = new Date("2026-03-10T12:00:00Z");
const inHours = (hours: number) => ({ id: 1, expiresAt: new Date(NOW.getTime() + hours * 3.6e6) });

describe("a bucket's people", () => {
  it("are asked for and changed in that bucket", () => {
    const calls = peopleCalls(7);
    expect(calls.invites).toMatchObject({ path: "buckets/7/invites", method: "GET" });
    expect(calls.invite).toMatchObject({ path: "buckets/7/invites", method: "POST" });
    expect(calls.cancel(3)).toMatchObject({ path: "buckets/7/invites/3", method: "DELETE" });
    expect(calls.remove(3)).toMatchObject({ path: "buckets/7/members/3", method: "DELETE" });
    expect(calls.makeOwner(3)).toMatchObject({
      path: "buckets/7/owner",
      method: "PUT",
      body: { userId: 3 },
    });
  });

  it("read what the server says about open invites", () => {
    const { answer } = peopleCalls(7).invites;
    const invites = [{ id: 1, expiresAt: "2026-03-12T12:00:00.000Z" }];
    expect(answer.parse({ invites, membersMax: 5 })).toEqual({
      invites: [inHours(48)],
      membersMax: 5,
    });
  });

  it("are invited with a link to the server's own address, or where the phone found it", () => {
    const phone = "http://192.168.1.5:3000";
    expect(inviteText("home", { code: "ABCD2345", appUrl: "https://capy.test" }, phone)).toBe(
      "Join “home” on heycapy: https://capy.test/join/ABCD2345"
    );
    expect(inviteText("home", { code: "ABCD2345", appUrl: null }, phone)).toContain(
      `${phone}/join/ABCD2345`
    );
  });

  it("see how long an invite still works", () => {
    expect([48, 1.2, 0.1].map((hours) => timeLeft(inHours(hours), NOW))).toEqual([
      "48 hours left",
      "1 hour left",
      "1 hour left",
    ]);
  });
});
