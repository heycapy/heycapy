import { beforeEach, describe, expect, it } from "vitest";
import { useUIStore } from "@/store/ui";

const KEY = "heycapy-ui";

describe("a browser session's open place", () => {
  beforeEach(() => sessionStorage.clear());

  it("is fresh when the session saved nothing, so the account's last bucket may open", async () => {
    await useUIStore.persist.rehydrate();
    expect(useUIStore.getState().freshSession).toBe(true);
  });

  it("is kept as it was when the session already had a place", async () => {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({
        state: { activeBucketId: 7, todayOpen: false, focusMode: false },
        version: 0,
      })
    );
    await useUIStore.persist.rehydrate();
    const state = useUIStore.getState();
    expect(state.freshSession).toBe(false);
    expect(state.activeBucketId).toBe(7);
    expect(state.todayOpen).toBe(false);
  });

  it("stops being fresh once the shell has used it", async () => {
    await useUIStore.persist.rehydrate();
    useUIStore.getState().endFreshSession();
    expect(useUIStore.getState().freshSession).toBe(false);
  });
});
