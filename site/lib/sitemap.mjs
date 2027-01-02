// sitemap.xml and robots.txt. Every page is listed in its three languages.
import fs from 'node:fs';
import {pageList,inSitemap} from './pages.mjs';
import {address,canonical,langs} from './document.mjs';
import {site} from '../src/config.js';
const esc=s=>s.replaceAll('&','&amp;');
export function sitemap(content){
 const urls=pageList(content,'live').filter(inSitemap).map(p=>address(p.key,p.slug));
 const alternates=path=>langs.map(l=>`<xhtml:link rel="alternate" hreflang="${l}" href="${esc(canonical(path,l))}"/>`).join('')+`<xhtml:link rel="alternate" hreflang="x-default" href="${site.origin+path}"/>`;
 return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.flatMap(path=>langs.map(l=>`<url><loc>${esc(canonical(path,l))}</loc>${alternates(path)}</url>`)).join('\n')}
</urlset>
`
}
// The live file is the one the crawlers already know (public/robots.txt); a
// private copy of the site asks all of them to stay away.
export const robots=mode=>mode==='live'?fs.readFileSync(new URL('../../public/robots.txt',import.meta.url),'utf8'):'User-agent: *\nDisallow: /\n';
