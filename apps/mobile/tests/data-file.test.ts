import { beforeEach, expect, it, vi } from "vitest";
import { shareData } from "@/settings/data-file";

const files = vi.hoisted(() => new Map<string, string>());
const share = vi.hoisted(() => vi.fn());

vi.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache" },
  File: class {
    uri: string;
    constructor(folder: string, name: string) {
      this.uri = `${folder}/${name}`;
    }
    get exists() {
      return files.has(this.uri);
    }
    create = () => void files.set(this.uri, "");
    write = (text: string) => void files.set(this.uri, text);
    delete = () => void files.delete(this.uri);
  },
}));
vi.mock("react-native", () => ({ Share: { share } }));

const NOW = new Date("2026-12-30T06:30:00.000Z");
const uri = "file:///cache/heycapy-export-2026-12-30.json";
beforeEach(() => files.clear());

it("hands the share menu a file named by the day, and leaves none behind", async () => {
  let shared: string | undefined;
  share.mockImplementation(async ({ url }: { url: string }) => void (shared = files.get(url)));
  await shareData({ buckets: [] }, NOW);
  expect(share).toHaveBeenCalledWith({ url: uri });
  expect(JSON.parse(shared ?? "")).toEqual({ buckets: [] });
  expect(files.size).toBe(0);
});

it("leaves none behind when sharing fails either", async () => {
  share.mockRejectedValue(new Error("no share menu"));
  await expect(shareData({}, NOW)).rejects.toThrow("no share menu");
  expect(files.size).toBe(0);
});
