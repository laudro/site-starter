// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingPanel } from "../src/components/BookingPanel";

const { mockCreate, mockAvail } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockAvail: vi.fn(),
}));
vi.mock("@/lib/laudro", () => ({
  getLaudro: () => ({
    reservations: { create: mockCreate, availability: mockAvail },
  }),
}));

const LOC = "a2000000-0000-4000-8000-000000000001";
const DAYS = [
  { iso: "2030-06-08", label: "Sat 8.6", closed: false },
  { iso: "2030-06-09", label: "Sun 9.6", closed: true },
];
const booking = (reservations?: { instant: boolean; max_party: number | null }) =>
  ({
    location_id: LOC,
    mode: "request",
    phone: "+372 5555 5555",
    min_party: 1,
    max_party: 12,
    ...(reservations ? { reservations } : {}),
  }) as never;
const base = {
  lang: "en" as const,
  days: DAYS,
  timezone: "Europe/Tallinn",
  siteReservations: undefined,
};
const TIMES = {
  date: "2030-06-08",
  party_size: 2,
  timezone: "Europe/Tallinn",
  times: [
    { time: "18:00", start: "2030-06-08T15:00:00.000Z" },
    { time: "19:00", start: "2030-06-08T16:00:00.000Z" },
  ],
  policy: { duration_minutes: 90, cancellation_text: null },
  instant: true,
};
const ALTS = [{ time: "19:30", start: "2030-06-08T16:30:00.000Z" }];

type Post = { key: string; body: Record<string, unknown> };
/** Routes fetch by URL. `posts` answers each reservation POST in turn (a function throws = network). */
function stub(answers: (() => Response | Promise<Response>)[]) {
  const posts: Post[] = [];
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith("/api/form-token")) return Response.json({ t: "1.tok" });
    if (url.startsWith("/api/reservations/availability")) return Response.json(TIMES);
    if (url === "/api/reservations") {
      const h = init?.headers as Record<string, string>;
      posts.push({
        key: h["idempotency-key"] ?? "",
        body: JSON.parse(String(init?.body)),
      });
      const next = answers[Math.min(posts.length - 1, answers.length - 1)];
      return next ? next() : new Response("{}", { status: 500 });
    }
    return Response.json({ times: ["18:00", "19:00"], closed: false });
  });
  vi.stubGlobal("fetch", f);
  return { f, posts };
}
const json = (status: number, body: unknown) => () => Response.json(body, { status });

beforeEach(() => {
  // Only the clock: the form token must be 3.5 s old before it is used (see `fill`).
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2030-06-01T10:00:00Z") });
  window.history.replaceState(null, "", "/en/book");
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.unstubAllGlobals();
});

async function fill(container: HTMLElement) {
  // Warm the form token, then let the clock pass its minimum age so no real wait is needed.
  fireEvent.focus(container.querySelector("form") as HTMLFormElement);
  await waitFor(() =>
    expect(vi.mocked(fetch).mock.calls.some((c) => String(c[0]).includes("form-token"))).toBe(true),
  );
  await new Promise((r) => setTimeout(r, 20));
  vi.setSystemTime(new Date("2030-06-01T10:00:05Z"));
  const q = (n: string) => container.querySelector(`[name="${n}"]`) as HTMLInputElement;
  fireEvent.change(q("date"), { target: { value: "2030-06-08" } });
  await waitFor(() => expect(container.querySelector('option[value="19:00"]')).toBeTruthy());
  fireEvent.change(q("time"), { target: { value: "19:00" } });
  fireEvent.change(q("party_size"), { target: { value: "2" } });
  fireEvent.change(q("name"), { target: { value: "Test Guest" } });
  fireEvent.change(q("email"), { target: { value: "guest@example.com" } });
  fireEvent.change(q("phone"), { target: { value: "+372 5000 0000" } });
}
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Book now" }));

