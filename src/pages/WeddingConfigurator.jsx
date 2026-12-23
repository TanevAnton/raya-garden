import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronUp, Phone } from "lucide-react";
import { useSeo } from "../hooks/useSeo.js";
import { useSanityQuery } from "../hooks/useSanity.js";
import { weddingStrings, fill } from "../i18n/weddingConfigurator.js";
import { buildQuote, formatMoney, toCount, upgradesForMenu } from "../lib/weddingPricing.js";
import {
  trackMeta,
  trackEventEnquiry,
  weddingEnquiryTracked,
  markWeddingEnquiryTracked,
  trackEnquirySubmitted,
} from "../lib/metaPixel.js";
import offer from "../../public/api/wedding-offer.json";
import StepDateGuests from "../components/wedding/StepDateGuests.jsx";
import StepMenus from "../components/wedding/StepMenus.jsx";
import StepExtras from "../components/wedding/StepExtras.jsx";
import StepReview from "../components/wedding/StepReview.jsx";
import SummaryPanel from "../components/wedding/SummaryPanel.jsx";
import QuickCallback from "../components/wedding/QuickCallback.jsx";

// The offer JSON lives under public/ so the PHP endpoint can read the very
// same file at runtime; importing it here means the page and the server can
// never disagree about prices, menus or terms.

const ENDPOINT = "/api/wedding-enquiry.php";
const STORAGE_KEY = "raya.wedding.config";
const PHONE_QUERY = `*[_type == "siteSettings"][0].phone`;
const FALLBACK_PHONE = "+359 896 100 100";

const emptyConfig = () => ({
  date: { mode: "date", date: "", period: "" },
  guests: { standard: "", children: "0" },
  menus: { primary: "" },
  menuUpgrades: [],
  childMenus: {},
  dietary: "",
  extras: {},
  requests: {},
  otherWishes: "",
  contact: { name: "", phone: "", email: "", message: "" },
  consent: false,
  website: "",
});

/**
 * Everything except the contact details survives a reload or a trip through
 * the browser's back button. Names, phones and emails are held in React state
 * only — keeping a menu choice is no reason to leave someone's personal data
 * in the browser.
 */
/**
 * Scroll so `el` sits just below the fixed header — smoothly, and never under
 * it. Used for the step content on a step change and for the first error.
 */
function scrollBelowHeader(el) {
  if (!el) return;
  const header = document.querySelector("header");
  const offset = Math.min(header ? header.offsetHeight : 72, 96) + 12;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

function loadStoredConfig() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const base = emptyConfig();
    return { ...base, ...saved, contact: base.contact, consent: false, website: "" };
  } catch {
    return null;
  }
}

