// Reusable types for a text in Bulgarian, English and Romanian. Every field
// guests read uses one of these. A language left empty falls back to English,
// then to Bulgarian (site/src/cms.js).
//
// BG/EN/RO stack vertically (no columns), so the fields stay full-width even
// inside narrow editors such as the items of a gallery.
const languages = [
  ["bg", "Български"],
  ["en", "Английски"],
  ["ro", "Румънски"],
];

export const localeString = {
  name: "localeString",
  type: "object",
  title: "Текст на три езика",
  fields: languages.map(([name, title]) => ({
    name,
    title,
    type: "string",
    ...(name === "bg" ? { validation: (Rule) => Rule.required() } : {}),
  })),
};

export const localeText = {
  name: "localeText",
  type: "object",
  title: "Дълъг текст на три езика",
  fields: languages.map(([name, title]) => ({
    name,
    title,
    type: "text",
    rows: 4,
    ...(name === "bg" ? { validation: (Rule) => Rule.required() } : {}),
  })),
};

export const localeArray = {
  name: "localeArray",
  type: "object",
  title: "Списък на три езика",
  fields: languages.map(([name, title]) => ({
    name,
    title,
    type: "array",
    of: [{ type: "string" }],
    options: { layout: "list" },
    ...(name === "bg" ? { validation: (Rule) => Rule.required().min(1) } : {}),
  })),
};
