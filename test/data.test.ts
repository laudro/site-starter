import { LaudroApiError } from "@laudrohq/sdk/next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ page: vi.fn(), menus: vi.fn() }));
vi.mock("react", () => ({ cache: <T>(fn: T) => fn }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@laudrohq/site-kit/server", () => ({
  getPreviewAwareClient: (c: unknown) => c,
}));
vi.mock("@/lib/laudro", () => ({
  getLaudro: () => ({
    page: calls.page,
    menus: calls.menus,
    site: async () => ({ default_lang: "et", languages: ["et", "en"] }),
  }),
}));

import { getMenus, getPage } from "@/lib/data";
import { closedCopy, isPausedError } from "@/lib/paused";

const problem = (status: number, detail: string) =>
  new LaudroApiError(status, { type: "x", title: "Forbidden", status, detail });
const paused = () => problem(403, "This restaurant is not taking requests right now");

describe("isPausedError", () => {
  it("matches only the paused 403", () => {
    expect(isPausedError(paused())).toBe(true);
    expect(isPausedError(problem(403, "This site is not active"))).toBe(false);
    expect(isPausedError(problem(404, "not taking requests"))).toBe(false);
    expect(isPausedError(new Error("boom"))).toBe(false);
  });
});

describe("closedCopy", () => {
  it("speaks the page language and shows the reopen date", () => {
    expect(closedCopy("en", "2026-12-01")).toEqual({
      title: "Temporarily closed",
      reopens: "Reopens on 1 December",
    });
    expect(closedCopy("et", null)).toEqual({ title: "Ajutiselt suletud", reopens: null });
    expect(closedCopy("et", "2026-12-01").reopens).toContain("Avame uuesti");
  });
});

describe("data helpers while paused", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends the visitor to the closed page on a paused 403", async () => {
    calls.menus.mockRejectedValue(paused());
    await expect(getMenus("en")).rejects.toThrow("REDIRECT /en/closed");
    calls.page.mockRejectedValue(paused());
    await expect(getPage("about", "et")).rejects.toThrow("REDIRECT /closed");
  });

  it("does not swallow other 403s", async () => {
    const other = problem(403, "This site is not active");
    calls.menus.mockRejectedValue(other);
    await expect(getMenus("en")).rejects.toBe(other);
  });

  it("still turns a missing page into null", async () => {
    calls.page.mockRejectedValue(problem(404, "nope"));
    await expect(getPage("x", "en")).resolves.toBeNull();
  });
});
