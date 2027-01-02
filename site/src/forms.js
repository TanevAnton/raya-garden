// What every form on the site shares: contact fields, consent, sending, and
// the receipt. A form stays exactly as the guest left it until the server
// confirms. The same request tried again carries the same number, so it never
// arrives twice; a changed one carries a new number, so the change arrives.
import {L,t,each,escape,langs,language,inLanguage} from './i18n.js';
import {DEMO} from './env.js';
import {site} from './config.js';
import {href,titleOf} from './routes.js';
import {ico} from './icons.js';
import {post,newRequest} from './send.js';
import {reportSent} from './track.js';

// Kept only while this page is open, so a second form is quicker to fill in.
const known={name:'',phone:'',email:''};
const optional={email:'Имейл (по избор)|Email (optional)|E-mail (opțional)'};
export const contactFields=({email='',phone='required',wish='',rows=2}={})=>`
 <div class="two"><label>${L('Име|Name|Nume')}<input name="name" autocomplete="name" maxlength="90" required value="${escape(known.name)}"></label>
 <label>${L(phone?'Телефон|Phone|Telefon':'Телефон (по избор)|Phone (optional)|Telefon (opțional)')}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" ${phone?'required':''} value="${escape(known.phone)}"></label></div>
 ${email?`<label>${L(email==='required'?'Имейл|Email|E-mail':optional.email)}<input name="email" type="email" autocomplete="email" maxlength="125" ${email==='required'?'required':''} value="${escape(known.email)}"></label>`:''}
 ${wish?`<label>${L(wish)}<textarea name="wish" rows="${rows}" maxlength="1000"></textarea></label>`:''}`;
export const sendFields=button=>`
 <label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <label class="agree"><input type="checkbox" name="consent" required><span>${L('Съгласявам се да използвате данните ми, за да ми отговорите.|You may use my details to answer me.|Sunt de acord să folosiți datele mele pentru a-mi răspunde.')} <a href="${inLanguage(href('privacy'))}" target="_blank" rel="noopener">${L(titleOf('privacy'))}</a></span></label>
 <div class="formError" role="alert" hidden></div>
 <button class="darkbtn" type="submit">${L(button)}</button>`;

const call=(who)=>`<a href="tel:${site.phone}">${ico('call',17)}${['0896 100 100','+359 896 100 100','+359 896 100 100'][language()]}</a>`;
const problems={
 check:'Проверете отбелязаните полета.|Please check the highlighted fields.|Verificați câmpurile marcate.',
 busy:'Получихме няколко заявки от вас за кратко време. Обадете ни се, за да продължим.|We received several requests from you in a short time. Please call us to continue.|Am primit mai multe cereri de la dvs. în scurt timp. Sunați-ne pentru a continua.',
 offline:'Няма връзка с интернет. Попълненото не се губи. Опитайте пак, когато връзката се върне, или ни се обадете.|You are offline. Nothing you typed is lost. Try again when you are back online, or call us.|Nu aveți conexiune la internet. Ce ați completat s-a păstrat. Încercați din nou sau sunați-ne.',
 failed:'Заявката не стигна до нас. Попълненото не се губи. Опитайте пак или ни се обадете.|Your request did not reach us. Nothing you typed is lost. Try again or call us.|Cererea nu a ajuns la noi. Ce ați completat s-a păstrat. Încercați din nou sau sunați-ne.'
};
const fieldNotes={
 blank:'Попълнете полето.|Please fill in this field.|Completați câmpul.',
 phone:'Проверете телефонния номер.|Check the phone number.|Verificați numărul de telefon.',
 email:'Проверете имейла.|Check the email address.|Verificați adresa de e-mail.',
 agree:'Отбележете, че сте съгласни.|Please tick the box to agree.|Bifați că sunteți de acord.',
 later:'Изберете по-късна дата.|Choose a later date.|Alegeți o dată mai târzie.',
 earlier:'Изберете по-ранна дата.|Choose an earlier date.|Alegeți o dată mai apropiată.',
 quarter:'Часовете са през 15 минути, например 19:15 или 19:30.|Choose a quarter hour, such as 19:15 or 19:30.|Alegeți o oră fixă sau la sfert, de exemplu 19:15 sau 19:30.',
 server:'Проверете това поле.|Check this field.|Verificați acest câmp.'
};
// The browser says these in its own language; we say them in the page's.
function whatIsWrong(el){
 const v=el.validity,number=el.type==='number';
 return el.type==='checkbox'?fieldNotes.agree:v.valueMissing&&!v.badInput?fieldNotes.blank:v.typeMismatch?fieldNotes.email:
  v.rangeOverflow?number?each(x=>x('Най-много|At most|Cel mult')+' '+el.max+'.'):fieldNotes.earlier:
  v.rangeUnderflow?number?each(x=>x('Най-малко|At least|Cel puțin')+' '+el.min+'.'):fieldNotes.later:
  v.stepMismatch&&el.type==='time'?fieldNotes.quarter:fieldNotes.server
}
const mark=(el,text)=>{el.setCustomValidity(t(text));el.setAttribute('aria-invalid','true');el.reportValidity()};
/** Shows the first thing that is wrong in this part of a form, if any. */
export function complaint(scope){
 const wrong=[...scope.querySelectorAll('input,select,textarea')].find(el=>!el.disabled&&!el.checkValidity());
 if(wrong)mark(wrong,wrong.validity.customError?wrong.validationMessage:whatIsWrong(wrong));
 return !!wrong
}
// Any change clears every complaint: a guest told that the hour is past may
// change the day instead, and one asked for a phone may leave an e-mail.
export function forgive(form,more){
 form.noValidate=true;
 form.addEventListener('input',e=>{for(const el of form.elements){el.setCustomValidity?.('');el.removeAttribute('aria-invalid')}more?.(e)})
}
export const phoneLooksRight=v=>/^[+()\d .\/-]+$/.test(v)&&/^\d{6,15}$/.test(v.replace(/\D/g,''));

