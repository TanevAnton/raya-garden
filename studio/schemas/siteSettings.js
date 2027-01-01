// Singleton: how guests reach us, and the PDF files. The website checks the
// contacts once more (site/src/cms.js) and keeps the previous one if there is a
// slip in the new one.
import { sound } from "../../site/src/cms.js";
import { old, oldSite } from "../lib/oldSite.js";

const like = (key, message) => (Rule) => Rule.custom((value) => !value || sound[key].test(value.trim()) || message);
const file = (name, title, description) => ({ name, title, description, type: "file", options: { accept: "application/pdf" }, fieldset: "files" });

export const siteSettings = {
  name: "siteSettings",
  title: "Контакти и файлове",
  type: "document",
  fieldsets: [
    {
      name: "files",
      title: "Менюта и оферти (PDF)",
      description: "Качете новия файл на мястото на стария. Бутоните на сайта водят към него веднага след „Publish“.",
    },
    {
      name: "reach",
      title: "Контакти и връзки",
      description:
        "Сменят се навсякъде на сайта до следващата сутрин. Заявките от сайта продължават да идват в пощата на хотела и не зависят от имейла тук.",
    },
    oldSite,
  ],
  fields: [
    file("menuPdf", "Меню на ресторанта", "Бутонът „PDF“ над менюто."),
    file("wineListPdf", "Винена листа", "Бутонът „PDF“ над винената листа."),
    file("weddingsBrochurePdf", "Сватбена оферта", "Бутоните в „Събития“, „Оферти“ и сватбения калкулатор."),
    file("corporateBrochurePdf", "Фирмена оферта", "Бутоните в „Събития“, „Оферти“ и „Фирмена вечеря“."),
    {
      name: "phone",
      title: "Телефон",
      description: "С кода на страната, например +359 896 100 100.",
      type: "string",
      fieldset: "reach",
      validation: like("phone", "Напишете го с кода на страната: +359 896 100 100"),
    },
    { name: "email", title: "Имейл, който гостите виждат", type: "string", fieldset: "reach", validation: like("email", "Проверете имейла, нещо липсва.") },
    { name: "instagramUrl", title: "Instagram", type: "url", fieldset: "reach", validation: like("instagram", "Адресът започва с https://www.instagram.com/") },
    { name: "facebookUrl", title: "Facebook", type: "url", fieldset: "reach", validation: like("facebook", "Адресът започва с https://www.facebook.com/") },
    {
      name: "googleMapsUrl",
      title: "Google Maps",
      description: "Връзката от „Споделяне“ в Google Maps. Отваря се от бутона „Упътване“.",
      type: "url",
      fieldset: "reach",
      validation: like("map", "Адресът започва с https://"),
    },
    { name: "wineryUrl", title: "Сайт на винарна „Ялово“", type: "url", fieldset: "reach", validation: like("winery", "Адресът започва с https://") },
    ...old([
      { name: "logo", title: "Лого", type: "image", options: { hotspot: true } },
      { name: "restaurantPhone", title: "Телефон на ресторанта с надпис", type: "localeString" },
      { name: "address", title: "Адрес", type: "localeString" },
      { name: "hours", title: "Работно време на рецепцията", type: "localeString" },
      { name: "footerTagline", title: "Изречение в края на страниците", type: "localeString" },
      { name: "bookingUrl", title: "Адрес за резервации", type: "url" },
      { name: "weddingsBrochurePreview", title: "Корица на сватбената оферта", type: "image", options: { hotspot: true } },
      { name: "corporateBrochurePreview", title: "Корица на фирмената оферта", type: "image", options: { hotspot: true } },
    ]),
  ],
  preview: { prepare: () => ({ title: "Контакти и файлове" }) },
};
