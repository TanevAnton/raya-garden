// The website before January 2027 showed more of a document than the present
// one. Those fields stay, closed, so that going back to it loses nothing.
export const oldSite = {
  name: "oldSite",
  title: "Само за предишния сайт",
  description: "Новият сайт не показва тези полета.",
  options: { collapsible: true, collapsed: true },
};
export const old = (fields) => fields.map((field) => ({ ...field, fieldset: oldSite.name }));
