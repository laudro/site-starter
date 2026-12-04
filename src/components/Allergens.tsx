import type { Allergen, DietTag } from "@laudrohq/sdk/core";
import {
  allergenLetter,
  allergenName,
  type AllergenCodes,
  type SiteLang,
  uniqueAllergens,
} from "@laudrohq/site-kit";
import { siteDictionary } from "@/lib/site-langs";

/** Allergen list: "Allergeenid: gluteen, piim; võib sisaldada: pähklid". Names come from the API. */
export function AllergenList({ allergens, lang }: { allergens: Allergen[]; lang: SiteLang }) {
  if (allergens.length === 0) return null;
  const d = siteDictionary(lang);
  const contains = allergens.filter((a) => a.state === "contains");
  const may = allergens.filter((a) => a.state === "may_contain");
  const name = (a: Allergen) => allergenName(a, lang);
  return (
    <p className="laudro-allergens">
      {contains.length > 0 ? (
        <span className="laudro-allergens__contains">
          <span className="laudro-allergens__label">{d.allergens}: </span>
          {contains.map(name).join(", ")}
        </span>
      ) : null}
      {contains.length > 0 && may.length > 0 ? "; " : null}
      {may.length > 0 ? (
        <span className="laudro-allergens__may">
          <span className="laudro-allergens__label">{d.mayContain}: </span>
          {may.map(name).join(", ")}
        </span>
      ) : null}
    </p>
  );
}

/** Allergens as small lettered boxes. The full name is the `title`, for hover and screen readers. */
export function AllergenBadges({
  allergens,
  lang,
  codes,
}: {
  allergens: Allergen[];
  lang: SiteLang;
  codes?: AllergenCodes;
}) {
  if (allergens.length === 0) return null;
  return (
    <span className="laudro-allergen-letters">
      {allergens.map((a) => (
        <abbr
          className="laudro-allergen-letter"
          data-state={a.state}
          key={a.code}
          title={allergenName(a, lang)}
        >
          {allergenLetter(a, codes)}
        </abbr>
      ))}
    </span>
  );
}

/** Legend for the letters: each allergen used on the page, once. */
export function AllergenLegend({
  allergens,
  lang,
  codes,
  className,
}: {
  allergens: Allergen[];
  lang: SiteLang;
  codes?: AllergenCodes;
  className?: string;
}) {
  const unique = uniqueAllergens(allergens);
  if (unique.length === 0) return null;
  return (
    <ul
      className={["laudro-legend", className].filter(Boolean).join(" ")}
      aria-label={siteDictionary(lang).allergens}
    >
      {unique.map((a) => (
        <li className="laudro-legend__item" key={a.code}>
          <abbr className="laudro-allergen-letter" title={allergenName(a, lang)}>
            {allergenLetter(a, codes)}
          </abbr>
          <span>{allergenName(a, lang)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Diet tags as small labels ("Vegan", "Gluteenivaba"). */
export function DietTags({ tags, lang }: { tags: DietTag[]; lang: SiteLang }) {
  if (tags.length === 0) return null;
  const d = siteDictionary(lang);
  return (
    <ul className="laudro-tags">
      {tags.map((t) => (
        <li className="laudro-tag" data-tag={t} key={t}>
          {t === "chef_choice" ? <span className="laudro-tag__dot" aria-hidden="true" /> : null}
          <span className="laudro-tag__label">{d.tags[t]}</span>
        </li>
      ))}
    </ul>
  );
}
