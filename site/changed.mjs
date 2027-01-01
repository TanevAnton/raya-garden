#!/usr/bin/env node
// Did the team change anything in the content editor since the website was last
// built? Asked every night by .github/workflows/deploy.yml. Guests see an edit
// at once in any case; a build puts it into what Google and share previews read.
//
//   node site/changed.mjs      prints changed=yes or changed=no
//
// Without a clear answer it says no: the website that is up stays as it is, and
// the next night asks again.
import {loadContent} from './lib/content.mjs';
import {digest} from './lib/digest.mjs';
import {site} from './src/config.js';
import {sofiaNow} from './src/dates.js';
const log=console.log;console.log=console.error;
const say=(answer,why)=>{console.error(why);log('changed='+answer);process.exit(0)};
try{
 const r=await fetch(site.origin+'/editable.json',{signal:AbortSignal.timeout(20000),cache:'no-store'});
 if(!r.ok)say('no','The website has no list of its texts ('+r.status+').');
 const {digest:built}=await r.json();
 if(!built)say('no','The website does not say what it was built from.');
 const now=digest(await loadContent({mode:'live'}),sofiaNow().date);
 now===built?say('no','Nothing changed since the last build.'):say('yes','Something changed: '+built+' → '+now)
}catch(e){say('no','Could not compare: '+e.message)}