describe("BookingPanel chooses the form", () => {
  it("shows the request form for a request-only location", () => {
    stub([]);
    render(<BookingPanel {...base} booking={booking()} />);
    expect(screen.getByRole("button", { name: /send booking request/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Book now" })).toBeNull();
  });

  it("shows the request form when instant is switched off", () => {
    stub([]);
    render(<BookingPanel {...base} booking={booking({ instant: false, max_party: null })} />);
    expect(screen.queryByRole("button", { name: "Book now" })).toBeNull();
  });

  it("shows the instant form when the location advertises it", () => {
    stub([]);
    render(<BookingPanel {...base} booking={booking({ instant: true, max_party: null })} />);
    expect(screen.getByRole("button", { name: "Book now" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /send booking request/i })).toBeNull();
  });

  it("takes the site setting when the location has none", () => {
    stub([]);
    render(
      <BookingPanel
        {...base}
        siteReservations={{ instant: true, max_party: null }}
        booking={booking()}
      />,
    );
    expect(screen.getByRole("button", { name: "Book now" })).toBeTruthy();
  });

  it("never shows the instant form for a provider-only location", () => {
    stub([]);
    const b = {
      ...(booking({ instant: true, max_party: null }) as object),
      mode: "provider",
    };
    render(<BookingPanel {...base} booking={b as never} />);
    expect(screen.queryByRole("button", { name: "Book now" })).toBeNull();
  });
});

describe("instant form", () => {
  const panel = () =>
    render(<BookingPanel {...base} booking={booking({ instant: true, max_party: 8 })} />);

  it("loads free times from the site route and posts the booking with one key", async () => {
    const { f, posts } = stub([json(201, { status: "confirmed", reference: "R-77", id: "i1" })]);
    const { container } = panel();
    await fill(container);
    const asked = f.mock.calls.map((c) => String(c[0])).find((u) => u.includes("availability"));
    expect(asked).toContain("date=2030-06-08");
    expect(asked).toContain(`location_id=${LOC}`);
    submit();
    await waitFor(() => expect(screen.getByText(/R-77/)).toBeTruthy());
    expect(posts).toHaveLength(1);
    expect(posts[0]?.key.length).toBeGreaterThanOrEqual(8);
    expect(posts[0]?.body).toMatchObject({
      location_id: LOC,
      date: "2030-06-08",
      time: "19:00",
      party_size: 2,
      name: "Test Guest",
      email: "guest@example.com",
    });
    expect(screen.getByText(/confirmation by email/i)).toBeTruthy();
  });

  it("needs an email", async () => {
    const { posts } = stub([json(201, { status: "confirmed", reference: "R", id: "i" })]);
    const { container } = panel();
    await fill(container);
    fireEvent.change(container.querySelector('[name="email"]') as HTMLInputElement, {
      target: { value: "" },
    });
    submit();
    await waitFor(() => expect(screen.getByText(/enter your email/i)).toBeTruthy());
    expect(posts).toHaveLength(0);
  });

  it("offers nearby times as buttons when the time is taken, and books the picked one", async () => {
    const { posts } = stub([
      json(409, { error: "slot_taken", alternatives: ALTS }),
      json(201, { status: "confirmed", reference: "R-2", id: "i2" }),
    ]);
    const { container } = panel();
    await fill(container);
    submit();
    const alt = await screen.findByRole("button", { name: "19:30" });
    expect(screen.getByText(/just taken/i)).toBeTruthy();
    fireEvent.click(alt);
    submit();
    await waitFor(() => expect(screen.getByText(/R-2/)).toBeTruthy());
    expect(posts[1]?.body.time).toBe("19:30");
    expect(posts[1]?.key).not.toBe(posts[0]?.key);
  });

  it("reuses the same key when a network failure is retried", async () => {
    const { posts } = stub([
      () => {
        throw new TypeError("network");
      },
      json(201, { status: "confirmed", reference: "R-3", id: "i3" }),
    ]);
    const { container } = panel();
    await fill(container);
    submit();
    await waitFor(() => expect(screen.getByText(/R-3/)).toBeTruthy(), {
      timeout: 5000,
    });
    expect(posts).toHaveLength(2);
    expect(posts[1]?.key).toBe(posts[0]?.key);
    expect(posts[1]?.body).toEqual(posts[0]?.body);
  });

  it("says it does not know when the outcome stays unknown, and replays with the same key", async () => {
    const { posts } = stub([
      json(503, { error: "unknown", idempotencyKey: "x" }),
      json(503, { error: "unknown", idempotencyKey: "x" }),
      json(201, { status: "confirmed", reference: "R-4", id: "i4" }),
    ]);
    const { container } = panel();
    await fill(container);
    submit();
    await waitFor(() => expect(screen.getByText(/could not tell yet/i)).toBeTruthy(), {
      timeout: 5000,
    });
    expect(screen.getByText(/check your email/i)).toBeTruthy();
    expect(screen.queryByText(/R-4/)).toBeNull();
    submit();
    await waitFor(() => expect(screen.getByText(/R-4/)).toBeTruthy());
    expect(new Set(posts.map((p) => p.key)).size).toBe(1);
  });

  it("falls back to the request form with a message when the party is too large", async () => {
    stub([]);
    const { container } = panel();
    await fill(container);
    fireEvent.change(container.querySelector('[name="party_size"]') as HTMLInputElement, {
      target: { value: "10" },
    });
    await waitFor(() => expect(screen.getByText(/group this size/i)).toBeTruthy());
    expect(screen.getByRole("button", { name: /send booking request/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Book now" })).toBeNull();
  });

  it("falls back to the request form when the API refuses a large party", async () => {
    stub([json(422, { error: "too_large" })]);
    const { container } = panel();
    await fill(container);
    submit();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /send booking request/i })).toBeTruthy(),
    );
    expect(screen.getByText(/group this size/i)).toBeTruthy();
  });

  it("falls back to the request form when instant booking is unavailable", async () => {
    stub([json(409, { error: "unavailable" })]);
    const { container } = panel();
    await fill(container);
    submit();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /send booking request/i })).toBeTruthy(),
    );
    expect(screen.getByText(/not available right now/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Book now" })).toBeNull();
  });

  it("shows how else to book: the phone number", () => {
    stub([]);
    panel();
    expect(document.querySelector('a[href^="tel:"]')).toBeTruthy();
  });
});

