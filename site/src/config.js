// Public facts and addresses the site needs, in one place. Nothing here is a
// secret: every value reaches the browser anyway. Passwords and keys live on
// the server, one folder above the web root.
export const site = {
  origin: 'https://rayagarden.bg',
  phone: '+359896100100',
  phoneText: '0896 100 100',
  phoneWorld: '+359 896 100 100',
  // Viber has its own number, as on the current site.
  viber: 'viber://chat?number=%2B359879107500',
  email: 'hotel@svetagora.bg',
  company: {
    bg: '„Света гора-Велико Търново“ ООД, ЕИК 203389338',
    en: 'Sveta Gora-Veliko Tarnovo OOD, company no. 203389338',
    ro: 'Sveta Gora-Veliko Tarnovo OOD, nr. de înregistrare 203389338',
  },

  // Between these hours a table can be asked for (Anton, 1 January 2027). The
  // server checks the same ones: RAYA_OPENS and RAYA_CLOSES in enquiry.php.
  restaurant: { opens: '07:00', closes: '23:00' },
  // Months in which the garden is normally open, for up to 120 guests (the same
  // decision). Outside them a garden request still goes through, with a note
  // that the team will confirm it is open.
  gardenMonths: [5, 6, 7, 8, 9],

  // Offers of our own booking engine, shown next to the booking form. They
  // repeat what Clock sells, so switch a line off here if Clock changes.
  direct: { prepaidDiscount: 10, prepaidFrom: '2027-01-04', freeCancelDays: 3 },

  clock: {
    base: 'https://sky-eu1.clock-software.com/spa/pms-wbe/#/hotel/15003',
    assets: 'https://static-assets.clock-software.com/wbe_v2/',
  },
  sanity: { project: 'q2yxl7gs', dataset: 'production', version: '2024-10-01' },

  trackers: {
    gtm: 'GTM-M5Z8T4VB',
    ga4: 'G-CCY6SD302S',
    pixel: '2833505250333119',
    openai: 'P2hrm2618T2J6j8wrHQtpP',
    // true: nothing is loaded before the guest agrees (what our cookie policy
    // promises). false: as on the current site, everything loads at once.
    needConsent: true,
  },
  facebookDomain: 'xo3nw8eoxg0lpc4h8k0tiu6h2hf09a',
  docs: {
    menu: 'ddb48ae7d80007591b77b5f5394b06032b0279ef',
    wines: 'f1a8a428fa285a342fdf275080c1afa7994d135a',
    weddings: '10da3d4c32ced40d9b00311222d4c0fab3ad80a8',
    corporate: '8438cfa05e96950d92f263ffb9540c7787b70fcf',
  },
};
// How guests reach us, as it is written in the texts of the site. The team can
// change each of these in the content editor ("Контакти и файлове"): the next
// build then writes the new one everywhere this one stands (site/build.mjs).
export const reach = {
  phone: site.phoneWorld,
  email: site.email,
  instagram: 'https://www.instagram.com/parkhotel_raya_garden/',
  facebook: 'https://www.facebook.com/hotel.sveta.gora',
  map: 'https://g.page/Park-Hotel-RAYA-Garden?share',
  winery: 'https://www.vinarnayalovo.com',
};
export const pdf = id => `https://cdn.sanity.io/files/${site.sanity.project}/${site.sanity.dataset}/${id}.pdf`;
