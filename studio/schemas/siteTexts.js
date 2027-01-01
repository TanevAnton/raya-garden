// Singleton: the texts of the website's pages that the team has changed. What is
// not here is as written in the code. The website looks a text up by its "id",
// the sum of the text it was written with (site/src/text-id.js, i18n.js).
import { TextsInput } from "../components/TextsInput.jsx";

const words = (name, title) => ({ name, title, type: "text", rows: 2 });

export const siteTexts = {
  name: "siteTexts",
  title: "Текстове на сайта",
  type: "document",
  fields: [
    {
      name: "texts",
      title: "Текстове по страници",
      description:
        "Изберете страница, натиснете текста и напишете новия. След „Publish“ гостите го виждат веднага, а Google до следващата сутрин.",
      type: "array",
      of: [
        {
          type: "object",
          name: "siteText",
          title: "Текст",
          fields: [{ name: "id", type: "string", title: "Име на текста", readOnly: true, hidden: true }, words("bg", "Български"), words("en", "Английски"), words("ro", "Румънски")],
          preview: { select: { bg: "bg", en: "en", ro: "ro" }, prepare: ({ bg, en, ro }) => ({ title: bg || en || ro || "Без промяна" }) },
        },
      ],
      components: { input: TextsInput },
    },
  ],
  preview: { prepare: () => ({ title: "Текстове на сайта" }) },
};
