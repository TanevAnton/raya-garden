// A page of its own for an event (New Year, Easter, a concert…), at
// /event/<name>, with a card on the page "Оферти". Switched off, both disappear
// and the texts and photographs stay here for next year.
import { old, oldSite } from "../lib/oldSite.js";

export const eventPage = {
  name: "eventPage",
  title: "Страница за събитие",
  type: "document",
  fieldsets: [oldSite],
  fields: [
    {
      name: "active",
      title: "Включена",
      description: "Страницата е на сайта и се показва в „Оферти“. Изключена не се вижда, но остава тук за догодина.",
      type: "boolean",
      initialValue: false,
    },
    { name: "title", title: "Заглавие", type: "localeString", validation: (Rule) => Rule.required() },
    {
      name: "slug",
      title: "Адрес на страницата",
      description: "rayagarden.bg/event/… Малки латински букви, цифри и тирета, например velikden-2027. След като дадете адреса на гости, не го сменяйте.",
      type: "slug",
      options: { source: "title.en", maxLength: 60 },
      validation: (Rule) => Rule.required().custom((value) => !value?.current || /^[a-z0-9-]+$/i.test(value.current) || "Само латински букви, цифри и тирета."),
    },
    { name: "eyebrow", title: "Малък надпис над заглавието", type: "localeString" },
    { name: "subtitle", title: "Изречение под заглавието", type: "localeText" },
    { name: "heroImage", title: "Голяма снимка", type: "image", options: { hotspot: true } },
    { name: "priceText", title: "Цена", description: "Например „От 199 € на човек“.", type: "localeString" },
    { name: "intro", title: "Представяне", type: "localeText" },
    { name: "highlights", title: "Програма и какво е включено", description: "По един кратък ред за всяко нещо.", type: "localeArray" },
    {
      name: "gallery",
      title: "Снимки с текст",
      type: "array",
      of: [
        {
          type: "object",
          name: "eventGalleryItem",
          title: "Снимка с текст",
          fields: [
            { name: "image", title: "Снимка", type: "image", options: { hotspot: true }, validation: (Rule) => Rule.required() },
            {
              name: "extraImages",
              title: "Още снимки",
              description: "Отварят се една след друга, когато гостът натисне първата.",
              type: "array",
              of: [{ type: "image", options: { hotspot: true } }],
            },
            { name: "title", title: "Заглавие", type: "localeString" },
            { name: "text", title: "Текст", type: "localeText" },
          ],
          preview: { select: { title: "title.bg", media: "image" } },
        },
      ],
    },
    {
      name: "offerPdfs",
      title: "Файлове (PDF)",
      description: "Всеки файл е бутон на страницата. Ред без файл не се показва.",
      type: "array",
      of: [
        {
          type: "object",
          name: "offerPdf",
          title: "Файл",
          fields: [
            { name: "label", title: "Надпис на бутона", type: "localeString", validation: (Rule) => Rule.required() },
            { name: "pdf", title: "PDF файл", type: "file", options: { accept: "application/pdf" } },
            { name: "previewImage", title: "Корица (само за предишния сайт)", type: "image", options: { hotspot: true } },
          ],
          preview: {
            select: { title: "label.bg", media: "previewImage" },
            prepare: ({ title, media }) => ({ title: title || "Файл без надпис", media }),
          },
        },
      ],
    },
    { name: "order", title: "Ред", description: "При няколко включени: по-малкото число е по-напред.", type: "number", initialValue: 0 },
    ...old([{ name: "menuTitle", title: "Име в менюто", type: "localeString" }]),
  ],
  orderings: [{ title: "Ред", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "title.bg", name: "menuTitle.bg", active: "active", slug: "slug.current", media: "heroImage" },
    prepare: ({ title, name, active, slug, media }) => ({
      title: name || title || "Без заглавие",
      subtitle: `${active ? "включена" : "изключена"} · /event/${slug || "…"}`,
      media,
    }),
  },
};
