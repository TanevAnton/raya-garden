export const specialOffer = {
  name: "specialOffer",
  title: "Оферта",
  type: "document",
  fields: [
    {
      name: "active",
      title: "Включена",
      type: "boolean",
      description: "Показва се на страница „Оферти“. Изключена не се вижда, но остава тук за друг път.",
      initialValue: true,
    },
    { name: "title", title: "Заглавие", type: "localeString", validation: (Rule) => Rule.required() },
    { name: "tag", title: "Малък надпис над заглавието", description: "Например „Великден 2027“.", type: "localeString" },
    { name: "text", title: "Описание", type: "localeText" },
    { name: "image", title: "Снимка", type: "image", options: { hotspot: true } },
    { name: "validFrom", title: "От", description: "Преди тази дата офертата не се вижда.", type: "date" },
    {
      name: "validTo",
      title: "До (включително)",
      description: "На следващия ден се скрива сама.",
      type: "date",
      validation: (Rule) => Rule.custom((value, { parent }) => !value || !parent?.validFrom || value >= parent.validFrom || "Последният ден е преди първия."),
    },
    {
      name: "ctaLink",
      title: "Адрес за бутона",
      type: "url",
      description: "Празно: бутонът е „Запитване“ и води към формата в „Контакти“. С адрес: бутонът е „Виж офертата“.",
    },
    { name: "order", title: "Ред", description: "По-малкото число е по-напред.", type: "number", initialValue: 0 },
  ],
  orderings: [{ title: "Ред", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "title.bg", tag: "tag.bg", active: "active", to: "validTo", media: "image" },
    prepare: ({ title, tag, active, to, media }) => ({
      title: title || "Без заглавие",
      subtitle: [active ? "включена" : "изключена", to && `до ${to.split("-").reverse().join(".")}`, tag].filter(Boolean).join(" · "),
      media,
    }),
  },
};