describe("fallback keeps what the guest typed", () => {
  const panel = () =>
    render(<BookingPanel {...base} booking={booking({ instant: true, max_party: 8 })} />);
  const val = (c: HTMLElement, n: string) =>
    (c.querySelector(`[name="${n}"]`) as HTMLInputElement).value;
  async function expectFilled(container: HTMLElement, party: string) {
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /send booking request/i })).toBeTruthy(),
    );
    await waitFor(() => expect(container.querySelector('option[value="19:00"]')).toBeTruthy());
    expect(val(container, "date")).toBe("2030-06-08");
    expect(val(container, "party_size")).toBe(party);
    expect(val(container, "time")).toBe("19:00");
    expect(val(container, "name")).toBe("Test Guest");
    expect(val(container, "email")).toBe("guest@example.com");
    expect(val(container, "phone")).toBe("+372 5000 0000");
  }

  it("opens the request form filled when the party is too large", async () => {
    stub([]);
    const { container } = panel();
    await fill(container);
    fireEvent.change(container.querySelector('[name="party_size"]') as HTMLInputElement, {
      target: { value: "10" },
    });
    await expectFilled(container, "10");
  });

  it("opens the request form filled when instant booking is unavailable", async () => {
    stub([json(409, { error: "unavailable" })]);
    const { container } = panel();
    await fill(container);
    submit();
    await expectFilled(container, "2");
  });

  it("clamps the party to the request form's own maximum", async () => {
    stub([]);
    const b = { ...(booking({ instant: true, max_party: 8 }) as object), max_party: 10 };
    const { container } = render(<BookingPanel {...base} booking={b as never} />);
    await fill(container);
    fireEvent.change(container.querySelector('[name="party_size"]') as HTMLInputElement, {
      target: { value: "10" },
    });
    await waitFor(() => expect(val(container, "party_size")).toBe("10"));
  });
});

describe("reservation routes", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockAvail.mockReset();
  });

  it("POST passes the browser Idempotency-Key to the SDK and answers without secrets", async () => {
    process.env.LAUDRO_SITE_SECRET = "sekret-value-123";
    mockCreate.mockResolvedValue({
      id: "i1",
      status: "confirmed",
      reference: "R-9",
    });
    const { POST } = await import("../src/app/api/reservations/route");
    const res = await POST(
      new Request("http://localhost/api/reservations", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": "key-abcdef12",
        },
        body: JSON.stringify({
          location_id: LOC,
          date: "2030-06-08",
          time: "19:00",
          party_size: 2,
          name: "Test Guest",
          email: "guest@example.com",
          lang: "en",
          t: "1.tok",
        }),
      }),
    );
    expect(res.status).toBe(201);
    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ party_size: 2 }), {
      idempotencyKey: "key-abcdef12",
    });
    expect(await res.text()).not.toContain("sekret-value-123");
  });

  it("POST refuses a missing Idempotency-Key", async () => {
    const { POST } = await import("../src/app/api/reservations/route");
    const res = await POST(
      new Request("http://localhost/api/reservations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("GET asks the SDK for availability", async () => {
    mockAvail.mockResolvedValue(TIMES);
    const { GET } = await import("../src/app/api/reservations/availability/route");
    const res = await GET(
      new Request(
        `http://localhost/api/reservations/availability?date=2030-06-08&party_size=2&location_id=${LOC}`,
      ),
    );
    expect(res.status).toBe(200);
    expect(mockAvail).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2030-06-08", party_size: 2 }),
    );
  });

  it("no client file imports the server-only Laudro client", () => {
    for (const f of ["InstantBookingForm", "BookingPanel"]) {
      const src = readFileSync(`src/components/${f}.tsx`, "utf8");
      expect(src).not.toMatch(/lib\/laudro/);
    }
  });
});