/**
 * form   the <form>; it must contain sendFields()
 * build  (fields) => {type,details,...} what goes to the server
 * check  (elements) => [element,text] when something does not add up
 * done   (answer,sent) => shows the receipt
 * scope  the part of the form to check, when only its last step sends
 * ready  () => false while an earlier step is on show
 */
export function wireForm(form,{build,check,done,path='/api/enquiry.php',scope=form,ready=()=>true}){
 const f=form.elements,opened=Date.now();
 let request=newRequest(),tried='',busy=false;
 const error=scope.querySelector('.formError'),button=form.querySelector('.darkbtn[type=submit]');
 const complain=(text,phone=false)=>{error.innerHTML=L(text)+(phone?' '+call():'');error.hidden=false;error.scrollIntoView({block:'nearest'})};
 forgive(form,()=>{error.hidden=true});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!ready())return;
  for(const n of ['name','phone','email'])if(f[n])f[n].value=f[n].value.trim();
  const blank=[...scope.querySelectorAll('input[required],textarea[required]')].find(el=>!el.disabled&&el.type!=='checkbox'&&!el.value.trim()&&!el.validity.badInput);
  if(blank){mark(blank,fieldNotes.blank);return}
  if(f.phone.value&&!phoneLooksRight(f.phone.value)){mark(f.phone,fieldNotes.phone);return}
  if(complaint(scope))return;
  const issue=check?.(f);
  if(issue){mark(...issue);return}
  Object.assign(known,{name:f.name.value,phone:f.phone.value||known.phone,email:f.email?.value||known.email});
  busy=true;button.disabled=true;form.setAttribute('aria-busy','true');
  const before=button.innerHTML;button.innerHTML=L('Изпращаме…|Sending…|Se trimite…');
  const said={contact:{name:f.name.value,phone:f.phone.value,email:f.email?.value||''},...build(f)},words=JSON.stringify(said);
  // The last try may have arrived although its answer did not. The same words
  // keep their number, so they arrive once; changed ones are a new request.
  if(tried&&tried!==words)request=newRequest();
  tried=words;
  const sent={
   request,lang:langs[language()],page:location.pathname+(new URLSearchParams(location.search).get('for')==='corporate'?'?for=corporate':''),
   elapsed:Math.round((Date.now()-opened)/1000),website:f.website.value,consent:f.consent.checked,...said
  };
  const answer=await post(path,sent);
  busy=false;button.disabled=false;button.innerHTML=before;form.removeAttribute('aria-busy');
  if(answer.state==='sent'||answer.state==='demo'){
   // What the guest sends from here on is a new request, not this one again.
   request=newRequest();tried='';
   if(answer.state==='sent')reportSent(sent);
   done(answer,sent);return
  }
  if(answer.state==='check'){
   const el=Object.keys(answer.fields).map(k=>f[k.split('.').pop()]).find(x=>x?.setCustomValidity);
   complain(problems.check,true);
   if(el)mark(el,fieldNotes.server);
   return
  }
  complain(problems[answer.state],true)
 })
}

/** The same receipt after every form: what we have, what happens next, and
 *  what is not settled yet. `state` is the sentence that keeps "we have your
 *  request" apart from "it is confirmed". */
export function receiptHtml({title,state,rows=[],after=''},answer){
 const demo=answer.state==='demo';
 return `<div class="modaltext receipt"><p class="eyebrow">RAYA GARDEN${demo?'':` &nbsp; / &nbsp; ${L('Номер|Number|Număr')} ${escape(answer.reference)}`}</p>
 <h2>${L(title)}</h2>
 ${demo?`<p class="receiptNote demoNote">${L('Това е пробно копие на сайта. Нищо не е изпратено. Така ще изглежда отговорът след изпращане.|This is a trial copy of the site. Nothing was sent. This is how the reply will look.|Aceasta este o copie de probă. Nu s-a trimis nimic. Așa va arăta răspunsul.')}</p>`:''}
 ${answer.sandbox?`<p class="receiptNote demoNote">${L('Това е пробно копие на сайта. Заявката е записана само в него и не е изпратена до хотела.|This is a trial copy of the site. Your request is saved only here and was not sent to the hotel.|Aceasta este o copie de probă a site-ului. Cererea este salvată doar aici și nu a fost trimisă hotelului.')}</p>`:''}
 <p class="receiptNote">${ico('bell',22)}<span>${L(state)}</span></p>
 ${!demo&&answer.notified===false?`<p class="receiptNote warn">${ico('call',22)}<span>${L('Записахме заявката, но може да я видим с малко закъснение. Ако е спешно, обадете ни се и ни кажете номера ѝ.|We saved your request but may see it a little later than usual. If it is urgent, call us and give us its number.|Am salvat cererea, dar s-ar putea să o vedem puțin mai târziu. Dacă este urgent, sunați-ne și spuneți-ne numărul ei.')}</span></p>`:''}
 <div class="receiptRows">${rows.map(([k,v])=>`<div class="datum"><span>${L(k)}</span><b>${v}</b></div>`).join('')}</div>
 ${after}
 <p class="receiptCall">${L('Ако нещо се промени, обадете ни се.|If anything changes, call us.|Dacă se schimbă ceva, sunați-ne.')} ${call()}</p>
 <button type="button" class="darkbtn" data-close>${L('Готово|Done|Gata')}</button></div>`
}
export const phoneRow=sent=>['Телефон|Phone|Telefon',escape(sent.contact.phone)];
