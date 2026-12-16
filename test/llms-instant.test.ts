import { describe, expect, it, vi } from "vitest";
import { hours, menu, site } from "./fixtures";

const state = vi.hoisted(() => ({ reservations: undefined as unknown }));
vi.mock("@/lib/laudro", () => ({
  getLaudro: () => ({
    site: async () => ({ ...site, reservations: state.reservations }),
    locations: async () => ({ locations: [] }),
    hours: async () => ({ locations: [hours] }),
    menus: async () => ({ menus: [menu] }),
    lunch: async () => ({ location_id: null, week: "2026-W47", days: [] }),
    booking: async () => ({
      mode: "request",
      locations: [
        {
          location_id: "l1",
          mode: "request",
          reservations: state.reservations,
        },
      ],
    }),
  }),
}));
vi.mock("@/lib/site-langs", () => ({
  getSiteLangs: async () => ({ defaultLang: "en" }),
}));
vi.mock("@/lib/env", () => ({ siteUrl: () => "https://example.com" }));

import { GET } from "../src/app/llms.txt/route";

describe("llms.txt", () => {
  it("mentions instant booking when the location takes it", async () => {
    state.reservations = { instant: true, max_party: 8 };
    const text = await (await GET()).text();
    expect(text).toMatch(/confirmed at once/i);
    expect(text).toContain("8");
  });
  it("says nothing of it for a request-only location", async () => {
    state.reservations = undefined;
    const text = await (await GET()).text();
    expect(text).not.toMatch(/confirmed at once/i);
  });
});
