// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookingForm } from "../src/components/BookingForm";
import { GuestBookingActions } from "../src/components/GuestBookingActions";
import config from "../next.config";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const TOKEN = "tK3nT0kenT0kenT0kenAb";
const props = {
  token: TOKEN,
  lang: "en",
  canCancel: true,
  canChange: true,
  date: "2026-12-05",
  time: "19:00",
  partySize: 4,
};
const reply = (status: number, body: unknown = {}) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("GuestBookingActions", () => {
  it("cancels only after a second click, with a POST that holds the token in the body", async () => {
    const f = reply(200, { status: "cancelled" });
    vi.stubGlobal("fetch", f);
    render(<GuestBookingActions {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    expect(f).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, cancel it" }));
    await waitFor(() => expect(screen.getByText("The booking is cancelled.")).toBeTruthy());
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/guest-booking/cancel");
    expect(url).not.toContain(TOKEN);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ token: TOKEN });
  });

  it("keeps the booking when the guest says no", () => {
    const f = reply(200);
    vi.stubGlobal("fetch", f);
    render(<GuestBookingActions {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    fireEvent.click(screen.getByRole("button", { name: "No, keep it" }));
    expect(f).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Cancel booking" })).toBeTruthy();
  });

  it("posts the change and says a request was sent when staff must confirm", async () => {
    const f = reply(200, { status: "confirmed", change_request: { date: "2026-12-06" } });
    vi.stubGlobal("fetch", f);
    const { container } = render(<GuestBookingActions {...props} />);
    fireEvent.change(container.querySelector('input[name="date"]') as HTMLInputElement, {
      target: { value: "2026-12-06" },
    });
    fireEvent.change(container.querySelector('input[name="time"]') as HTMLInputElement, {
      target: { value: "20:30" },
    });
    fireEvent.change(container.querySelector('input[name="party_size"]') as HTMLInputElement, {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send change" }));
    await waitFor(() => expect(screen.getByText(/change request is sent/)).toBeTruthy());
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/guest-booking/change");
    expect(JSON.parse(String(init.body))).toEqual({
      token: TOKEN,
      date: "2026-12-06",
      time: "20:30",
      party_size: 5,
    });
  });

  it("says the change is done when no confirmation is needed", async () => {
    vi.stubGlobal("fetch", reply(200, { status: "new", change_request: null }));
    render(<GuestBookingActions {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Send change" }));
    await waitFor(() => expect(screen.getByText("The booking is changed.")).toBeTruthy());
  });

  it.each([
    [404, "could not find this booking"],
    [409, "can no longer be changed here"],
    [422, "do not take bookings at that time"],
    [429, "Too many tries"],
    [502, "Something went wrong"],
  ])("answers %i in the site's words and keeps the forms", async (status, words) => {
    vi.stubGlobal("fetch", reply(status, { detail: "Secret API text", title: TOKEN }));
    render(<GuestBookingActions {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Send change" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(words);
    expect(alert.textContent).not.toContain("Secret");
    expect(alert.textContent).not.toContain(TOKEN);
    expect(screen.getByRole("button", { name: "Send change" })).toBeTruthy();
  });

  it("shows only what the booking allows", () => {
    render(<GuestBookingActions {...props} canChange={false} />);
    expect(screen.queryByRole("button", { name: "Send change" })).toBeNull();
    expect(screen.getByRole("button", { name: "Cancel booking" })).toBeTruthy();
  });

  it("speaks Estonian", () => {
    render(<GuestBookingActions {...props} lang="et" />);
    expect(screen.getByRole("button", { name: "Tühista broneering" })).toBeTruthy();
  });
});

describe("guest page setup", () => {
  it("sets Referrer-Policy: no-referrer, with and without a language prefix", async () => {
    const rules = await config.headers!();
    const hit = (src: string) =>
      rules.find((r) => r.source === src)?.headers.find((h) => h.key === "Referrer-Policy");
    expect(hit("/booking/:token")?.value).toBe("no-referrer");
    expect(hit("/:lang/booking/:token")?.value).toBe("no-referrer");
  });
});

describe("booking form contact", () => {
  it("says a phone or an email is enough and does not require the phone", () => {
    vi.stubGlobal("fetch", reply(200, { times: [] }));
    const { container } = render(<BookingForm lang="en" days={[]} />);
    expect(screen.getByText(/phone number or an email is enough/)).toBeTruthy();
    expect(container.querySelector('input[name="phone"]')?.hasAttribute("required")).toBe(false);
    expect(screen.queryByText("Email (optional)")).toBeNull();
  });
});
