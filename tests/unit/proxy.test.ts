// @vitest-environment node
import { expect, it } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "@/proxy";

const guarded = (url: string) => unstable_doesMiddlewareMatch({ config, url });

it("leaves /api/v1 to its own auth and nothing that only looks like it", () => {
  expect(guarded("/api/v1/sync/pull")).toBe(false);
  expect(guarded("/api/v1/auth/token")).toBe(false);
  expect(guarded("/api/v10/anything")).toBe(true);
});

it("still guards the pages and the web app's own endpoints", () => {
  for (const url of ["/", "/settings", "/api/chat", "/api/events", "/api/account/export"]) {
    expect(guarded(url), url).toBe(true);
  }
});