export default function WeddingConfigurator() {
  const { lang, t } = useOutletContext();
  const s = weddingStrings(lang);
  const { data: phoneFromSanity } = useSanityQuery(PHONE_QUERY);
  const phone = phoneFromSanity || FALLBACK_PHONE;

  const [config, setConfig] = useState(() => loadStoredConfig() || emptyConfig());
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | sent | error
  const [errorMessage, setErrorMessage] = useState("");
  // Short technical code shown under the apology: a guest can quote it and
  // it names the failing stage without a trip through the server log.
  const [errorDetail, setErrorDetail] = useState("");
  const [reference, setReference] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const startedAt = useRef(Date.now());
  // Set before the first await: a second tap in the same instant, before the
  // button re-renders as disabled, sends nothing.
  const busy = useRef(false);
  // The stepper: where a step change lands — the step's progress and
  // heading, not the hero above them.
  const stepsRef = useRef(null);
  const contentRef = useRef(null);
  // Bumped on every failed validation; the effect below then brings the
  // first error into view once it has rendered.
  const [errorScroll, setErrorScroll] = useState(0);

  useSeo({
    title: s.meta.title,
    description: s.meta.description,
    // The link preview shows the room the enquiry is about, not the hotel's
    // default photo.
    image: "https://rayagarden.bg/img/wedding-head-table-2.jpg",
    path: "/svatben-konfigurator",
    lang,
  });

  useEffect(() => {
    try {
      const { contact, consent, website, ...rest } = config;
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
    } catch {
      /* storage unavailable (private mode) — the page still works */
    }
  }, [config]);

  const update = useCallback((key, value) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }, []);

  const standard = toCount(config.guests.standard);
  const children = toCount(config.guests.children);

  // Upgrades belong to a variant: switching variant drops the ones that no
  // longer exist rather than quietly charging for a dish off another menu.
  useEffect(() => {
    const valid = upgradesForMenu(offer, config.menus.primary).map((u) => u.id);
    const kept = (config.menuUpgrades || []).filter((id) => valid.includes(id));
    if (kept.length !== (config.menuUpgrades || []).length) {
      setConfig((prev) => ({ ...prev, menuUpgrades: kept }));
    }
  }, [config.menus.primary, config.menuUpgrades]);

  // Some extras carry another one with them: the welcome cocktail is held on
  // the open terrace, and the hotel always charges that space with it. The
  // required extra is added automatically and marked `auto`, so it can be
  // taken away again if the extra that pulled it in is removed — but a
  // terrace the couple chose themselves is left alone.
  useEffect(() => {
    const required = new Set();
    const blockedSpaces = new Set();
    for (const extra of offer.extras) {
      const selection = config.extras[extra.id];
      if (!selection?.selected) continue;
      for (const id of extra.requires || []) required.add(id);
      // A place carries its own hire: the terrace is rented on its own, the
      // summer garden takes the marquee and the lawns together.
      const location = (extra.locations || []).find((l) => l.id === selection.location);
      for (const id of location?.requires || []) required.add(id);
      // Every space this extra could use, minus the ones the chosen place
      // uses, is unavailable while that place stands.
      if (extra.locations && location) {
        for (const other of extra.locations) {
          for (const id of other.requires || []) {
            if (!(location.requires || []).includes(id)) blockedSpaces.add(id);
          }
        }
      }
    }
    setConfig((prev) => {
      let next = prev.extras;
      let changed = false;
      for (const id of required) {
        if (!next[id]?.selected) {
          next = { ...next, [id]: { ...next[id], selected: true, auto: true } };
          changed = true;
        }
      }
      // While a ritual place is chosen, the spaces it does not use are not
      // available alongside it — the hotel offers one arrangement or the
      // other, not both.
      for (const id of blockedSpaces) {
        if (next[id]?.selected) {
          next = { ...next, [id]: { ...next[id], selected: false, auto: false } };
          changed = true;
        }
      }
      for (const [id, selection] of Object.entries(next)) {
        if (selection?.auto && !required.has(id)) {
          next = { ...next, [id]: { ...selection, selected: false, auto: false } };
          changed = true;
        }
      }
      return changed ? { ...prev, extras: next } : prev;
    });
  }, [config.extras]);

  // Children dropping to zero must not leave their menus (and their charges)
  // behind.
  useEffect(() => {
    if (children === 0 && Object.keys(config.childMenus).length > 0) {
      setConfig((prev) => ({ ...prev, childMenus: {} }));
    }
  }, [children, config.childMenus]);

  const quote = useMemo(() => buildQuote(offer, { ...config, standardGuests: standard, children }), [
    config,
    standard,
    children,
  ]);

  const overlap = useMemo(() => {
    const explained = new Set(
      offer.extras
        .filter((e) => config.extras[e.id]?.selected)
        .flatMap((e) => {
          const location = (e.locations || []).find(
            (l) => l.id === config.extras[e.id]?.location
          );
          return [...(e.requires || []), ...(location?.requires || [])];
        })
    );
    return offer.venueOverlapIds.filter(
      (id) => config.extras[id]?.selected && !explained.has(id)
    );
  }, [config.extras]);

  // ── Per-step validation ────────────────────────────────────────────
  const validateStep = useCallback(
    (index) => {
      const next = {};
      if (index === 0) {
        if (standard < 1) next.standardGuests = s.date.errStandard;
        else if (standard + children > offer.package.maxGuests) {
          next.standardGuests = fill(s.date.errMaxGuests, { max: offer.package.maxGuests });
        }
        if (config.guests.children !== "" && toCount(config.guests.children) < 0) {
          next.children = s.date.errChildren;
        }
        if (config.date.mode === "date" && !config.date.date) next.date = s.date.errDate;
      }
      if (index === 1) {
        if (!config.menus.primary) {
          next.primaryMenu = s.menus.errNoMenu;
        }
        if (children > 0) {
          const sum = Object.values(config.childMenus).reduce((acc, n) => acc + toCount(n), 0);
          if (sum !== children) {
            next.childMenus = fill(s.menus.childSumError, { n: children });
          }
        }
      }
      if (index === 2) {
        for (const extra of offer.extras) {
          const selection = config.extras[extra.id];
          if (!selection?.selected) continue;
          if (extra.unit === "per_person" && toCount(selection.covers) < 1) {
            next[`extra.${extra.id}.covers`] = s.contact.errRequired;
          }
          if (extra.unit === "per_hour" && toCount(selection.hours) < 1) {
            next[`extra.${extra.id}.hours`] = s.contact.errRequired;
          }
          if (extra.locations && !extra.locations.some((l) => l.id === selection.location)) {
            next[`extra.${extra.id}.location`] = s.extras.locationRequired;
          }
          if (extra.cateringChoices && (selection.catering?.length || 0) !== extra.cateringChoices) {
            next[`extra.${extra.id}.catering`] = fill(s.extras.cateringError, {
              max: extra.cateringChoices,
            });
          }
        }
      }
      if (index === 3) {
        const c = config.contact;
        if (c.name.trim().length < 2) next.name = s.contact.errRequired;
        const digits = c.phone.replace(/\D+/g, "");
        if (digits.length < 6 || digits.length > 15) next.phone = s.contact.errPhone;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) next.email = s.contact.errEmail;
        if (!config.consent) next.consent = s.contact.errConsent;
      }
      return next;
    },
    [config, standard, children, s]
  );

  const goToStep = useCallback((index) => {
    setStep(index);
    setErrors({});
    setSheetOpen(false);
    // Land on the step's progress and heading rather than wherever the
    // previous step happened to be scrolled to — or the hero above it.
    window.requestAnimationFrame(() => scrollBelowHeader(stepsRef.current));
  }, []);

  // A failed НАПРЕД (or submit): bring the first error into view and put the
  // cursor in its field. Without this, a tap on a phone seemed to do nothing —
  // the messages were a screen or two further down. The messages themselves
  // are role="alert", as before.
  useEffect(() => {
    if (!errorScroll) return;
    const root = contentRef.current;
    if (!root) return;
    const field = root.querySelector('[aria-invalid="true"]');
    const alert = root.querySelector('[role="alert"]');
    const target = field || alert;
    if (!target) return;
    // Whichever comes first on the page: a message without its own field
    // (the children's menus, an extra) can sit above the first invalid input.
    const first =
      field && alert && alert.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING ? alert : target;
    scrollBelowHeader(first.closest("div") || first);
    if (field) {
      try {
        field.focus({ preventScroll: true });
      } catch {
        /* an old browser without preventScroll — the scroll above still ran */
      }
    }
  }, [errorScroll]);

  const next = () => {
    const found = validateStep(step);
    setErrors(found);
    if (Object.keys(found).length === 0) goToStep(step + 1);
    else setErrorScroll((n) => n + 1);
  };

  // ── Submission ─────────────────────────────────────────────────────
  const stepOfField = (field) => {
    if (["date", "standardGuests", "children"].includes(field)) return 0;
    if (["primaryMenu", "childMenus"].includes(field)) return 1;
    if (field.startsWith("extra.") || field === "extras" || field === "requests") return 2;
    return 3;
  };

  const serverFieldMessage = (field, code) => {
    if (code === "max") return fill(s.date.errMaxGuests, { max: offer.package.maxGuests });
    if (code === "one-only") return s.extras.glassUpgradeOne;
    if (field === "standardGuests") return s.date.errStandard;
    if (field === "children") return s.date.errChildren;
    if (field === "date") return s.date.errDate;
    if (field === "primaryMenu") return s.menus.errNoMenu;
    if (field === "childMenus") return fill(s.menus.childSumError, { n: children });
    if (field.endsWith(".catering")) return fill(s.extras.cateringError, { max: 3 });
    if (field.endsWith(".location")) return s.extras.locationRequired;
    if (field.endsWith(".blocked")) return s.extras.unavailableWithLocation;
    if (field === "phone") return s.contact.errPhone;
    if (field === "email") return s.contact.errEmail;
    if (field === "consent") return s.contact.errConsent;
    return code === "required" ? s.contact.errRequired : s.contact.fixErrors;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (status === "submitting" || busy.current) return; // a second click must not send twice

    const found = validateStep(3);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setErrorScroll((n) => n + 1);
      return;
    }

    busy.current = true;
    setStatus("submitting");
    setErrorMessage("");
    setErrorDetail("");

    const payload = {
      offerVersion: offer.version,
      lang,
      elapsedSeconds: Math.round((Date.now() - startedAt.current) / 1000),
      website: config.website,
      date: {
        mode: config.date.mode,
        date: config.date.date,
        period: config.date.period,
      },
      guests: { standard, children },
      menus: { primary: config.menus.primary },
      menuUpgrades: config.menuUpgrades || [],
      childMenus: Object.fromEntries(
        Object.entries(config.childMenus)
          .map(([id, n]) => [id, toCount(n)])
          .filter(([, n]) => n > 0)
      ),
      dietary: config.dietary,
      extras: Object.fromEntries(
        Object.entries(config.extras)
          .filter(([, sel]) => sel?.selected)
          .map(([id, sel]) => [
            id,
            {
              selected: true,
              covers: toCount(sel.covers) || undefined,
              hours: toCount(sel.hours) || undefined,
              catering: sel.catering || undefined,
              location: sel.location || undefined,
              upgrades: sel.upgrades || undefined,
              notes: sel.notes || "",
            },
          ])
      ),
      requests: Object.fromEntries(
        Object.entries(config.requests)
          .filter(([, sel]) => sel?.selected)
          .map(([id, sel]) => [
            id,
            {
              selected: true,
              rooms: toCount(sel.rooms),
              guests: toCount(sel.guests),
              nights: toCount(sel.nights),
              notes: sel.notes || "",
            },
          ])
      ),
      otherWishes: config.otherWishes,
      contact: config.contact,
      consent: config.consent,
    };

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));

      if (res.ok && body.ok) {
        setReference(body.reference || "");
        setStatus("sent");
        // The endpoint confirmed delivery — see README-wedding-enquiry.md;
        // a 422 or a transport failure never reaches this branch. A honeypot
        // or a too-quick bot gets the same ok with the all-zero reference,
        // and nothing was sent: it counts as nothing.
        const genuine = !config.website.trim() && body.reference !== "RG-WD-00000000-0000";
        if (genuine) {
          trackMeta("Lead", {
            content_name: "Wedding configurator",
            content_category: "events",
            lang,
          });
          // One EventEnquiry per visit: a quick callback sent earlier in this
          // visit already counted the enquiry.
          if (!weddingEnquiryTracked()) {
            trackEventEnquiry({ method: "form", event_type: "wedding" });
            markWeddingEnquiryTracked();
          }
          trackEnquirySubmitted({ source: "configurator_form", event_type: "wedding" });
        }
        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        window.requestAnimationFrame(() => scrollBelowHeader(stepsRef.current));
        return;
      }

      if (res.status === 422 && body.fields) {
        // Everything the guest entered stays put; we only point at the fields.
        const mapped = {};
        for (const [field, code] of Object.entries(body.fields)) {
          mapped[field] = serverFieldMessage(field, code);
        }
        busy.current = false;
        setErrors(mapped);
        setStatus("error");
        setErrorMessage(s.contact.fixErrors);
        const first = Object.keys(body.fields)[0];
        const target = stepOfField(first);
        if (target !== 3) goToStep(target);
        else setErrorScroll((n) => n + 1);
        return;
      }

      throw new Error(`${res.status} ${body.error || "unexpected-response"}`);
    } catch (err) {
      // Never claim delivery we cannot see: any non-ok answer keeps the
      // configuration and asks the guest to retry.
      busy.current = false;
      console.error("[wedding-enquiry]", err);
      setStatus("error");
      setErrorMessage(s.contact.errSend);
      setErrorDetail(String(err.message || err).slice(0, 120));
    }
  };

  const steps = [
    <StepDateGuests
      key="0"
      s={s}
      offer={offer}
      config={config}
      update={update}
      errors={errors}
      callback={
        <QuickCallback
          s={s}
          lang={lang}
          phone={phone}
          config={config}
          update={update}
          standard={standard}
          children={children}
        />
      }
    />,
    <StepMenus
      key="1"
      s={s}
      offer={offer}
      lang={lang}
      config={config}
      update={update}
      errors={errors}
    />,
    <StepExtras
      key="2"
      s={s}
      offer={offer}
      lang={lang}
      config={config}
      update={update}
      errors={errors}
      overlap={overlap}
      defaultCovers={standard + children}
      totalGuests={standard + children}
    />,
    <StepReview
      key="3"
      s={s}
      t={t}
      offer={offer}
      lang={lang}
      config={config}
      update={update}
      quote={quote}
      overlap={overlap}
      errors={errors}
      status={status}
      errorMessage={errorMessage}
      errorDetail={errorDetail}
      reference={reference}
      phone={phone}
      onEdit={goToStep}
      onSubmit={onSubmit}
    />,
  ];

  const showMobileBar = step < 3 && status !== "sent";

  return (
    <div className="bg-ink-950 min-h-screen">
      {/* Intro — deliberately short, so step 1 is on screen almost at once.
          On a phone (< md) it is shorter still: one line of lead, no photo,
          so the first question and НАПРЕД are on the first screen. From md
          up it is as before. */}
      <section className="pt-24 md:pt-32 pb-5 md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <span className="text-xs tracking-[0.4em] uppercase text-gold-300/80">
            {s.intro.eyebrow}
          </span>
          <h1 className="font-display text-3xl md:text-5xl lg:text-6xl text-cream-50 mt-3 md:mt-4 text-balance">
            {s.intro.title}
          </h1>
          <p className="md:hidden text-sm text-cream-100/70 mt-3 font-light leading-relaxed">
            {s.intro.leadMobile}
          </p>
          <p className="hidden md:block text-base lg:text-lg text-cream-100/70 mt-5 max-w-2xl mx-auto font-light leading-relaxed">
            {s.intro.lead}
          </p>
          <div className="hidden md:block divider-gold mt-8 w-32 mx-auto" />
        </div>

        {/* One photograph of the room this enquiry is about — the same
            picture the brochure opens with. Not on a phone, where it filled
            the first screen. */}
        <div className="hidden md:block max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 mt-10">
          <img
            src="/img/wedding-head-table-2.jpg"
            alt={s.intro.heroAlt}
            width="1600"
            height="746"
            className="brochure-photo w-full h-auto object-cover"
          />
        </div>
      </section>

      {/* Stepper */}
      <nav ref={stepsRef} aria-label={s.nav.step} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <ol className="flex flex-wrap gap-x-6 gap-y-3 justify-center border-y border-gold-300/10 py-4">
          {s.steps.map((label, i) => {
            const state = i === step ? "current" : i < step ? "done" : "todo";
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => (i < step ? goToStep(i) : undefined)}
                  aria-current={state === "current" ? "step" : undefined}
                  disabled={i > step || status === "sent"}
                  className={`text-[11px] tracking-[0.2em] uppercase transition-colors inline-flex items-center gap-2 ${
                    state === "current"
                      ? "text-gold-200"
                      : state === "done"
                      ? "text-cream-100/60 hover:text-gold-200"
                      : "text-cream-100/25 cursor-default"
                  }`}
                >
                  <span className="font-mono">{String(i + 1).padStart(2, "0")}</span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-10 md:py-10 lg:py-14 ${
          showMobileBar ? "pb-32 lg:pb-14" : ""
        }`}
      >
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Not a <main>: Layout already provides the page landmark. */}
          <div ref={contentRef} className="lg:col-span-8 min-w-0">
            {/* Phones: the hotel's number, one tap away on every step.
                Layout's listener counts the tap (Contact, PhoneClick and,
                on this page, EventEnquiry) like any tel: link. */}
            {status !== "sent" && (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                data-configurator-call
                className="md:hidden mb-6 flex min-h-[44px] w-full items-center justify-center gap-2 border border-gold-300/40 text-gold-200 px-4 py-3 text-xs tracking-[0.2em] uppercase rounded-sm"
              >
                <Phone className="w-4 h-4" />
                {fill(s.callback.call, { phone })}
              </a>
            )}
            {steps[step]}
          </div>

          {/* Desktop rail — follows the guest down the page. */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-28">
            <div className="border border-gold-300/15 bg-ink-900/60 p-6">
              <SummaryPanel
                s={s}
                offer={offer}
                lang={lang}
                config={config}
                quote={quote}
                overlap={overlap}
                onEdit={status === "sent" ? undefined : goToStep}
              />
            </div>
          </aside>
        </div>

        {status !== "sent" && (
          <div className="flex items-center justify-between gap-4 mt-10 lg:mt-14 lg:w-2/3">
            <button
              type="button"
              onClick={() => goToStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="btn-ghost px-7 py-3.5 text-xs tracking-[0.3em] uppercase rounded-sm inline-flex items-center gap-3 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
              {s.nav.back}
            </button>
            {step < 3 && (
              <button
                type="button"
                onClick={next}
                className="btn-gold px-8 py-3.5 text-xs tracking-[0.3em] uppercase rounded-sm inline-flex items-center gap-3"
              >
                {s.nav.next}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile: a compact total that expands, hidden on the final step so it
          can never cover the contact fields or the submit button. */}
      {showMobileBar && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-gold-300/20 bg-ink-950/95 backdrop-blur">
          {sheetOpen && (
            <div className="max-h-[60vh] overflow-y-auto px-5 py-5 border-b border-gold-300/10">
              <SummaryPanel
                s={s}
                offer={offer}
                lang={lang}
                config={config}
                quote={quote}
                overlap={overlap}
                onEdit={goToStep}
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <button
              type="button"
              onClick={() => setSheetOpen(!sheetOpen)}
              aria-expanded={sheetOpen}
              className="text-left min-w-0"
            >
              <div className="text-[10px] tracking-[0.2em] uppercase text-gold-300/70">
                {s.summary.estimate}
              </div>
              <div className="font-display text-lg text-cream-50 leading-tight truncate">
                {quote.standardGuests > 0
                  ? quote.isRange
                    ? `${formatMoney(quote.minTotalCents, lang)} – ${formatMoney(
                        quote.maxTotalCents,
                        lang
                      )}`
                    : formatMoney(quote.maxTotalCents, lang)
                  : "—"}
              </div>
              <div className="text-[10px] tracking-[0.15em] uppercase text-gold-300/60 inline-flex items-center gap-1">
                {sheetOpen ? s.summary.close : s.summary.open}
                <ChevronUp
                  className={`w-3 h-3 transition-transform ${sheetOpen ? "rotate-180" : ""}`}
                />
              </div>
            </button>
            <button
              type="button"
              onClick={next}
              className="btn-gold px-6 py-3 text-xs tracking-[0.3em] uppercase rounded-sm inline-flex items-center gap-2 shrink-0"
            >
              {s.nav.next}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
