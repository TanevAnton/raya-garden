// The list on the left. First what changes by the week, then the pages
// themselves, last what only the website before January 2027 showed.
const one = (S, type, title, icon) =>
  S.listItem()
    .id(type)
    .title(`${icon} ${title}`)
    .child(S.document().schemaType(type).documentId(type).title(title));
const many = (S, type, title, icon) => S.documentTypeListItem(type).title(`${icon} ${title}`).child(S.documentTypeList(type).title(title));

export const structure = (S) =>
  S.list()
    .title("Сайтът на RAYA Garden")
    .items([
      one(S, "restaurantNow", "Ресторантът сега", "🍽"),
      many(S, "room", "Цени на стаите", "🛏"),
      many(S, "specialOffer", "Оферти", "🎁"),
      many(S, "eventPage", "Страници за събития", "🎉"),
      S.divider(),
      one(S, "siteTexts", "Текстове на сайта", "✏️"),
      one(S, "sitePhotos", "Снимки на сайта", "📷"),
      one(S, "siteSettings", "Контакти и файлове (PDF)", "📄"),
      S.divider(),
      S.listItem()
        .id("old-site")
        .title("🗄 Предишният сайт")
        .child(S.list().title("Предишният сайт").items([many(S, "pageContent", "Страници", "📃"), many(S, "attraction", "Забележителности наблизо", "📍")])),
    ]);

// There is exactly one of each of these: not to be copied, deleted or hidden.
export const single = ["restaurantNow", "siteTexts", "sitePhotos", "siteSettings"];
