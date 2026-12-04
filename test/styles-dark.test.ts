import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/components/styles.css", import.meta.url), "utf8");

function darkBlock(): string {
  const start = css.indexOf(
    '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"])',
  );
  expect(start).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf("\n}\n", start));
}

function vars(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/(--laudro-color-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
  );
}

describe("styles.css dark mode", () => {
  it('forces dark with :root[data-theme="dark"] using the same variables', () => {
    const start = css.indexOf(':root[data-theme="dark"] {');
    expect(start).toBeGreaterThan(-1);
    const forced = vars(css.slice(start, css.indexOf("\n}\n", start)));
    const media = vars(darkBlock());
    expect(Object.keys(media).length).toBeGreaterThan(10);
    expect(forced).toEqual(media);
  });

  it("overrides --laudro-color-title with the dark text colour", () => {
    const block = darkBlock();
    const text = /--laudro-color-text:\s*([^;]+);/.exec(block)?.[1];
    const title = /--laudro-color-title:\s*([^;]+);/.exec(block)?.[1];
    expect(title).toBeDefined();
    expect(title).toBe(text);
  });

  it("keeps the night language pill mode-invariant", () => {
    for (const sel of [
      'span[aria-current="true"]',
      'a[aria-current="true"]',
      'a[aria-current="page"]',
    ]) {
      expect(css).toContain(`.laudro-langs[data-tone="night"] ${sel}`);
    }
    const rule =
      /\.laudro-langs\[data-tone="night"\] span\[aria-current="true"\][^{]*\{([^}]*)\}/.exec(
        css,
      )?.[1] ?? "";
    expect(rule).toContain("background: #ffffff");
    expect(rule).toContain("color: var(--laudro-color-night)");
  });
});
