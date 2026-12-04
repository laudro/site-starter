import type { Media, Menu, MenuItem, Money } from "@laudrohq/sdk/core";
import type { ComponentType, ReactNode } from "react";
import {
  menuAllergens,
  menuHeadings,
  priceLabel,
  soldOutUntilLabel,
  type AllergenCodes,
  type SiteLang,
} from "@laudrohq/site-kit";
import { siteDictionary } from "@/lib/site-langs";
import { AllergenBadges, AllergenLegend, AllergenList, DietTags } from "./Allergens";

export interface SectionTabsProps {
  /** Tab labels, one per panel. */
  labels: string[];
  /** Shown above the tabs for the selected panel (eyebrow, title, note). */
  headers?: ReactNode[];
  /** Panel content. Every panel is in the HTML; the others are `hidden`. */
  panels: ReactNode[];
  ariaLabel: string;
  className?: string;
}

export interface MenuListProps {
  menus: Menu[];
  lang: SiteLang;
  /** Render item images, e.g. with next/image. Without it, images are not shown. */
  renderImage?: (image: Media, item: MenuItem) => ReactNode;
  /** Show the menu name as a heading. Default: when there is more than one menu. */
  showMenuNames?: boolean;
  /** Heading level of the menu name; sections use the next level. Default 2. */
  headingLevel?: 2 | 3;
  showAllergens?: boolean;
  /** `text`: "Allergeenid: gluteen, piim" under the item. `letters`: lettered boxes, as on the board. */
  allergenStyle?: "text" | "letters";
  /** Show the legend for the letters under each menu. Only with `allergenStyle="letters"`. */
  legend?: boolean;
  /** Override the letters, e.g. `{ fish: "K" }`. Default: `ALLERGEN_CODES`. */
  codes?: AllergenCodes;
  /**
   * Show section names as tabs, one section at a time. Pass `SectionTabs` from `./SectionTabs`
   * (a client component, so MenuList takes it as a prop).
   * The HTML holds every section.
   */
  tabs?: ComponentType<SectionTabsProps>;
  /** Small note beside the section title in tabs mode, e.g. "Prices include VAT". */
  note?: string;
  className?: string;
}

function Heading({
  level,
  className,
  children,
}: {
  level: number;
  className: string;
  children: ReactNode;
}) {
  if (level <= 2) return <h2 className={className}>{children}</h2>;
  if (level === 3) return <h3 className={className}>{children}</h3>;
  return <h4 className={className}>{children}</h4>;
}

function ItemPrice({ price: money, lang }: { price: Money | null; lang: SiteLang }) {
  const price = priceLabel(money, lang);
  return price ? <span className="laudro-menu__price">{price}</span> : null;
}

/** Menus with sections, prices, variants, allergens and diet tags. Server component. */
export function MenuList({
  menus,
  lang,
  renderImage,
  showMenuNames,
  headingLevel = 2,
  showAllergens = true,
  allergenStyle = "text",
  legend = false,
  codes,
  tabs: Tabs,
  note,
  className,
}: MenuListProps) {
  const d = siteDictionary(lang);
  const { showNames: names, sectionLevel } = menuHeadings(
    menus.length,
    showMenuNames,
    headingLevel,
  );
  const letters = allergenStyle === "letters";

  const renderItem = (item: MenuItem) => {
    const soldOut = item.sold_out ? (
      <span className="laudro-pill laudro-pill--neutral">
        <span className="laudro-pill__dot" aria-hidden="true" />
        {d.soldOut}
        {soldOutUntilLabel(item.sold_out_until, lang)}
      </span>
    ) : null;
    return (
      <li
        className="laudro-menu__item"
        key={item.id}
        data-sold-out={item.sold_out ? "true" : undefined}
      >
        {item.image && renderImage ? (
          <div className="laudro-menu__image">{renderImage(item.image, item)}</div>
        ) : null}
        <div className="laudro-menu__body">
          <div className="laudro-menu__head">
            <div className="laudro-menu__item-name-row">
              <span className="laudro-menu__item-name">{item.name}</span>
              {letters ? <DietTags tags={item.tags} lang={lang} /> : null}
            </div>
            <ItemPrice price={item.price} lang={lang} />
          </div>
          {item.tagline ? <p className="laudro-menu__item-tagline">{item.tagline}</p> : null}
          {letters ? (
            <div className="laudro-menu__meta">
              {item.description ? (
                <p className="laudro-menu__item-description">{item.description}</p>
              ) : (
                <span />
              )}
              <div className="laudro-menu__aside">
                {showAllergens ? (
                  <AllergenBadges allergens={item.allergens} lang={lang} codes={codes} />
                ) : null}
                {soldOut}
              </div>
            </div>
          ) : (
            <>
              {item.description ? (
                <p className="laudro-menu__item-description">{item.description}</p>
              ) : null}
            </>
          )}
          {item.ingredients ? (
            <details className="laudro-menu__ingredients">
              <summary>{d.ingredients}</summary>
              <p>{item.ingredients}</p>
            </details>
          ) : null}
          {item.variants.length > 0 ? (
            <ul className="laudro-menu__variants">
              {item.variants.map((v) => (
                <li key={v.id}>
                  <span>{v.name}</span> <ItemPrice price={v.price} lang={lang} />
                </li>
              ))}
            </ul>
          ) : null}
          {!letters ? (
            <>
              {soldOut ? <p className="laudro-menu__sold-out">{soldOut}</p> : null}
              <DietTags tags={item.tags} lang={lang} />
              {showAllergens ? <AllergenList allergens={item.allergens} lang={lang} /> : null}
            </>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <div
      className={["laudro-menu", className].filter(Boolean).join(" ")}
      data-allergens={allergenStyle}
    >
      {menus.map((menu) => {
        const sections = menu.sections;
        const items = (section: (typeof sections)[number]) => (
          <ul className="laudro-menu__items">{section.items.map(renderItem)}</ul>
        );
        return (
          <section className="laudro-menu__menu" key={menu.id} data-kind={menu.kind}>
            {names ? (
              <Heading level={headingLevel} className="laudro-menu__name">
                {menu.name}
              </Heading>
            ) : null}
            {menu.description ? (
              <p className="laudro-menu__description">{menu.description}</p>
            ) : null}
            {Tabs && sections.length > 0 ? (
              <Tabs
                ariaLabel={menu.name || d.menu}
                labels={sections.map((section) => section.name)}
                headers={sections.map((section) => (
                  <div className="laudro-menu__header" key={section.id}>
                    <div>
                      <span className="laudro-eyebrow">{d.menu}</span>
                      <Heading
                        level={sectionLevel}
                        className="laudro-menu__section-name laudro-heading"
                      >
                        {section.name}
                      </Heading>
                    </div>
                    {note ? <p className="laudro-menu__note">{note}</p> : null}
                  </div>
                ))}
                panels={sections.map((section) => (
                  <div key={section.id}>
                    {section.description ? (
                      <p className="laudro-menu__description">{section.description}</p>
                    ) : null}
                    {items(section)}
                  </div>
                ))}
              />
            ) : (
              sections.map((section) => (
                <section className="laudro-menu__section" key={section.id}>
                  <Heading level={sectionLevel} className="laudro-menu__section-name">
                    {section.name}
                  </Heading>
                  {section.description ? (
                    <p className="laudro-menu__description">{section.description}</p>
                  ) : null}
                  {items(section)}
                </section>
              ))
            )}
            {letters && legend && showAllergens ? (
              <AllergenLegend allergens={menuAllergens(menu)} lang={lang} codes={codes} />
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
