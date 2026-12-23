import {ROUNDING,calculate,money,roomDescriptions,bedPolicyText,floorDescription,cleaningService} from './pricing.mjs?v=24';

import {frequencyLabel} from './quote-rules.mjs?v=24';
import {documentScope} from './customer-documents.mjs?v=24';

export function initWorkspaceUI(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape;
 const titles={business:'Business information',methods:'Pricing method & minimum',house:'House cleaning prices',businessRates:'Commercial & turnover prices',cleanings:'Cleaning types & recurring visits',extras:'Window prices',customer:'What your client sees',invoices:'What your client sees on invoices',multipliers:'Service & condition multipliers',order:'Organize extras',rounding:'Total rounding'};
 const groups=[
  {title:'Pricing',links:[['methods','Set residential pricing methods and minimums'],['house','Set room rates and choose which counters appear'],['businessRates','Set office and short-term rental rates'],['multipliers','Set service and condition multipliers'],['rounding','Choose how totals round']]},
  {title:'Services',links:[['cleanings','Choose your services and repeat-visit discounts'],['order','Set prices, add presets, and change their order'],['extras','Set rates for the window tally'],['checklists','Edit what each cleaning includes']]},
  {title:'Client documents',links:[['customer','Choose what appears on estimates'],['invoices','Show the cleaning details or just the cleaning type and price'],['business','Update your contact and payment details']]}
 ];
 const pageTitle=document.querySelector('.page-title');pageTitle.remove();
 const nav=document.querySelector('.header-inner nav'),saved=nav.querySelector('[data-action="records"]'),clients=nav.querySelector('[data-action="clients"]');
 nav.insertAdjacentHTML('afterbegin','<button type="button" class="nav-button" data-action="resetDraft">Reset</button>');
 $('extraPresets').insertAdjacentHTML('beforebegin','<p class="hint">Add only work charged separately from this cleaning’s checklist.</p>');
 $('dialogs').insertAdjacentHTML('beforeend',`<dialog id="settingsDrawer" class="settings-drawer" aria-labelledby="drawerTitle"><div class="dialog-heading"><h2 id="drawerTitle">Menu</h2><button class="close" type="button" data-close aria-label="Close menu">×</button></div><div class="drawer-body"><button type="button" data-drawer="new">New walkthrough</button><div id="drawerRecords"></div><button type="button" data-action="market">Local prices</button><button type="button" data-drawer="included">What’s included?</button><button type="button" data-drawer="settings">Settings <span aria-hidden="true">›</span></button></div></dialog>
 <dialog id="clientInfoDialog" class="wide-dialog"><div class="dialog-heading"><h2>Client information</h2><button class="close" type="button" data-close aria-label="Close client information">×</button></div><div class="dialog-body" id="clientInfoBody"></div><div class="dialog-footer"><button class="btn" type="button" id="clientInfoLoad">Load agreed terms</button></div></dialog>`);
 $('drawerRecords').append(clients,saved);
 for(const b of [clients,saved,$('settingsDrawer').querySelector('[data-action=market]')])b.addEventListener('click',()=>$('settingsDrawer').close());
 const page=$('settingsPage'),form=$('settingsForm');
 const body=form.querySelector('.dialog-body'),business=$('businessName').parentElement.parentElement,base=$('baseSettings'),legacyWindow=$('windowDefault').closest('.fields'),room=$('roomRateFields'),floorRate=$('floorRateSettings'),service=$('serviceFactorFields'),condition=$('conditionFactorFields'),baseRound=$('room-round');
 const options=Object.entries(ROUNDING).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
 page.insertAdjacentHTML('afterbegin',`
  <header class="settings-page-header"><div class="settings-page-bar">
   <button type="button" class="btn outline" id="settingsCategories" hidden>← All settings</button>
   <h1 id="settingsTitle" tabindex="-1">Settings</h1>
   <button type="button" class="btn outline" id="leaveSettings">Walkthrough</button>
  </div></header>`);
 body.innerHTML=`<div class="settings-layout">
  <nav id="settingsIndex" aria-label="Settings categories">
   ${groups.map(group=>`<section class="settings-nav-group"><h2>${group.title}</h2>
    ${group.links.map(([key,description])=>`<button type="button" data-setting-link="${key}"><span><strong>${titles[key]||'Service checklists'}</strong><small>${description}</small></span><span aria-hidden="true">›</span></button>`).join('')}
   </section>`).join('')}
  </nav>
  <div id="settingsContent" hidden>
   ${Object.entries(titles).map(([key,title])=>`<section class="settings-section" data-settings-section="${key}" hidden><h2 tabindex="-1">${title}</h2></section>`).join('')}
  </div>
 </div>`;
 form.querySelector('.dialog-footer').className='settings-page-footer';
 form.querySelector('.settings-page-footer').insertAdjacentHTML('afterbegin','<span id="settingsStatus" role="status"></span>');
 const section=key=>body.querySelector(`[data-settings-section="${key}"]`);
 section('business').append(business);
 section('house').insertAdjacentHTML('beforeend','<p class="hint">Editable room weights calibrated to the saved 93612 references. These are starting assumptions for your business. Only selected rooms are priced.</p>');section('house').append(room,floorRate);section('house').insertAdjacentHTML('beforeend','<label for="room-round">Calculated base rounding</label>');section('house').append(baseRound);section('house').insertAdjacentHTML('beforeend','<h3>Reference home prices · optional</h3><p class="hint">3 bedrooms, 2 bathrooms, 1 kitchen, and 1 living/dining area. Leave blank to use the room model.</p>');section('house').append(base);
 section('extras').append(legacyWindow);
 section('multipliers').insertAdjacentHTML('beforeend','<p class="hint">Multiply the room-based cleaning price by service type and home condition. Extras keep their own prices.</p><h3>Service type</h3>');section('multipliers').append(service);section('multipliers').insertAdjacentHTML('beforeend','<h3>Home condition</h3>');section('multipliers').append(condition);
 section('rounding').insertAdjacentHTML('beforeend',`<label for="defaultRounding">Default for new walkthroughs</label><select id="defaultRounding" name="roundingMode">${options}</select><p class="hint">Rounding applies after the cleaning discount and extras. Change rounding for the current quote in Price details.</p>`);
 let previousScroll=0,returnFocus=null;
 function showSection(key){
  const selected=Object.hasOwn(titles,key)?key:null;
  $('settingsContent').hidden=!selected;
  $('settingsCategories').hidden=!selected;
  page.classList.toggle('section-open',Boolean(selected));
  body.querySelectorAll('[data-settings-section]').forEach(s=>s.hidden=s.dataset.settingsSection!==selected);
  $('settingsIndex').querySelectorAll('button').forEach(button=>{
   if(button.dataset.settingLink===selected)button.setAttribute('aria-current','true');
   else button.removeAttribute('aria-current');
  });
  window.scrollTo(0,0);
  (selected?section(selected).querySelector('h2'):$('settingsTitle')).focus({preventScroll:true});
 }
 function openSettings(key){
  if(page.hidden){
   previousScroll=window.scrollY;
   returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
   if(!history.state?.settings)history.pushState({settings:true},'');
   $('app').hidden=true;
   page.hidden=false;
  }
  $('defaultRounding').value=ctx.office().settings.roundingMode;
  $('settingsStatus').textContent='';
  showSection(key);
 }
 function closeSettings(){
  if($('includedDialog').open)$('includedDialog').close();
  page.hidden=true;
  $('app').hidden=false;
  window.scrollTo(0,previousScroll);
  const target=returnFocus?.isConnected&&!returnFocus.closest('dialog')?returnFocus:nav.querySelector('[data-action="settings"]');
  target?.focus({preventScroll:true});
 }
 $('leaveSettings').addEventListener('click',()=>{
  if(history.state?.settings)history.back();
  else closeSettings();
 });
 window.addEventListener('popstate',()=>{
  if(history.state?.settings&&page.hidden)ctx.showSettings();
  else if(!history.state?.settings&&!page.hidden)closeSettings();
 });
 $('settingsCategories').addEventListener('click',()=>showSection());
 $('settingsIndex').addEventListener('click',event=>{
  const key=event.target.closest('[data-setting-link]')?.dataset.settingLink;
  if(key==='checklists')ctx.featureUI.openChecklist(true);
  else if(key)showSection(key);
 });
 form.addEventListener('input',()=>{$('settingsStatus').textContent='';});
 $('settingsForm').addEventListener('invalid',event=>{
  const field=event.target,settingsSection=field.closest('[data-settings-section]');
  if(settingsSection?.hidden)showSection(settingsSection.dataset.settingsSection);
  const disclosure=field.closest('details');
  if(disclosure)disclosure.open=true;
 },true);
 document.querySelector('#priceDetailsDialog .dialog-body').insertAdjacentHTML('afterbegin',`<div class="quote-rounding"><label for="quoteRounding">Round this visit’s final total</label><select id="quoteRounding">${options}</select></div>`);
 $('quoteLines').insertAdjacentHTML('afterend','<button type="button" class="text-button light" data-action="priceDetails">Price details & rounding ›</button>');
 $('quoteRounding').addEventListener('change',()=>ctx.mutate(()=>ctx.draft().roundingMode=$('quoteRounding').value));
 document.addEventListener('click',event=>{const b=event.target.closest('[data-drawer]');if(b){$('settingsDrawer').close();if(b.dataset.drawer==='new')ctx.newWalkthrough();else if(b.dataset.drawer==='settings')ctx.showSettings();else if(b.dataset.drawer==='included')ctx.featureUI.openChecklist();}
  const info=event.target.closest('[data-action="clientInfo"]');if(info){const p=ctx.office().clients.find(p=>p.id===info.dataset.id);if(!p)return;const d=p.agreement,r=calculate(d);$('clientInfoBody').innerHTML=`<h3>${e(d.client)}</h3><p class="client-info-contact">${e([d.phone,d.address].filter(Boolean).join('\n'))||'No contact details saved.'}</p><p class="client-info-price">${money(r.total)} <small>/ visit${r.missing.length?' · incomplete pricing':''}</small></p><p>${e(cleaningService(d))} · ${e(frequencyLabel(d))}</p><p>${e(roomDescriptions(d).join(' · '))}</p>${floorDescription(d)?`<p>${e(floorDescription(d))}</p>`:''}${d.bedPolicy?`<p>${e(bedPolicyText(d.bedPolicy))}</p>`:''}<h3>Agreed services & extras</h3><div class="client-info-scope">${e(documentScope(d).map(group=>group.title+'\n'+group.items.join('\n')).join('\n\n')||'No full-clean checklist included.')}</div>${d.extras.length?`<ul>${d.extras.map(x=>`<li>${e(x.name)} · ${x.quantity} × ${x.price===''?'Unquoted':money(Math.round(Number(x.price)*100))}</li>`).join('')}</ul>`:''}${d.notes?`<h3>Client notes</h3><p>${e(d.notes)}</p>`:''}<p class="hint">Load agreed terms, then use Client details to edit contact information or save updated prices.</p>`;$('clientInfoLoad').dataset.id=p.id;$('clientsDialog').close();$('clientInfoDialog').showModal();}
 });
 $('clientInfoLoad').addEventListener('click',()=>{const id=$('clientInfoLoad').dataset.id;$('clientInfoDialog').close();ctx.featureUI.loadAgreement(id);});
 function open(){$('settingsDrawer').showModal();}
 $('settingsDrawer').addEventListener('click',event=>{if(event.target===$('settingsDrawer')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
 let start=null;
 document.addEventListener('touchstart',event=>{const t=event.changedTouches[0];start=page.hidden&&!document.querySelector('dialog[open]')&&t.clientX>innerWidth-48&&!event.target.closest('input,textarea,select,.extra-shortcuts,.room-grid,.choice-grid,.frequency-grid')?{x:t.clientX,y:t.clientY}:null;},{passive:true});
 document.addEventListener('touchend',event=>{const t=event.changedTouches[0];if(start&&start.x-t.clientX>65&&Math.abs(start.y-t.clientY)<45)open();start=null;},{passive:true});
 return {
  open,openSettings,
  settingsSaved(){
   form.elements.applyPricingMethod.checked=false;
   form.elements.applyBusinessPricing.checked=false;
   $('settingsStatus').textContent='Settings saved';
  },
  renderSummary(){$('quoteRounding').value=ctx.draft().roundingMode||'none';$('settingsDrawer').querySelector('[data-drawer=included]').hidden=ctx.draft().windowsOnly;}
 };
}
