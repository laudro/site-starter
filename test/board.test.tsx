// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToReadableStream } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ALLERGEN_CODES, groupWeeklyDetailed, weeklyPattern } from "@laudrohq/site-kit";
import { AllergenBadges, AllergenLegend } from "../src/components/Allergens";
import { SentNotice } from "../src/components/form-core";
import { BookingWidget } from "../src/components/BookingWidget";
import { CutPhoto } from "../src/components/CutPhoto";
import { EventCard } from "../src/components/EventCard";
import { LanguageSwitcher } from "../src/components/LanguageSwitcher";
import { LunchToday } from "../src/components/LunchToday";
import { MenuList } from "../src/components/MenuList";
import { OpeningHours } from "../src/components/OpeningHours";
import { SectionTabs } from "../src/components/SectionTabs";
import { hours, lunch, menu } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Renders to HTML and waits for every async server component and Suspense boundary. */
async function html(el: React.ReactNode): Promise<string> {
  const stream = await renderToReadableStream(el);
  await stream.allReady;
  // Streaming output splits adjacent text with `<!-- -->`; drop it to read like static markup.
  return (await new Response(stream).text()).replaceAll("<!-- -->", "");
}

describe("html helper", () => {
  it("waits for an async child", async () => {
    async function Child() {
      await new Promise((r) => setTimeout(r, 5));
      return <p>async child output</p>;
    }
    expect(
      await html(
        <div>
          <Child />
        </div>,
      ),
    ).toContain("async child output");
  });
});

describe("SentNotice", () => {
  it("takes focus when it appears and keeps role=status", () => {
    render(<SentNotice text="Sent" again="Again" onAgain={() => {}} />);
    const notice = screen.getByRole("status");
    expect(notice.getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement).toBe(notice);
  });
});

describe("styles", () => {
  const css = readFileSync(resolve(process.cwd(), "src/components/styles.css"), "utf8");
  it("uses board values as --rb defaults and imports no shared UI package", () => {
    expect(css).toContain("--laudro-color-accent: #013d6f");
    expect(css).toContain("--laudro-color-night: #011638");
    expect(css).toContain("--laudro-cut-lg: 32px");
    expect(css).toContain("--laudro-cut-sm: 20px");
    expect(css).not.toMatch(/@laudro\/ui/);
  });
});

describe("allergen letters", () => {
  const items = menu.sections[0]?.items ?? [];
  const allergens = items[0]?.allergens ?? [];
  it("shows a letter with the name as title", () => {
    render(<AllergenBadges allergens={allergens} lang="et" />);
    const abbr = screen.getByTitle("kala");
    expect(abbr.tagName).toBe("ABBR");
    expect(abbr.textContent).toBe("K");
  });
  it("lists each allergen once in the legend", () => {
    const { container } = render(
      <AllergenLegend allergens={[...allergens, ...allergens]} lang="et" />,
    );
    expect(container.querySelectorAll(".laudro-legend__item").length).toBe(2);
    expect(container.textContent).toContain("kala");
  });
});

describe("allergen codes", () => {
  it("are unique for all 14 allergens and follow the board legend", () => {
    const values = Object.values(ALLERGEN_CODES);
    expect(values.length).toBe(14);
    expect(new Set(values).size).toBe(14);
    expect(ALLERGEN_CODES).toMatchObject({ gluten: "G", milk: "L", eggs: "M", nuts: "P" });
  });
  it("accepts a codes override", () => {
    render(
      <AllergenBadges
        allergens={[{ code: "fish", name: "kala", icon: null, state: "contains" }]}
        lang="et"
        codes={{ fish: "X" }}
      />,
    );
    expect(screen.getByTitle("kala").textContent).toBe("X");
  });
});

