import { type SiteLang } from "@laudrohq/site-kit";
import { siteDictionary } from "@/lib/site-langs";

export interface LanguageSwitcherProps {
  current: SiteLang;
  /** Path of this page in each language: `{ en: "/book", fi: "/fi/book" }`. */
  hrefs: Record<SiteLang, string>;
  /** Languages to list. Default: every language in `hrefs`. */
  langs?: readonly SiteLang[];
  /** Label per language. Default: the upper-case code (`FI`). */
  labels?: Partial<Record<SiteLang, string>>;
  /** `night` for the dark footer. Default `light`. */
  tone?: "light" | "night";
  /** Accessible name of the group. Default: "Language" in the current language. */
  ariaLabel?: string;
  /** `pill` (default, footer) or `segmented` (square box, site header). */
  variant?: "pill" | "segmented";
  className?: string;
}

/** Plain links between the language versions of the same page. No cookies, no JS. */
export function LanguageSwitcher({
  current,
  hrefs,
  langs = Object.keys(hrefs),
  labels,
  tone = "light",
  ariaLabel,
  variant = "pill",
  className,
}: LanguageSwitcherProps) {
  // One language: nothing to switch.
  if (langs.length < 2) return null;
  return (
    <nav
      className={["laudro-langs", variant === "segmented" && "laudro-langs--segmented", className]
        .filter(Boolean)
        .join(" ")}
      data-tone={tone}
      aria-label={ariaLabel ?? siteDictionary(current).language}
    >
      <ul>
        {langs.map((l) => (
          <li key={l}>
            {l === current ? (
              <span aria-current="true" lang={l} title={siteDictionary(l).langName}>
                {labels?.[l] ?? l.toUpperCase()}
              </span>
            ) : (
              <a href={hrefs[l]} hrefLang={l} lang={l} title={siteDictionary(l).langName}>
                {labels?.[l] ?? l.toUpperCase()}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
