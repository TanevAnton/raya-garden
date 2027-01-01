import { localeString, localeText, localeArray } from "../lib/localeString.js";
import { room } from "./room.js";
import { specialOffer } from "./specialOffer.js";
import { attraction } from "./attraction.js";
import { pageContent } from "./pageContent.js";
import { siteSettings } from "./siteSettings.js";
import { siteTexts } from "./siteTexts.js";
import { sitePhotos } from "./sitePhotos.js";
import { eventPage } from "./eventPage.js";
import { restaurantNow } from "./restaurantNow.js";

export const schemaTypes = [
  // reusable types
  localeString,
  localeText,
  localeArray,
  // documents
  restaurantNow,
  room,
  specialOffer,
  eventPage,
  siteTexts,
  sitePhotos,
  siteSettings,
  // the website before January 2027
  pageContent,
  attraction,
];
