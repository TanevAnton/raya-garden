// Singleton: the photographs the team has put in place of the ones in the code,
// and the ones added to the gallery. The website looks a photograph up by its
// "id" (site/src/photos.js) and keeps the chosen spot in view in every frame.
import { PhotosInput } from "../components/PhotosInput.jsx";

const words = (name, title) => ({ name, title, type: "string" });
const inWords = {
  name: "alt",
  title: "Какво има на снимката",
  description: "С няколко думи, например „Маса за двама на терасата“. Чете се на незрящите гости и от Google. Празно: остава старото описание.",
  type: "object",
  options: { collapsible: true, collapsed: true },
  fields: [words("bg", "Български"), words("en", "Английски"), words("ro", "Румънски")],
};
const shot = {
  name: "image",
  title: "Снимка",
  description: "Най-добре хоризонтална, поне 1800 точки широка. Натиснете знака за изрязване горе вдясно и сложете кръга върху най-важното: то остава в кадър и на телефон.",
  type: "image",
  options: { hotspot: true },
  validation: (Rule) => Rule.required().error("Изберете снимка или изтрийте реда."),
};
// The same groups as in the gallery of the website (site/src/detail.js).
const groups = [
  ["hotel", "Хотел"],
  ["rooms", "Стаи"],
  ["restaurant", "Ресторант"],
  ["garden", "Лятна градина"],
  ["events", "Събития"],
  ["winery", "Винарна"],
  ["park", "Парк"],
];

export const sitePhotos = {
  name: "sitePhotos",
  title: "Снимки на сайта",
  type: "document",
  fields: [
    {
      name: "photos",
      title: "Снимки по страници",
      description: "Изберете страница и натиснете „Смени“ под снимката. След „Publish“ гостите виждат новата веднага.",
      type: "array",
      of: [
        {
          type: "object",
          name: "sitePhoto",
          title: "Нова снимка",
          fields: [{ name: "id", type: "string", title: "Име на мястото", readOnly: true, hidden: true }, shot, inWords],
          preview: { select: { media: "image", alt: "alt.bg" }, prepare: ({ media, alt }) => ({ title: media ? "Новата снимка" : "Изберете снимка", subtitle: alt, media }) },
        },
      ],
      components: { input: PhotosInput },
    },
    {
      name: "album",
      title: "Още снимки в галерията",
      description: "Излизат първи в своята група на страница „Галерия“. Местят се с влачене.",
      type: "array",
      of: [
        {
          type: "object",
          name: "albumPhoto",
          title: "Снимка за галерията",
          fields: [
            {
              name: "group",
              title: "Група",
              type: "string",
              options: { layout: "radio", direction: "horizontal", list: groups.map(([value, title]) => ({ value, title })) },
              validation: (Rule) => Rule.required().error("Изберете група."),
            },
            shot,
            { ...inWords, description: "С няколко думи, например „Маса за двама на терасата“. Пише се и под голямата снимка." },
          ],
          preview: {
            select: { media: "image", alt: "alt.bg", group: "group" },
            prepare: ({ media, alt, group }) => ({ title: alt || "Снимка", subtitle: groups.find(([key]) => key === group)?.[1] || "без група", media }),
          },
        },
      ],
    },
  ],
  preview: { prepare: () => ({ title: "Снимки на сайта" }) },
};
