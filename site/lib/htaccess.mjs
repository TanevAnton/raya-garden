// The server's rules (Apache/LiteSpeed on SuperHosting), written into the
// build as .htaccess. They live here and not in public/, because the list of
// pages comes from src/routes.js and the staging copy needs a few lines more.
import {routes} from '../src/routes.js';
export const pages=Object.keys(routes).filter(k=>!['home','event','missing'].includes(k)).map(k=>routes[k][0]);

// Addresses that no longer exist → where their content is now. First the old
// WordPress site, then the names used while the new design was being made.
export const moved=[
 ['restorant-veliko-tarnovo','/restaurant'],['m-restaurant','/restaurant'],
 ['restorant-za-svatba','/events'],['team-building','/events?for=corporate'],['firmeni-sabitia','/events?for=corporate'],
 ['vinarna','/winery'],['m-winery','/winery'],['project/winery','/winery'],
 ['surroundings','/park'],['m-surroundings','/park'],['project/park','/park'],['lake','/park'],['m-lake','/park'],['project/lake','/park'],
 ['m-hotel','/hotel'],['hotel-arbanasi','/hotel'],['project/double-room','/hotel/standard'],['project/apartment','/hotel/deluxe'],
 ['reservation','/book'],['mobile-home','/'],['parallaxiiii','/'],['year-2024','/'],
 ['garden','/restaurant#garden'],['events/conference','/events#meeting'],['drinks','/restaurant/drinks'],['wine-list','/restaurant/wine-list'],
 ['events/wedding','/svatben-konfigurator'],['privacy','/privacy-policy']
];
const escaped=s=>s.replace(/[.\-]/g,'\\$&');

