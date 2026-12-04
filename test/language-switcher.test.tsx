// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LanguageSwitcher } from "../src/components/LanguageSwitcher";

afterEach(cleanup);

const hrefs = { et: "/", en: "/en" };

describe("LanguageSwitcher variant", () => {
  it("is the pill by default and segmented on request", () => {
    const a = render(<LanguageSwitcher current="et" hrefs={hrefs} />);
    expect(a.container.querySelector(".laudro-langs--segmented")).toBeNull();
    cleanup();
    const b = render(<LanguageSwitcher current="et" hrefs={hrefs} variant="segmented" />);
    expect(b.container.querySelector(".laudro-langs--segmented")).toBeTruthy();
  });

  it("renders nothing for a one-language site", () => {
    const a = render(<LanguageSwitcher current="en" hrefs={{ en: "/" }} />);
    expect(a.container.querySelector("nav")).toBeNull();
  });
});
