// /events/firmena-vecherya — the team dinner page.
//
// Menus, prices and conditions are copied from the corporate brochure
// ("Corporate Offer 2027", the PDF behind the button on /events). They live
// here and not in Sanity, so when a new brochure is uploaded this file has to
// be updated with it. Nothing on the page may say more than the brochure does.

export const DINNER_PRICE = 55; // € per person, the same for every menu

// `n` is the variant's number in the brochure: the enquiry e-mail quotes it,
// so the hotel can open the same page of the same document.
export const DINNER_MENUS = [
  {
    n: 1,
    bg: {
      main: "Свинско роле с гъбен сос, картофено пюре и черен трюфел",
      mainG: "350 г",
      starter: "Класическа българска салата",
      starterG: "300 г",
      detail: "домати, краставици, печена чушка, магданоз, сирене, маслини",
    },
    en: {
      main: "Pork roulade with mushroom sauce, mashed potatoes and black truffle",
      mainG: "350 g",
      starter: "Classic Bulgarian salad",
      starterG: "300 g",
      detail: "tomatoes, cucumbers, roasted pepper, parsley, white cheese, olives",
    },
    ro: {
      main: "Ruladă de porc cu sos de ciuperci, piure de cartofi și trufe negre",
      mainG: "350 g",
      starter: "Salată bulgărească clasică",
      starterG: "300 g",
      detail: "roșii, castraveți, ardei copt, pătrunjel, brânză, măsline",
    },
  },
  {
    n: 2,
    bg: {
      main: "Пълнено пилешко филе със зеленчуково пюре",
      mainG: "350 г",
      starter: "Гръцка салата",
      starterG: "350 г",
      detail: "домат, краставици, прясна чушка, сирене, маслини, лук",
    },
    en: {
      main: "Stuffed chicken fillet with vegetable purée",
      mainG: "350 g",
      starter: "Greek salad",
      starterG: "350 g",
      detail: "tomato, cucumbers, fresh pepper, white cheese, olives, onion",
    },
    ro: {
      main: "Piept de pui umplut cu piure de legume",
      mainG: "350 g",
      starter: "Salată grecească",
      starterG: "350 g",
      detail: "roșii, castraveți, ardei proaspăt, brânză, măsline, ceapă",
    },
  },
  {
    n: 3,
    bg: {
      main: "Запечена сьомга с ароматна коричка и зеленчуци",
      mainG: "300 г",
      starter: "Салата „RAYA“",
      starterG: "250 г",
      detail: "микс от свежи салатки, чери домати, яйце, прошуто, медено-горчичен дресинг",
    },
    en: {
      main: "Baked salmon with an aromatic crust and vegetables",
      mainG: "300 g",
      starter: "RAYA salad",
      starterG: "250 g",
      detail: "mixed leaves, cherry tomatoes, egg, prosciutto, honey mustard dressing",
    },
    ro: {
      main: "Somon la cuptor în crustă aromată, cu legume",
      mainG: "300 g",
      starter: "Salată RAYA",
      starterG: "250 g",
      detail: "mix de salate, roșii cherry, ou, prosciutto, dressing cu miere și muștar",
    },
  },
  {
    n: 4,
    vegetarian: true,
    bg: {
      main: "Меланзана в сицилиански стил",
      mainG: "250 г",
      starter: "Микс от свежи салатки с тофу",
      starterG: "250 г",
      detail: "запечено тофу, чери домати, лимонов дресинг, кедрови ядки",
    },
    en: {
      main: "Sicilian-style aubergine",
      mainG: "250 g",
      starter: "Mixed leaves with tofu",
      starterG: "250 g",
      detail: "baked tofu, cherry tomatoes, lemon dressing, pine nuts",
    },
    ro: {
      main: "Vinete în stil sicilian",
      mainG: "250 g",
      starter: "Mix de salate cu tofu",
      starterG: "250 g",
      detail: "tofu copt, roșii cherry, dressing de lămâie, semințe de pin",
    },
  },
  {
    n: 5,
    bg: {
      main: "Пилешки и свински руладини с печен сос и картофено пюре",
      mainG: "350 г",
      starter: "Салата „Прованс“ с биволско сирене",
      starterG: "350 г",
      detail: "биволско сирене, мариновани печени чушки, маслини, песто",
    },
    en: {
      main: "Chicken and pork roulades with gravy and mashed potatoes",
      mainG: "350 g",
      starter: "Provence salad with buffalo cheese",
      starterG: "350 g",
      detail: "buffalo cheese, marinated roasted peppers, olives, pesto",
    },
    ro: {
      main: "Rulade de pui și porc cu sos de friptură și piure de cartofi",
      mainG: "350 g",
      starter: "Salată Provence cu brânză de bivoliță",
      starterG: "350 g",
      detail: "brânză de bivoliță, ardei copți marinați, măsline, pesto",
    },
  },
  {
    n: 6,
    bg: {
      main: "Телешки джолан с мачкан картоф",
      mainG: "350 г",
      starter: "Пастирска салата",
      starterG: "350 г",
      detail: "домат, краставица, чушка, сирене, кашкавал, бекон, гъби, маслини, яйце, магданоз",
    },
    en: {
      main: "Veal shank with crushed potatoes",
      mainG: "350 g",
      starter: "Shepherd's salad",
      starterG: "350 g",
      detail:
        "tomato, cucumber, pepper, white cheese, yellow cheese, bacon, mushrooms, olives, egg, parsley",
    },
    ro: {
      main: "Ciolan de vițel cu cartofi zdrobiți",
      mainG: "350 g",
      starter: "Salată ciobănească",
      starterG: "350 g",
      detail:
        "roșii, castravete, ardei, brânză, cașcaval, bacon, ciuperci, măsline, ou, pătrunjel",
    },
  },
];