export function htaccess({mode='live',authFile=''}={}){
 const group='^('+pages.map(escaped).join('|')+')$';
 const inLanguage=(lang,rules)=>`RewriteCond %{QUERY_STRING} (?:^|&)lang=${lang}(?:&|$)\n${rules}`;
 const staging=mode==='staging';
 return `# Park Hotel RAYA Garden: Apache/LiteSpeed rules for SuperHosting.
# Written by site/lib/htaccess.mjs when the site is built. Change them there.
#
# Order matters: HTTPS and the one host name, old addresses, slashes, then the
# page in the language that was asked for.
${staging?`
# ───────────── staging: for invited people only, never in search results ─────────────
AuthType Basic
AuthName "RAYA Garden staging"
AuthUserFile "${authFile||'/SET-THE-PATH/.htpasswd-raya-staging'}"
Require valid-user
<IfModule mod_headers.c>
  Header always set X-Robots-Tag "noindex, nofollow"
</IfModule>
`:''}
Options -MultiViews -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html
AddDefaultCharset utf-8
RewriteEngine On
RewriteBase /

# ───────────── HTTPS and the one host name ─────────────
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]

# ───────────── /ad-creatives/: files for Meta, never a page ─────────────
# A file that exists is served as itself, one that does not answers 404.
RewriteRule ^ad-creatives/ - [L]

# ───────────── not for visitors ─────────────
# The saved pages have addresses of their own; the build's notes stay private.
# (The 404 page itself is fetched under the original request, hence the
# second condition: without it the rule would refuse that page too.)
RewriteCond %{THE_REQUEST} \\s/+(?:pages/|site-build\\.json) [NC]
RewriteCond %{REQUEST_URI} !^/404\\.html$
RewriteRule ^ - [R=404,L]
RewriteCond %{THE_REQUEST} \\s/+index\\.html[\\s?] [NC]
RewriteRule ^ / [L,R=301]

# ───────────── old addresses → the new ones ─────────────
${moved.map(([from,to])=>`RewriteRule ^${escaped(from)}/?$ ${to.replace('#','\\#')} [L,R=301${to.includes('#')?',NE':''}${to.includes('?')?',QSA':''}]`).join('\n')}
# Old Cyrillic offer and New Year pages. Matched on the raw request line,
# because the server hands mod_rewrite an already decoded address.
RewriteCond %{THE_REQUEST} \\s/+%d0%be%d1%84%d0%b5%d1%80%d1%82%d0%b8/?[\\s?] [NC]
RewriteRule ^ /offers [L,R=301]
RewriteCond %{THE_REQUEST} \\s/+%d0%bd%d0%be%d0%b2%d0%b0-%d0%b3%d0%be%d0%b4%d0%b8%d0%bd%d0%b0(-2|-2023)?/?[\\s?] [NC]
RewriteRule ^ /offers [L,R=301]

# /hotel/ → /hotel, unless it is a real folder (/menu/ and /admin/ are).
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.+)/$ /$1 [L,R=301]

# ───────────── pages ─────────────
# One ready-made file per page and language: pages/hotel.en.html is what
# /hotel?lang=en shows. Without ?lang= it is Bulgarian.
${inLanguage('en',`RewriteRule ${group} /pages/$1.en.html [L]`)}
${inLanguage('ro',`RewriteRule ${group} /pages/$1.ro.html [L]`)}
RewriteRule ${group} /pages/$1.bg.html [L]
${inLanguage('en','RewriteRule ^$ /pages/home.en.html [L]')}
${inLanguage('ro','RewriteRule ^$ /pages/home.ro.html [L]')}

# Event pages from the content editor. One published after the last build has
# no file yet: pages/event.*.html asks the editor for it in the browser.
RewriteCond %{QUERY_STRING} (?:^|&)lang=en(?:&|$)
RewriteCond %{DOCUMENT_ROOT}/pages/event/$1.en.html -f
RewriteRule ^event/([A-Za-z0-9-]+)$ /pages/event/$1.en.html [L]
RewriteCond %{QUERY_STRING} (?:^|&)lang=ro(?:&|$)
RewriteCond %{DOCUMENT_ROOT}/pages/event/$1.ro.html -f
RewriteRule ^event/([A-Za-z0-9-]+)$ /pages/event/$1.ro.html [L]
RewriteCond %{QUERY_STRING} !(?:^|&)lang=(?:en|ro)(?:&|$)
RewriteCond %{DOCUMENT_ROOT}/pages/event/$1.bg.html -f
RewriteRule ^event/([A-Za-z0-9-]+)$ /pages/event/$1.bg.html [L]
${inLanguage('en','RewriteRule ^event/[A-Za-z0-9-]+$ /pages/event.en.html [L]')}
${inLanguage('ro','RewriteRule ^event/[A-Za-z0-9-]+$ /pages/event.ro.html [L]')}
RewriteRule ^event/[A-Za-z0-9-]+$ /pages/event.bg.html [L]
# Everything else is a file, or a 404.

# ───────────── file types ─────────────
<IfModule mod_mime.c>
  AddType image/png .png
  AddType image/jpeg .jpeg .jpg
  AddType image/webp .webp
  AddType image/svg+xml .svg
  AddType font/woff2 .woff2
  AddType application/javascript .js
  AddType application/octet-stream .bin
</IfModule>

# The deploy script's own records (.deploy-manifest.json, assets/.deployed).
<FilesMatch "^\\.(?:deploy|up\\.|ht)">
  <IfModule mod_authz_core.c>
    Require all denied
  </IfModule>
  <IfModule !mod_authz_core.c>
    Order allow,deny
    Deny from all
  </IfModule>
</FilesMatch>

# ───────────── caching ─────────────
# Files carry a fingerprint in their name and can be kept for a year. Pages
# are asked for every time, so a change shows at once.
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
  Header set X-Frame-Options "SAMEORIGIN"
  <FilesMatch "\\.(?:js|css|woff2|png|jpe?g|svg|webp|bin)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\\.html$">
    Header set Cache-Control "no-cache, must-revalidate"
  </FilesMatch>
  <FilesMatch "^(?:robots\\.txt|sitemap\\.xml)$">
    Header set Cache-Control "no-cache, must-revalidate, max-age=0"
  </FilesMatch>
  # The list of texts and photographs, read by the content editor, which has
  # an address of its own (raya-garden.sanity.studio).
  <Files "editable.json">
    Header set Access-Control-Allow-Origin "*"
    Header set Cache-Control "no-cache, must-revalidate"
    Header set X-Robots-Tag "noindex"
  </Files>
</IfModule>

# ───────────── compression ─────────────
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/plain application/javascript text/javascript application/json application/xml text/xml image/svg+xml
</IfModule>
`
}
