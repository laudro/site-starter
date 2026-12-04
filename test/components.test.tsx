// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookingForm } from "../src/components/BookingForm";
import { LunchToday } from "../src/components/LunchToday";
import { MenuList } from "../src/components/MenuList";
import { OpeningHours } from "../src/components/OpeningHours";
import { PageBlocks } from "../src/components/PageBlocks";
import { hours, lunch, menu } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("server components", () => {
  it("renders the menu with prices, allergens and sold out", () => {
    render(<MenuList menus={[menu]} lang="et" />);
    expect(screen.getByText("Kalasupp")).toBeTruthy();
    expect(screen.getByText(/8,50/)).toBeTruthy();
    expect(screen.getAllByText(/kala/).length).toBeGreaterThan(1);
    expect(screen.getByText(/otsas/)).toBeTruthy();
  });

  describe("menu item tagline and ingredients", () => {
    const withItem = (patch: { tagline?: string | null; ingredients?: string | null }) => {
      const first = menu.sections[0]!.items[0]!;
      return {
        ...menu,
        sections: [{ ...menu.sections[0]!, items: [{ ...first, ...patch }] }],
      };
    };

    it("shows the tagline under the name", () => {
      const { container } = render(
        <MenuList menus={[withItem({ tagline: "Päeva soovitus" })]} lang="et" />,
      );
      const p = container.querySelector("p.laudro-menu__item-tagline");
      expect(p?.textContent).toBe("Päeva soovitus");
    });

    it("shows ingredients in a closed details with a localized label", () => {
      const et = render(<MenuList menus={[withItem({ ingredients: "kala, koor" })]} lang="et" />);
      const d = et.container.querySelector(
        "details.laudro-menu__ingredients",
      ) as HTMLDetailsElement;
      expect(d.open).toBe(false);
      expect(d.querySelector("summary")?.textContent).toBe("Koostisosad");
      expect(d.textContent).toContain("kala, koor");
      cleanup();
      const en = render(<MenuList menus={[withItem({ ingredients: "fish, cream" })]} lang="en" />);
      expect(en.container.querySelector("details summary")?.textContent).toBe("Ingredients");
    });

    it("keeps the allergen list when ingredients exist", () => {
      render(<MenuList menus={[withItem({ ingredients: "kala, koor" })]} lang="et" />);
      expect(screen.getAllByText(/kala/).length).toBeGreaterThan(1);
      expect(screen.getByText(/Allergeenid/)).toBeTruthy();
    });

    it("renders nothing for null tagline and ingredients", () => {
      const { container } = render(<MenuList menus={[menu]} lang="et" />);
      expect(container.querySelector(".laudro-menu__item-tagline")).toBeNull();
      expect(container.querySelector("details")).toBeNull();
    });
  });

  it("renders hours and lunch", () => {
    render(<OpeningHours hours={hours} lang="en" today="2026-11-16" />);
    expect(screen.getByText("Opening hours")).toBeTruthy();
    render(<LunchToday lunch={lunch} lang="et" />);
    expect(screen.getByText("Hernesupp")).toBeTruthy();
  });

  describe("OpeningHours live status and special days", () => {
    const base = hours.days[0]!;
    const long = {
      ...hours,
      days: Array.from({ length: 45 }, (_, i) => {
        const date = new Date(Date.UTC(2026, 10, 16 + i)).toISOString().slice(0, 10);
        const wd = ((i + 0) % 7) + 1;
        const special = i === 5 || i === 40;
        return {
          ...base,
          date,
          weekday: wd,
          open: special
            ? { closed: true, intervals: [], special: true, note: `Note ${i}` }
            : {
                ...base.open!,
                intervals: [
                  {
                    opens: "11:00",
                    closes: "22:00",
                    opens_at: `${date}T11:00:00+02:00`,
                    closes_at: `${date}T22:00:00+02:00`,
                  },
                ],
              },
          kitchen: null,
        };
      }),
    };

    it("shows the live status for open, not for kitchen", () => {
      const open = render(<OpeningHours hours={long} lang="en" today="2026-11-16" />);
      expect(open.container.querySelector(".laudro-open")).toBeTruthy();
      cleanup();
      const kitchen = render(
        <OpeningHours hours={long} lang="en" today="2026-11-16" kind="kitchen" />,
      );
      expect(kitchen.container.querySelector(".laudro-open")).toBeNull();
    });

    it("lists special days only in the next 30 days under the heading", () => {
      const { container } = render(<OpeningHours hours={long} lang="en" today="2026-11-16" />);
      const rows = container.querySelectorAll(".laudro-hours__list--special .laudro-hours__row");
      expect(rows.length).toBe(1);
      expect(rows[0]?.textContent).toContain("Note 5");
      expect(container.textContent).not.toContain("Note 40");
      expect(screen.getByText("Special days in the next 30 days")).toBeTruthy();
    });

    it("groups the weekly rows", () => {
      const { container } = render(<OpeningHours hours={hours} lang="en" today="2026-11-16" />);
      const rows = container.querySelectorAll(
        ".laudro-hours__list:not(.laudro-hours__list--special) .laudro-hours__row",
      );
      expect(rows[0]?.textContent).toContain("Mon");
      expect(rows[0]?.textContent).toContain("Fri");
      expect(rows.length).toBeLessThan(5);
    });
  });

  it("drops unsafe links and unknown blocks", () => {
    const { container } = render(
      <PageBlocks
        blocks={[
          { type: "paragraph", text: "Tere" },
          { type: "cta", label: "Klikka", href: "javascript:alert(1)" },
          { type: "mystery" },
        ]}
      />,
    );
    expect(screen.getByText("Tere")).toBeTruthy();
    expect(container.querySelector("a[href^='javascript']")).toBeNull();
  });
});

