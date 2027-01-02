import { old, oldSite } from "../lib/oldSite.js";

export const room = {
  name: "room",
  title: "Цена на стая",
  type: "document",
  fieldsets: [oldSite],
  fields: [
    {
      name: "price",
      title: "Цена за нощувка в евро",
      description: "Цената „от“, която сайтът показва на страницата на стаята. Цената за избраните дати идва от Clock и се сменя там.",
      type: "number",
      // The website keeps the previous price when this one cannot be right.
      validation: (Rule) => Rule.required().min(30).max(1500),
    },
    ...old([
      {
        name: "slug",
        title: "Име за адреса",
        description: "Свързва цената със стаята на сайта.",
        type: "slug",
        options: { source: "name.en", maxLength: 50 },
        readOnly: true,
        validation: (Rule) => Rule.required(),
      },
      { name: "order", title: "Ред", type: "number", initialValue: 0 },
      { name: "name", title: "Име", type: "localeString" },
      { name: "image", title: "Основна снимка", type: "image", options: { hotspot: true } },
      { name: "extraImages", title: "Още снимки", type: "array", of: [{ type: "image", options: { hotspot: true } }] },
      { name: "size", title: "Площ (м²)", type: "number" },
      { name: "sleeps", title: "Гости най-много", type: "number" },
      { name: "sleepsLabel", title: "Гости, изписано с думи", type: "localeString" },
      { name: "view", title: "Гледка", type: "localeString" },
      { name: "amenities", title: "Удобства", type: "localeArray" },
    ]),
  ],
  orderings: [{ title: "Ред", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "name.bg", price: "price", media: "image" },
    prepare: ({ title, price, media }) => ({ title, subtitle: price ? `от ${price} € на нощувка` : "без цена", media }),
  },
};
