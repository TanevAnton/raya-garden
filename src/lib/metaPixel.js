import { useEffect, useRef } from "react";

// Meta Pixel conversion events.
//
// The pixel is initialised in index.html (fbq('init', …)) without an
// automatic PageView — Layout.jsx fires that once per route change. This
// module is the only place the React app calls fbq for anything else, so
// there is one answer to "what do we send Meta and when".
//
// The Clock booking funnel does NOT go through here: its callback has to be
// a classic script defined before Clock's deferred bundle loads, so it lives
// in index.html. See README-tracking.md.
//
// Two rules hold everywhere below:
//   · Nothing throws. An ad blocker removes fbq entirely, and a tracking
//     failure must never take a page down with it.
//   · Empty params are dropped rather than sent. Meta shows `null` and `""`
//     as real values in Events Manager, which makes a healthy event look
//     broken.

/**
 * Deduplication id, so the same conversion sent later by the Conversions API
 * can be matched to this browser event instead of counted twice.
 * randomUUID needs a secure context; the fallback is not cryptographic, it
 * only needs to be unique per event.
 */
export function newEventId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `raya-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Drop null, undefined and "" — see the note above about Events Manager. */
function clean(params) {
  const out = {};
  for (const [key, value] of Object.entries(params || {})) {
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

/**
 * The ad category a page belongs to, sent as content_category so results can
 * be split the way the campaigns are: events, hotel, restaurant, nye.
 *
 * Only pages that plainly belong to one of the four get a value. The home
 * page, /contact, /park, /winery and the legal pages are about the whole
 * place, and labelling a call from them "hotel" would make the hotel look
 * better than it is — they return undefined, which clean() drops.
 *
 * NYE is matched on the slug, so next year's /event/nova-godina-2028 is
 * classified without a code change; every other event page is "events".
 */
export function contentCategoryForPath(pathname = "") {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (/^\/event\/nova-godina/.test(path)) return "nye";
  if (path === "/events" || path === "/svatben-konfigurator" || /^\/events?\//.test(path)) {
    return "events";
  }
  if (path === "/hotel" || path === "/book") return "hotel";
  if (path === "/restaurant") return "restaurant";
  return undefined;
}

/**
 * Which way a guest is reaching out, from a link's href — or null when the
 * link is not a contact link at all. WhatsApp has three spellings in the
 * wild (wa.me, api.whatsapp.com, the whatsapp: scheme); all count.
 */
export function contactMethodForHref(href = "") {
  const h = String(href).trim().toLowerCase();
  if (h.startsWith("tel:")) return "phone";
  if (h.startsWith("mailto:")) return "email";
  if (h.startsWith("viber:")) return "viber";
  if (h.startsWith("whatsapp:") || /^https?:\/\/(www\.)?(wa\.me|api\.whatsapp\.com)\//.test(h)) {
    return "whatsapp";
  }
  return null;
}

/**
 * The pages where reaching out counts as an event enquiry: /events and the
 * team dinner page under it, the
 * wedding configurator, and every /event/<slug> — except New Year, which is
 * its own campaign (nye) and not an event enquiry.
 */
export function isEventEnquiryPage(pathname = "") {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/events" || path === "/svatben-konfigurator") return true;
  return /^\/events?\//.test(path) && contentCategoryForPath(path) !== "nye";
}

/**
 * event_type for a contact-link tap on an event-enquiry page: "wedding" on
 * the wedding configurator, whatever its URL says; "corporate" where the
 * page was opened with ?for=corporate; otherwise none.
 */
export function eventTypeForTap(pathname = "", search = "") {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/svatben-konfigurator") return "wedding";
  if (path === "/events/firmena-vecherya") return "corporate";
  return new URLSearchParams(search).get("for") === "corporate" ? "corporate" : undefined;
}

function send(kind, event, params, eventID) {
  try {
    if (typeof window === "undefined" || typeof window.fbq !== "function") {
      return null;
    }
    const id = eventID || newEventId();
    window.fbq(kind, event, clean(params), { eventID: id });
    return id;
  } catch (err) {
    // Never let a pixel problem surface to a guest.
    if (typeof console !== "undefined") console.error("[meta-pixel]", err);
    return null;
  }
}

/**
 * Send one standard event. Returns the eventID used, or null when nothing
 * was sent (no pixel, or it threw) — callers ignore it; it exists for tests.
 */
export function trackMeta(event, params = {}, eventID = undefined) {
  return send("track", event, params, eventID);
}

/**
 * EventEnquiry — a custom event that puts every way of asking about an event
 * under one name, so a single custom conversion can count them all. It is
 * sent alongside the standard event (Lead for a form, Contact for a tap),
 * never instead of it, and exactly once per action:
 *
 *   method      form | phone | email | viber | whatsapp
 *   event_type  corporate | wedding | birthday | other — from the form's
 *               dropdown; for a tap, eventTypeForTap(): "wedding" on the
 *               configurator, "corporate" when the page was opened with
 *               ?for=corporate, otherwise left out.
 *
 * Only from the two event forms (on a confirmed send) and from contact links
 * on isEventEnquiryPage() pages.
 */
export function trackEventEnquiry({ method, event_type } = {}) {
  if (!firstThisVisit(EVENT_ENQUIRY_FLAG)) return null;
  return send("trackCustom", "EventEnquiry", { method, event_type });
}

/**
 * Once per visit (21.12.2026). One person tapping the number three times, or
 * tapping it and then sending the form, is one enquiry — and EventEnquiry is
 * what the event ad sets optimise on, so repeats taught Meta the wrong thing
 * and inflated every report. The flag lives in sessionStorage: this tab's
 * visit and no longer. With storage unavailable (private mode) each action
 * still counts, as before. EnquirySubmitted is unaffected: a real form is
 * always reported there.
 */
const EVENT_ENQUIRY_FLAG = "raya.eventEnquiry.tracked";
const PHONE_CLICK_FLAG = "raya.phoneClick.tracked";
function firstThisVisit(flag) {
  try {
    if (window.sessionStorage.getItem(flag) === "1") return false;
    window.sessionStorage.setItem(flag, "1");
  } catch {
    /* storage unavailable — count it, with nothing to remember it by */
  }
  return true;
}

/**
 * EventEnquiry from the wedding configurator's quick callback ("Обадете ми
 * се"): a name and a phone, sent before the full four steps. Its own params,
 * so it can be told apart from a finished configurator in Events Manager.
 * Only once Formspree has confirmed.
 */
export function trackCallbackEnquiry() {
  if (!firstThisVisit(EVENT_ENQUIRY_FLAG)) return null;
  return send("trackCustom", "EventEnquiry", { source: "configurator_callback" });
}

/**
 * One EventEnquiry per visit from the wedding configurator: the quick
 * callback and the full form are the same enquiry. The flag lives in
 * sessionStorage, so it covers this tab's visit and no longer; when storage
 * is unavailable (private mode), both may count.
 */
const WEDDING_ENQUIRY_FLAG = "raya.wedding.enquiryTracked";
export function weddingEnquiryTracked() {
  try {
    return window.sessionStorage.getItem(WEDDING_ENQUIRY_FLAG) === "1";
  } catch {
    return false;
  }
}
export function markWeddingEnquiryTracked() {
  try {
    window.sessionStorage.setItem(WEDDING_ENQUIRY_FLAG, "1");
  } catch {
    /* storage unavailable — nothing to remember with */
  }
}

/**
 * EnquirySubmitted — a form that was actually sent, and nothing else: no
 * taps on phone, e-mail, Viber or WhatsApp links. It stands beside Lead and
 * EventEnquiry and changes neither; it exists so real enquiries can be
 * reported apart from taps, which EventEnquiry counts too.
 *
 *   source      configurator_form | configurator_callback | events_form |
 *               contact_form
 *   event_type  corporate | private | wedding, when the form says which
 *
 * Only after the endpoint has confirmed, and never for a honeypot-filled
 * form. Once per source per visit (sessionStorage, as for EventEnquiry
 * above, under its own key): a form shows its thank-you instead of itself
 * once sent, so a second one from the same source in the same visit can only
 * be a repeat. Different sources are different submissions and each count.
 */
const ENQUIRY_SUBMITTED_FLAG = "raya.enquirySubmitted.";
export function trackEnquirySubmitted({ source, event_type } = {}) {
  try {
    if (window.sessionStorage.getItem(ENQUIRY_SUBMITTED_FLAG + source) === "1") return null;
  } catch {
    /* storage unavailable — send, with nothing to remember it by */
  }
  const id = send("trackCustom", "EnquirySubmitted", { source, event_type });
  if (id) {
    try {
      window.sessionStorage.setItem(ENQUIRY_SUBMITTED_FLAG + source, "1");
    } catch {
      /* as above */
    }
  }
  return id;
}

/**
 * Is this link a way into booking a room? Every «Резервирай» button on the
 * site is a link to /book, which opens Clock's booking window on the same
 * page. A direct link to Clock's booking engine counts too — there are none
 * in the code, but one could be added to a page in Sanity.
 */
export function isBookingHref(href = "", origin = "https://rayagarden.bg") {
  let url;
  try {
    url = new URL(String(href).trim(), origin);
  } catch {
    return false;
  }
  if (/(^|\.)clock-software\.com$/.test(url.hostname)) {
    return url.pathname.includes("/pms-wbe");
  }
  const ours = url.origin === origin || /^(www\.)?rayagarden\.bg$/.test(url.hostname);
  return ours && url.pathname.replace(/\/+$/, "") === "/book";
}

/**
 * BookingIntent — a guest heading for a room booking, as one custom event,
 * because the booking itself happens in Clock's window and Meta sees it only
 * if Clock reports it back (index.html, clockPmsWbePageViewCallback):
 *
 *   page    the path the guest was on
 *   source  button — tapped a «Резервирай» link (to /book, or to Clock);
 *           search — the /book form, which opens Clock's window with dates
 *
 * One per tap or submit.
 */
export function trackBookingIntent({ page, source } = {}) {
  return send("trackCustom", "BookingIntent", { page, source });
}

/**
 * PhoneClick — a tel: link tapped, with the path it was on. Sent beside
 * Contact. Once per visit, like EventEnquiry: the "Event call tap" custom
 * conversion counts people who reached for the phone, not taps.
 */
export function trackPhoneClick({ page } = {}) {
  if (!firstThisVisit(PHONE_CLICK_FLAG)) return null;
  return send("trackCustom", "PhoneClick", { page });
}

/**
 * Fire one event per distinct `key`, once.
 *
 * `key` carries the identity of what is being viewed (the slug, the page) —
 * so navigating /event/a → /event/b re-fires while the component stays
 * mounted, and a re-render does not. A null key means "not ready yet",
 * which is how a page whose title arrives from Sanity waits for it instead
 * of reporting an empty content_name.
 *
 * The ref survives React StrictMode's double-invoke in development (same
 * fiber, effect run twice), so the event is sent once there too.
 *
 * `params` is deliberately not a dependency: it is a fresh object on every
 * render, and `key` already states when the event is a different one.
 */
export function useMetaEvent(event, params, key) {
  const fired = useRef(null);

  useEffect(() => {
    if (!event || !key || fired.current === key) return;
    fired.current = key;
    trackMeta(event, params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, key]);
}