const DAYS = [
  { iso: "2026-11-20", label: "Reede 20.11", closed: false },
  { iso: "2026-11-21", label: "Laupäev 21.11", closed: true },
  { iso: "2026-11-22", label: "Pühapäev 22.11", closed: false },
];

describe("BookingForm", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  const timesFetch = (times: string[]) =>
    vi.fn(async (url: string) => {
      if (url === "/api/form-token")
        return new Response(JSON.stringify({ t: "1.abc" }), { status: 200 });
      return new Response(JSON.stringify({ times, closed: false }), { status: 200 });
    });

  it("disables closed days in the day select", () => {
    vi.stubGlobal("fetch", timesFetch([]));
    const { container } = render(<BookingForm lang="et" days={DAYS} />);
    const opts = [
      ...container.querySelectorAll('select[name="date"] option'),
    ] as HTMLOptionElement[];
    expect(opts.find((o) => o.value === "2026-11-21")?.disabled).toBe(true);
    expect(opts.find((o) => o.value === "2026-11-20")?.disabled).toBe(false);
  });

  it("says why a closed day is closed when it has a note", () => {
    vi.stubGlobal("fetch", timesFetch([]));
    const days = [
      { iso: "2026-11-29", label: "P 29.11", closed: true, note: "Private event" },
      { iso: "2026-11-30", label: "E 30.11", closed: true },
    ];
    const { container } = render(<BookingForm lang="en" days={days} />);
    const opts = [
      ...container.querySelectorAll('select[name="date"] option'),
    ] as HTMLOptionElement[];
    expect(opts.find((o) => o.value === "2026-11-29")?.textContent).toBe(
      "P 29.11 – closed (Private event)",
    );
    expect(opts.find((o) => o.value === "2026-11-30")?.textContent).toBe("E 30.11 – closed");
  });

  it("loads times from the route after a day is picked", async () => {
    const f = timesFetch(["18:00", "18:30"]);
    vi.stubGlobal("fetch", f);
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    expect(screen.getByText("Pick a day first.")).toBeTruthy();
    fireEvent.change(container.querySelector('select[name="date"]') as HTMLSelectElement, {
      target: { value: "2026-11-20" },
    });
    await waitFor(() =>
      expect(container.querySelectorAll('select[name="time"] option').length).toBe(3),
    );
    const call = f.mock.calls
      .map((c) => String(c[0]))
      .find((u) => u.startsWith("/api/booking-times"));
    expect(call).toContain("date=2026-11-20");
  });

  it("shows a note when no times are left", async () => {
    vi.stubGlobal("fetch", timesFetch([]));
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    fireEvent.change(container.querySelector('select[name="date"]') as HTMLSelectElement, {
      target: { value: "2026-11-20" },
    });
    await waitFor(() => expect(screen.getByText("No times left that day.")).toBeTruthy());
  });

  it("prefills date and guests from the search params", async () => {
    window.history.replaceState(null, "", "/?date=2026-11-22&guests=5");
    vi.stubGlobal("fetch", timesFetch(["19:00"]));
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    await waitFor(() =>
      expect((container.querySelector('select[name="date"]') as HTMLSelectElement).value).toBe(
        "2026-11-22",
      ),
    );
    expect((container.querySelector('input[name="party_size"]') as HTMLInputElement).value).toBe(
      "5",
    );
  });

  it("shows the field error after blur of a filled invalid field", () => {
    vi.stubGlobal("fetch", timesFetch([]));
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    const email = container.querySelector('input[name="email"]') as HTMLInputElement;
    fireEvent.change(email, { target: { value: "nope" } });
    expect(container.querySelector("#" + CSS.escape(email.id + "-error"))).toBeNull();
    fireEvent.blur(email);
    expect(container.querySelector("#" + CSS.escape(email.id + "-error"))).toBeTruthy();
    expect(email.getAttribute("aria-invalid")).toBe("true");
  });

  it("shows the booking summary after sending", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    window.history.replaceState(null, "", "/?date=2026-11-20");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/form-token")
          return new Response(JSON.stringify({ t: "1.abc" }), { status: 200 });
        if (url.startsWith("/api/booking-times"))
          return new Response(JSON.stringify({ times: ["18:30"] }), { status: 200 });
        return new Response(
          JSON.stringify({ id: "a7000000-0000-4000-8000-000000000001", status: "new" }),
          {
            status: 201,
          },
        );
      }),
    );
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    const q = (n: string) => container.querySelector(`[name="${n}"]`) as HTMLInputElement;
    await waitFor(() => expect(q("date").value).toBe("2026-11-20"));
    await waitFor(() =>
      expect(container.querySelectorAll('select[name="time"] option').length).toBe(2),
    );
    fireEvent.change(q("time"), { target: { value: "18:30" } });
    fireEvent.change(q("name"), { target: { value: "Test Guest" } });
    fireEvent.change(q("phone"), { target: { value: "+372 5555 0000" } });
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await vi.advanceTimersByTimeAsync(5000);
    await waitFor(() =>
      expect(container.querySelector(".laudro-form--sent")?.textContent).toContain("18:30"),
    );
    expect(container.querySelector(".laudro-form--sent")?.textContent).toContain("2 guests");
    vi.useRealTimers();
  });

  it("keeps the picked time when the party size changes and the time is still offered", async () => {
    let times = ["18:00", "18:30"];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/form-token")
          return new Response(JSON.stringify({ t: "1.abc" }), { status: 200 });
        return new Response(JSON.stringify({ times, closed: false }), { status: 200 });
      }),
    );
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    const q = (n: string) => container.querySelector(`[name="${n}"]`) as HTMLSelectElement;
    fireEvent.change(q("date"), { target: { value: "2026-11-20" } });
    await waitFor(() => expect(q("time").options.length).toBe(3));
    fireEvent.change(q("time"), { target: { value: "18:30" } });
    expect(q("time").value).toBe("18:30");
    fireEvent.change(q("party_size"), { target: { value: "4" } });
    await waitFor(() => expect(q("time").disabled).toBe(false));
    expect(q("time").value).toBe("18:30");

    times = ["18:00"];
    fireEvent.change(q("party_size"), { target: { value: "6" } });
    await waitFor(() => expect(q("time").options.length).toBe(2));
    expect(q("time").value).toBe("");
  });

  it("shows field errors without posting", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(
      async () => new Response(JSON.stringify({ t: "1.abc" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<BookingForm lang="et" days={DAYS} />);
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await waitFor(() =>
      expect(screen.getAllByText("Palun täida see väli.").length).toBeGreaterThan(0),
    );
    expect(fetchMock.mock.calls.every((c) => String(c[0]) === "/api/form-token")).toBe(true);
  });

  it("posts the honeypot and token and shows the confirmation", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const posts: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/form-token")
          return new Response(JSON.stringify({ t: "1.abc" }), { status: 200 });
        if (url.startsWith("/api/booking-times"))
          return new Response(JSON.stringify({ times: ["18:30"] }), { status: 200 });
        posts.push(JSON.parse(String(init?.body)));
        return new Response(
          JSON.stringify({ id: "a7000000-0000-4000-8000-000000000001", status: "new" }),
          { status: 201 },
        );
      }),
    );
    const { container } = render(<BookingForm lang="en" days={DAYS} />);
    const set = (name: string, value: string) =>
      fireEvent.change(container.querySelector(`[name="${name}"]`) as HTMLInputElement, {
        target: { value },
      });
    set("party_size", "4");
    set("date", "2026-11-20");
    await waitFor(() =>
      expect(container.querySelectorAll('select[name="time"] option').length).toBe(2),
    );
    set("time", "18:30");
    set("name", "Test Guest");
    set("phone", "+372 5555 0000");
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await vi.advanceTimersByTimeAsync(5000);
    await waitFor(() => expect(container.querySelector(".laudro-form--sent")).toBeTruthy());
    expect(posts[0]).toMatchObject({
      date: "2026-11-20",
      time: "18:30",
      party_size: 4,
      hp: "",
      t: "1.abc",
      lang: "en",
    });
    vi.useRealTimers();
  });
});

describe("form words from the server", () => {
  it("shows a src/messages override of a form word passed as `messages`", async () => {
    const messages = { form: { sendBooking: "Reserve now" } };
    const a = render(<BookingForm lang="en" days={DAYS} messages={messages} />);
    expect(a.container.textContent).toContain("Reserve now");
    cleanup();
    const b = render(<BookingForm lang="en" days={DAYS} />);
    expect(b.container.textContent).not.toContain("Reserve now");
  });
});
