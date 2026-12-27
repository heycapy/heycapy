import { describe, expect, it } from "vitest";
import { serverAddress } from "@/server/address";
import { HOSTED_URL } from "@/server/constants";

describe("which server the app talks to", () => {
  it("is the hosted one in a released app, whatever Expo reports", () => {
    expect(serverAddress({ override: undefined, dev: false, expoHost: "192.168.1.17:8081" })).toBe(
      HOSTED_URL
    );
  });

  it("is the computer serving the app while developing", () => {
    expect(serverAddress({ override: undefined, dev: true, expoHost: "192.168.1.17:8081" })).toBe(
      "http://192.168.1.17:3000"
    );
    expect(serverAddress({ override: undefined, dev: true, expoHost: undefined })).toBe(HOSTED_URL);
  });

  it("is the one from the environment when it is set", () => {
    expect(
      serverAddress({ override: "https://my.capy.test/", dev: true, expoHost: "10.0.0.2:8081" })
    ).toBe("https://my.capy.test");
  });
});