export const TEAM_DINNER = {
  bg: {
    seoTitle: "Фирмена вечеря – менюта и цена",
    seoDescription:
      "Фирмена вечеря в RAYA Garden, Велико Търново: 6 менюта по 55 € на човек – салата, основно, десерт и напитки. Изберете меню и вземете оферта за вашия екип.",
    eyebrow: "Фирмена вечеря",
    title: "Вечеря за целия екип",
    subtitle: "Шест менюта, една цена: 55 € на човек. Вие избирате, ние подреждаме масата.",
    menusTitle: "Изберете меню",
    perPerson: "на човек",
    menu: "Меню",
    vegetarian: "Вегетарианско",
    choose: "Искам оферта",
    chosen: "Избрано",
    includedTitle: "Във всяко меню влизат още",
    included: [
      "Чийзкейк, 150 г",
      "Чабата или домашен хляб",
      "Мускатова ракия, 50 мл",
      "Безалкохолна напитка",
      "Минерална вода",
    ],
    extrasTitle: "Може да добавите",
    extras: [
      { name: "Дегустация на 7 вина от Old School Wines", price: "30 € на човек" },
      { name: "Двойна стая с нощувка и закуска", price: "от 89 €" },
      { name: "Конферентна зала до 80 места", price: "от 45 € на час" },
      { name: "Диджей / водещ", price: "по договаряне" },
    ],
    goodTitle: "Добре е да знаете",
    good: [
      "Ресторантът работи до 23:00. След това всеки час е 159 € без ДДС.",
      "Датата се запазва с гаранционен депозит до 7 дни след уговарянето ѝ.",
      "Паркингът е безплатен, с над 200 места.",
    ],
    lunch: "Предпочитате обяд? Имаме три варианта по 25 €. Вижте ги в брошурата.",
    brochure: "Цялата фирмена оферта (PDF)",
    formTitle: "Оферта за вашия екип",
    formLead: "Оставете име и телефон. Ще ви се обадим за дата, брой гости и меню.",
    eventsCta: "Менюта за фирмена вечеря",
  },
  en: {
    seoTitle: "Team dinner – menus and price",
    seoDescription:
      "Team dinners at RAYA Garden, Veliko Tarnovo: 6 menus at €55 per person with salad, main, dessert and drinks. Pick a menu and get an offer for your team.",
    eyebrow: "Team dinner",
    title: "Dinner for the whole team",
    subtitle: "Six menus, one price: €55 per person. You choose, we set the table.",
    menusTitle: "Choose a menu",
    perPerson: "per person",
    menu: "Menu",
    vegetarian: "Vegetarian",
    choose: "Get an offer",
    chosen: "Selected",
    includedTitle: "Every menu also includes",
    included: [
      "Cheesecake, 150 g",
      "Ciabatta or homemade bread",
      "Muscat rakia, 50 ml",
      "A soft drink",
      "Mineral water",
    ],
    extrasTitle: "You can add",
    extras: [
      { name: "Tasting of 7 Old School Wines", price: "€30 per person" },
      { name: "Double room with breakfast", price: "from €89" },
      { name: "Conference hall for up to 80", price: "from €45 per hour" },
      { name: "DJ / host", price: "on request" },
    ],
    goodTitle: "Good to know",
    good: [
      "The restaurant is open until 23:00. After that, each extra hour is €159 excluding VAT.",
      "Your date is secured with a deposit within 7 days of agreeing it.",
      "Parking is free, with over 200 spaces.",
    ],
    lunch: "Prefer lunch? There are three options at €25. See them in the brochure.",
    brochure: "Full corporate offer (PDF, in Bulgarian)",
    formTitle: "An offer for your team",
    formLead: "Leave your name and phone. We'll call you about the date, guests and menu.",
    eventsCta: "Team dinner menus",
  },
  ro: {
    seoTitle: "Cină de echipă – meniuri și preț",
    seoDescription:
      "Cină de echipă la RAYA Garden, Veliko Tarnovo: 6 meniuri la 55 € de persoană, cu salată, fel principal, desert și băuturi. Alegeți meniul și cereți o ofertă.",
    eyebrow: "Cină de echipă",
    title: "Cină pentru toată echipa",
    subtitle: "Șase meniuri, un singur preț: 55 € de persoană. Voi alegeți, noi pregătim masa.",
    menusTitle: "Alegeți meniul",
    perPerson: "de persoană",
    menu: "Meniul",
    vegetarian: "Vegetarian",
    choose: "Vreau o ofertă",
    chosen: "Selectat",
    includedTitle: "Fiecare meniu include și",
    included: [
      "Cheesecake, 150 g",
      "Ciabatta sau pâine de casă",
      "Rachiu de muscat, 50 ml",
      "O băutură răcoritoare",
      "Apă minerală",
    ],
    extrasTitle: "Puteți adăuga",
    extras: [
      { name: "Degustare de 7 vinuri Old School Wines", price: "30 € de persoană" },
      { name: "Cameră dublă cu mic dejun", price: "de la 89 €" },
      { name: "Sală de conferințe pentru până la 80 de persoane", price: "de la 45 € pe oră" },
      { name: "DJ / prezentator", price: "la cerere" },
    ],
    goodTitle: "Bine de știut",
    good: [
      "Restaurantul este deschis până la 23:00. După aceea, fiecare oră costă 159 € fără TVA.",
      "Data se rezervă cu un depozit de garanție, în 7 zile de la stabilirea ei.",
      "Parcarea este gratuită, cu peste 200 de locuri.",
    ],
    lunch: "Preferați prânzul? Avem trei variante la 25 €. Le găsiți în broșură.",
    brochure: "Oferta corporate completă (PDF, în bulgară)",
    formTitle: "O ofertă pentru echipa voastră",
    formLead: "Lăsați numele și telefonul. Vă sunăm pentru dată, număr de invitați și meniu.",
    eventsCta: "Meniuri pentru cina de echipă",
  },
};
