// What can be changed on the website, page by page: the texts and photographs
// it shows right now. The website itself keeps the list (/editable.json, made at
// every build by site/lib/editable.mjs), so nothing has to be entered here first
// and the list is right again after every new version of the site.
import { useCallback, useEffect, useState } from "react";

export const siteAddress = (process.env.SANITY_STUDIO_SITE || "https://rayagarden.bg").replace(/\/$/, "");

let answer; // kept while the editor is open, so changing the screen does not ask again
const ask = () =>
  (answer = fetch(`${siteAddress}/editable.json`, { cache: "no-store" }).then((r) => {
    if (!r.ok) throw Error(`HTTP ${r.status}`);
    return r.json();
  }));

/** { pages, byId, failed, retry }: pages is null until the list is here. */
export function useSiteList(what) {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback((again) => {
    let here = true;
    setFailed(false);
    (again || !answer ? ask() : answer).then(
      (found) => here && setList(found),
      () => {
        answer = undefined;
        if (here) setFailed(true);
      }
    );
    return () => {
      here = false;
    };
  }, []);
  useEffect(() => load(false), [load]);
  const pages = list && list.pages.filter((page) => page[what].length);
  return { pages, failed, retry: () => load(true) };
}

export const pageUrl = (page) => siteAddress + (page.path || "/");
export const same = (a, b) => a.trim().replace(/\s+/g, " ") === b.trim().replace(/\s+/g, " ");
/** "един текст", "2 текста": the Bulgarian count form. */
export const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
