import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Check, ExternalLink, Leaf } from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import EventEnquiry from "../components/EventEnquiry.jsx";
import EnquiryBar from "../components/EnquiryBar.jsx";
import { IMG } from "../data.js";
import { useSeo } from "../hooks/useSeo.js";
import { useSanityQuery } from "../hooks/useSanity.js";
import { useMetaEvent } from "../lib/metaPixel.js";
import { urlFor } from "../lib/sanity.js";
import { heroImage } from "../lib/images.js";
import { DINNER_MENUS, DINNER_PRICE, TEAM_DINNER } from "../i18n/teamDinner.js";

// The landing page for the team dinner ads, which promise a menu and a price:
// both are on the first screens, and every menu leads to the enquiry form.
//
// The path sits under /events on purpose. The "Event call tap" custom
// conversion in Events Manager matches URLs containing rayagarden.bg/event.
const PATH = "/events/firmena-vecherya";

// The photo is the /events hero: the restaurant hall laid for dinner.
const PAGE_QUERY = `{
  "hero": *[_type == "pageContent" && page == "events"][0].heroImage,
  "brochure": *[_type == "siteSettings"][0].corporateBrochurePdf.asset->url
}`;

function MenuCard({ menu, lang, s, chosen, onChoose }) {
  const m = menu[lang] || menu.bg;
  return (
    <article
      className={`min-w-0 flex flex-col bg-ink-900 border p-6 sm:p-7 rounded-sm transition-colors ${
        chosen ? "border-gold-300/70" : "border-gold-300/15"
      }`}
    >
      <div className="flex items-center justify-between gap-3 text-xs tracking-[0.2em] uppercase text-gold-300/80">
        <span>
          {s.menu} {menu.n}
        </span>
        {menu.vegetarian && (
          <span className="inline-flex items-center gap-1.5 tracking-normal normal-case text-sm text-gold-200">
            <Leaf className="w-4 h-4" aria-hidden="true" />
            {s.vegetarian}
          </span>
        )}
      </div>
      <h3 className="font-display text-2xl text-cream-50 leading-snug mt-4">{m.main}</h3>
      <p className="text-sm text-cream-100/60 mt-1">{m.mainG}</p>
      <p className="text-cream-100/90 mt-5">
        {m.starter}, {m.starterG}
      </p>
      <p className="text-sm text-cream-100/65 leading-relaxed mt-1 mb-6">{m.detail}</p>
      <button
        type="button"
        onClick={onChoose}
        aria-pressed={chosen}
        className={`${
          chosen ? "btn-gold" : "btn-ghost"
        } mt-auto w-full min-h-[44px] px-6 py-3.5 text-xs tracking-[0.2em] uppercase rounded-sm inline-flex items-center justify-center gap-2`}
      >
        {chosen && <Check className="w-4 h-4" aria-hidden="true" />}
        {chosen ? s.chosen : s.choose}
      </button>
    </article>
  );
}

export default function TeamDinner() {
  const { lang, t } = useOutletContext();
  const s = TEAM_DINNER[lang] || TEAM_DINNER.bg;
  const [chosen, setChosen] = useState(null);
  const { data, loading } = useSanityQuery(PAGE_QUERY);

  const picture = data?.hero ? heroImage(data.hero) : null;

  useSeo({
    title: s.seoTitle,
    description: s.seoDescription,
    image: data?.hero ? urlFor(data.hero).width(2000).quality(80).url() : undefined,
    path: PATH,
    lang,
  });

  useMetaEvent(
    "ViewContent",
    {
      content_name: s.eyebrow,
      content_type: "event",
      content_ids: ["firmena-vecherya"],
      lang,
    },
    "event:firmena-vecherya"
  );

  const choose = (menu) => {
    setChosen(menu);
    document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // The visitor reads the choice in their own language; the hotel's e-mail
  // gets it in Bulgarian, with the brochure's variant number.
  const menuChoice = chosen && {
    label: `${s.menu} ${chosen.n}: ${(chosen[lang] || chosen.bg).main}`,
    email: `Вариант ${chosen.n} за вечеря: ${chosen.bg.main} (${DINNER_PRICE} €)`,
  };

  return (
    <>
      <PageHero
        image={loading ? "" : picture || `${IMG}/hotel-all-9.png`}
        eyebrow={s.eyebrow}
        title={s.title}
        subtitle={s.subtitle}
      />

      <section className="bg-ink-950 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 mb-8">
            <h2 className="font-display text-3xl md:text-4xl text-cream-50 leading-tight">
              {s.menusTitle}
            </h2>
            <p className="text-cream-100/80">
              <span className="font-display text-3xl md:text-4xl text-gold-300">
                {lang === "en" ? `€${DINNER_PRICE}` : `${DINNER_PRICE} €`}
              </span>{" "}
              {s.perPerson}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {DINNER_MENUS.map((menu) => (
              <MenuCard
                key={menu.n}
                menu={menu}
                lang={lang}
                s={s}
                chosen={chosen?.n === menu.n}
                onChoose={() => choose(menu)}
              />
            ))}
          </div>
          <div className="mt-10">
            <h3 className="text-cream-50 font-medium">{s.includedTitle}</h3>
            <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-cream-100/80">
              {s.included.map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <Check className="w-4 h-4 text-gold-300 flex-shrink-0" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <EventEnquiry
        t={t}
        lang={lang}
        corporate
        title={s.formTitle}
        lead={s.formLead}
        menu={menuChoice}
      />

      <section className="bg-ink-900 py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 grid gap-12 md:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="font-display text-3xl text-cream-50">{s.extrasTitle}</h2>
            <ul className="mt-6 divide-y divide-gold-300/15">
              {s.extras.map((extra) => (
                <li key={extra.name} className="py-4 flex items-baseline justify-between gap-6">
                  <span className="text-cream-100/85">{extra.name}</span>
                  <span className="text-gold-200 text-right flex-shrink-0 max-w-[45%]">
                    {extra.price}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-3xl text-cream-50">{s.goodTitle}</h2>
            <ul className="mt-6 space-y-4 text-cream-100/85 leading-relaxed">
              {s.good.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {data?.brochure && (
              <>
                <p className="mt-8 text-cream-100/85 leading-relaxed">{s.lunch}</p>
                <a
                  href={data.brochure}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-gold-200 link-underline"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  {s.brochure}
                </a>
              </>
            )}
          </div>
        </div>
      </section>
      <EnquiryBar t={t} lang={lang} />
    </>
  );
}
