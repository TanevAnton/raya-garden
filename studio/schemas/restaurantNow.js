// Singleton: what is different in the restaurant these days. The website asks
// for it on every visit, so a change shows at once; an empty field changes
// nothing. The list of dishes is the one the website shows (site/src).
import { dishId } from "../../site/src/dish-id.js";
import food from "../../site/src/menu-full.json";
import drinks from "../../site/src/drinks-full.json";
import wines from "../../site/src/wine-full.json";

const bg = (text) => text.split("|")[0];
const everyDish = Object.entries({ menu: food, drinks, wines }).flatMap(([list, courses]) =>
  courses.flatMap(([heading, ...items]) =>
    items.map((item) => ({
      value: dishId(list, heading, item),
      title: [bg(heading), bg(item[0]), list === "menu" ? "" : bg(item[1]), item[2] === 1 ? "" : `${item[2]} ${list === "menu" ? "г" : "мл"}`, `${item[3]} €`]
        .filter(Boolean)
        .join(" · "),
    }))
  )
);
const day = (value) => (value ? value.split("-").reverse().join(".") : "?");
const from = { name: "from", title: "От", type: "date", validation: (Rule) => Rule.required() };
const to = (title, description) => ({
  name: "to",
  title,
  description,
  type: "date",
  validation: (Rule) =>
    Rule.required().custom((value, { parent }) => !value || !parent?.from || value >= parent.from || "Последният ден е преди първия."),
});

export const restaurantNow = {
  name: "restaurantNow",
  title: "Ресторантът сега",
  type: "document",
  fields: [
    {
      name: "week",
      title: "Седмично меню",
      description: "Показва се най-отгоре в менюто на сайта от първия до последния ден, после се скрива автоматично.",
      type: "object",
      options: { collapsible: true },
      fields: [
        { ...from, validation: undefined },
        { ...to("До (включително)"), validation: (Rule) => Rule.custom((value, { parent }) => !parent?.from || (value && value >= parent.from) || "Изберете последния ден.") },
        {
          name: "dishes",
          title: "Ястия",
          type: "array",
          of: [
            {
              type: "object",
              name: "weekDish",
              fields: [
                { name: "name", title: "Ястие", type: "localeString", validation: (Rule) => Rule.required() },
                { name: "note", title: "Описание и алергени", type: "localeString" },
                { name: "price", title: "Цена в евро", type: "number", validation: (Rule) => Rule.min(0.5).max(500) },
              ],
              preview: {
                select: { title: "name.bg", price: "price" },
                prepare: ({ title, price }) => ({ title, subtitle: price ? `${price.toFixed(2)} €` : "без цена" }),
              },
            },
          ],
        },
      ],
    },
    {
      name: "changes",
      title: "Нови цени и изчерпани ястия",
      description:
        "За ястията, напитките и вината в менюто на сайта. Изтрийте реда, когато вече не важи. Ако нещо свърши само за тази вечер, отбележете го в rayagarden.bg/admin, „Изчерпани“: показва се и на сайта, и в менюто за масите. Новата цена тук важи само за сайта, а не и за менюто за масите.",
      type: "array",
      of: [
        {
          type: "object",
          name: "dishChange",
          fields: [
            { name: "dish", title: "Ястие или напитка", type: "string", options: { list: everyDish }, validation: (Rule) => Rule.required() },
            {
              name: "price",
              title: "Нова цена в евро",
              description: "Празно: остава старата.",
              type: "number",
              validation: (Rule) => Rule.min(0.5).max(500),
            },
            { name: "outUntil", title: "Няма до", description: "До края на избрания ден сайтът показва „В момента няма“.", type: "date" },
          ],
          preview: {
            select: { dish: "dish", price: "price", outUntil: "outUntil" },
            prepare: ({ dish, price, outUntil }) => ({
              title: dish || "Изберете ястие",
              subtitle: [price && `нова цена ${price.toFixed(2)} €`, outUntil && `няма до ${day(outUntil)}`].filter(Boolean).join(", ") || "без промяна",
            }),
          },
        },
      ],
    },
    {
      name: "garden",
      title: "Лятната градина",
      description: "Важи за следващите две седмици. Ако не изберете нищо, сайтът приема, че градината е отворена от май до септември.",
      type: "string",
      options: {
        layout: "radio",
        list: [
          { value: "open", title: "Отворена" },
          { value: "closed", title: "Затворена" },
        ],
      },
    },
    {
      name: "closed",
      title: "Дни, в които ресторантът не работи",
      description: "За тези дни сайтът не приема заявки за маса. Гостите ги виждат на страницата на ресторанта един месец по-рано.",
      type: "array",
      of: [
        {
          type: "object",
          name: "daysOff",
          fields: [from, to("До (включително)", "За един ден изберете същата дата.")],
          preview: {
            select: { from: "from", to: "to" },
            prepare: ({ from: a, to: b }) => ({ title: a === b ? day(a) : `${day(a)} – ${day(b)}` }),
          },
        },
      ],
    },
    {
      name: "busy",
      title: "Заети дати за събития",
      description: "Който избере такава дата за сватба или празник, вижда, че тя вече е заета.",
      type: "array",
      of: [{ type: "date" }],
      validation: (Rule) => Rule.unique(),
    },
  ],
  preview: { prepare: () => ({ title: "Ресторантът сега" }) },
};