describe("MenuList tabs", () => {
  const two = {
    ...menu,
    sections: [...menu.sections, { ...menu.sections[0]!, id: "x", name: "Magus" }],
  };
  it("switches the section with click and arrow keys", () => {
    render(
      <MenuList
        menus={[two]}
        lang="et"
        tabs={SectionTabs}
        legend
        allergenStyle="letters"
        note="Hinnad"
      />,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs.length).toBe(2);
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true");
    expect(screen.getAllByText("Hinnad")).toHaveLength(2);
    fireEvent.keyDown(tabs[0]!, { key: "ArrowRight" });
    expect(screen.getAllByRole("tab")[1]?.getAttribute("aria-selected")).toBe("true");
    fireEvent.click(tabs[0]!);
    expect(screen.getAllByRole("tab")[0]?.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel")).toBeTruthy();
  });
  it("marks sold out with a pill and strikes the price", () => {
    const { container } = render(<MenuList menus={[menu]} lang="et" allergenStyle="letters" />);
    expect(container.querySelector(".laudro-pill--neutral")).toBeTruthy();
    expect(container.querySelector(".laudro-menu__item[data-sold-out='true']")).toBeTruthy();
  });
});

describe("LunchToday card", () => {
  it("has the cut tag and a today pill", () => {
    const { container } = render(<LunchToday lunch={lunch} lang="et" today={lunch.date} />);
    expect(container.querySelector(".laudro-cut-tag")?.textContent).toBe("Päevapakkumine");
    expect(container.querySelector(".laudro-pill--info")).toBeTruthy();
    expect(screen.getByText("Hernesupp")).toBeTruthy();
  });
  it("shows the dashed empty state with a hint", () => {
    const { container } = render(
      <LunchToday lunch={{ ...lunch, offer: null }} lang="et" emptyHint="Tuleb kell 10:00." />,
    );
    expect(container.querySelector(".laudro-lunch--empty")).toBeTruthy();
    expect(screen.getByText("Tuleb kell 10:00.")).toBeTruthy();
  });
});

describe("OpeningHours table", () => {
  it("highlights today's group and mutes closed days", () => {
    const { container } = render(
      <OpeningHours
        hours={hours}
        lang="et"
        today="2026-11-18"
        format="table"
        showStatus
        now={new Date("2026-11-18T10:00:00Z")}
        contact={{ address: "Näite tänav 1", phone: "+372 555 0000", email: "info@example.com" }}
      />,
    );
    const today = container.querySelector(".laudro-hours__row[data-today='true']");
    expect(today?.textContent).toContain("E kuni R");
    expect(today?.textContent).toContain("11:00 kuni 22:00");
    expect(screen.getByText("info@example.com")).toBeTruthy();
    expect(container.querySelector(".laudro-contact__item")).toBeTruthy();
  });
  it("shows the amber closed-days notice from special days", () => {
    const { container } = render(
      <OpeningHours hours={hours} lang="et" today="2026-11-18" format="table" />,
    );
    expect(container.querySelector(".laudro-hours__special")?.textContent).toBe("Suletud: 22.11");
    const en = render(<OpeningHours hours={hours} lang="en" today="2026-11-18" format="table" />);
    expect(en.container.querySelector(".laudro-hours__special")?.textContent).toBe(
      "Closed on 22.11",
    );
  });
  it("groups with day numbers and closed flag", () => {
    const g = groupWeeklyDetailed(weeklyPattern(hours), "et");
    expect(g[0]).toMatchObject({ from: 1, to: 5, closed: false });
  });
});

describe("EventCard", () => {
  it("renders a featured card with date badge, seats and action", () => {
    const { container } = render(
      <EventCard
        lang="et"
        date="2026-11-21"
        title="Džässiõhtu"
        meta="Reede 19:00"
        seatsLeft={12}
        action={<a href="#">Broneeri koht</a>}
        imageAlt="Bänd"
      />,
    );
    expect(container.querySelector(".laudro-event__date")?.textContent?.toLowerCase()).toContain(
      "nov",
    );
    expect(container.querySelector(".laudro-event__date")?.textContent).toContain("21");
    expect(screen.getByText("12 kohta vaba")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Broneeri koht" })).toBeTruthy();
  });
  it("renders the compact sold out row", () => {
    const { container } = render(
      <EventCard
        lang="et"
        date="2026-12-05"
        title="Veinitasting"
        meta="Laupäev 18:00"
        soldOut
        compact
      />,
    );
    expect(container.querySelector(".laudro-event--compact")).toBeTruthy();
    expect(screen.getByText("Välja müüdud")).toBeTruthy();
  });
});

describe("CutPhoto", () => {
  it("cuts one corner with alt text and caption", async () => {
    const out = await html(<CutPhoto alt="Saal" size="large" caption="Foto: Näide" />);
    expect(out).toContain('data-size="large"');
    expect(out).toContain('role="img"');
    expect(out).toContain('aria-label="Saal"');
    expect(out).toContain("Foto: Näide");
  });
  it("uses a real img when src is given", async () => {
    const out = await html(<CutPhoto alt="Kokk" src="/a.jpg" size="small" />);
    expect(out).toContain("<img");
    expect(out).toContain('alt="Kokk"');
  });
});

describe("language switch", () => {
  it("marks the current language and labels the group", () => {
    render(<LanguageSwitcher current="en" hrefs={{ et: "/", en: "/en" }} />);
    expect(screen.getByRole("navigation", { name: "Language" })).toBeTruthy();
    expect(screen.getByText("EN").getAttribute("aria-current")).toBe("true");
    expect(screen.getByText("ET").closest("a")?.getAttribute("href")).toBe("/");
  });
});

describe("BookingWidget", () => {
  const slots = [{ time: "18:00" }, { time: "18:30", full: true }, { time: "19:00" }];
  it("steps party size within limits and picks date and time", () => {
    const { container } = render(
      <BookingWidget lang="et" today="2026-11-18" slots={slots} booking={null} />,
    );
    const more = screen.getByRole("button", { name: "Rohkem inimesi" });
    fireEvent.click(more);
    expect(container.querySelector("output")?.textContent).toBe("3");
    const less = screen.getByRole("button", { name: "Vähem inimesi" });
    fireEvent.click(less);
    fireEvent.click(less);
    fireEvent.click(less);
    expect(container.querySelector("output")?.textContent).toBe("1");
    expect(less.hasAttribute("disabled")).toBe(true);
    const day = screen
      .getAllByRole("button", { pressed: false })
      .find((b) => b.textContent?.includes("19.11"))!;
    fireEvent.click(day);
    expect(day.getAttribute("aria-pressed")).toBe("true");
    const full = screen.getByRole("button", { name: "18:30" });
    expect(full.hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "19:00" }));
    expect(screen.getByRole("button", { name: "19:00" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows errors without posting", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ t: "1.abc" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<BookingWidget lang="et" today="2026-11-18" slots={slots} />);
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await waitFor(() =>
      expect(screen.getAllByText("Palun täida see väli.").length).toBeGreaterThan(0),
    );
  });

  it("says the phone number is too short, other errors stay generic", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ t: "1.abc" }))),
    );
    const { container } = render(<BookingWidget lang="et" today="2026-11-18" slots={slots} />);
    fireEvent.change(container.querySelector('[name="phone"]') as HTMLInputElement, {
      target: { value: "123" },
    });
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await waitFor(() => expect(screen.getByText("Telefoninumber on liiga lühike.")).toBeTruthy());
    expect(screen.getAllByText("Palun täida see väli.").length).toBeGreaterThan(0);
  });

  it("posts and shows the sent state", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const posts: Record<string, unknown>[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/form-token")
          return new Response(JSON.stringify({ t: "1.abc" }), { status: 200 });
        posts.push(JSON.parse(String(init?.body)));
        return new Response(
          JSON.stringify({ id: "a7000000-0000-4000-8000-000000000001", status: "new" }),
          { status: 201 },
        );
      }),
    );
    const onSent = vi.fn();
    const { container } = render(
      <BookingWidget lang="en" today="2026-11-18" slots={slots} onSent={onSent} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "19:00" }));
    const set = (n: string, v: string) =>
      fireEvent.change(container.querySelector(`[name="${n}"]`) as HTMLInputElement, {
        target: { value: v },
      });
    set("name", "Mari Tamm");
    set("phone", "+37255512345");
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await vi.advanceTimersByTimeAsync(4000);
    await waitFor(() => expect(onSent).toHaveBeenCalled());
    expect(posts[0]).toMatchObject({
      date: "2026-11-18",
      time: "19:00",
      party_size: 2,
      name: "Mari Tamm",
    });
    expect(screen.getByRole("status")).toBeTruthy();
    vi.useRealTimers();
  });
});
