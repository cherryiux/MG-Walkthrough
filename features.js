import {initChecklistEditor} from './checklist-editor.js?v=13';
import {EXTRA_PRESETS,MARKET} from './catalog.mjs?v=13';
import {clientMatches,loadClient,saveClient,searchKey} from './clients.mjs?v=13';
import {TYPES,FREQUENCIES,calculate,money,cents} from './pricing.mjs?v=13';

export function initFeatures(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape;
 document.querySelector('.header-inner nav').insertAdjacentHTML('afterbegin','<button type="button" class="nav-button" data-action="clients">Clients</button>');
 const client=$('client');client.placeholder='Client name or search saved clients';client.setAttribute('role','combobox');client.setAttribute('aria-autocomplete','list');client.setAttribute('aria-expanded','false');client.setAttribute('aria-controls','clientSuggestions');
 document.querySelector('.client-card').insertAdjacentHTML('beforeend','<div id="clientSuggestions" class="client-suggestions" role="listbox" aria-label="Saved clients" hidden></div><p id="clientAgreementHint" class="hint" hidden></p>');
 document.querySelector('#clientDialog .dialog-footer').insertAdjacentHTML('afterbegin','<button type="button" class="btn secondary" data-action="saveClient" id="saveClientButton">Save client profile</button>');
 document.querySelector('#clientDialog .dialog-body').insertAdjacentHTML('beforeend','<p class="hint">Save this client to remember the agreed price, frequency, extras, scope, address, and notes on this device. Changing a quote does not update the saved agreement until you save it.</p>');
 $('cleanTypes').insertAdjacentHTML('afterend','<div class="cleaning-tools"><button type="button" class="included-button" data-action="included">What’s included? <span aria-hidden="true">›</span></button><button type="button" class="text-button" data-action="market">Local prices</button></div>');
 $('dialogs').insertAdjacentHTML('beforeend',`
 <dialog id="clientsDialog" class="wide-dialog"><div class="dialog-heading"><h2>Client book</h2><button type="button" class="close" data-close aria-label="Close client book">×</button></div><div class="dialog-body"><label for="clientSearch">Find a client or address</label><input id="clientSearch" type="search" placeholder="Name, phone, or address"><div id="clientList"></div><p class="hint">Profiles and agreements are saved only in this browser. Export a backup from Saved before clearing browser data or changing devices.</p></div></dialog>
 <dialog id="includedDialog" class="wide-dialog"></dialog>
 <dialog id="marketDialog" class="wide-dialog"><div class="dialog-heading"><div><p class="eyebrow">PUBLISHED LOCAL REFERENCES</p><h2>Compare local prices</h2></div><button type="button" class="close" data-close aria-label="Close local prices">×</button></div><div class="dialog-body"><form id="marketForm"><div class="fields two"><div><label for="marketZip">ZIP code</label><input id="marketZip" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required></div><div><label for="marketType">Cleaning type</label><select id="marketType">${Object.entries(TYPES).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></div><div class="full"><label for="marketBand">Comparable home size</label><select id="marketBand"><option value="">Choose a home size</option>${MARKET.bands.map(b=>`<option value="${b.id}">${b.label}</option>`).join('')}</select></div></div><button type="submit" class="btn secondary">Compare references</button></form><div id="marketResults"></div></div></dialog>`);
 document.querySelector('#settingsForm .dialog-body').insertAdjacentHTML('beforeend','<section id="extraPresetSettings"><h3>Extra preset prices</h3><p class="hint">Set these once. Each added extra starts with your saved price; job-specific changes do not overwrite defaults. Window prices are per window; other fees are per job or appliance.</p><div id="extraPresetFields" class="fields two"></div></section>');
 $('fridgeSettings').nextElementSibling.insertAdjacentElement('afterend',$('extraPresetSettings'));
 $('baseSettings').previousElementSibling.previousElementSibling.id='pricingSettingsHeading';
 const checklistUI=initChecklistEditor(ctx);
 const quoteLabel=d=>{const r=calculate(d);return r.missing.length?'Price not quoted':money(r.total)+' / visit';};
 function renderHints(){const profile=ctx.office().clients.find(p=>p.id===ctx.draft().clientId);$('clientAgreementHint').hidden=!profile;if(profile)$('clientAgreementHint').textContent='Saved terms: '+quoteLabel(profile.agreement)+' · '+FREQUENCIES[profile.agreement.frequency].label;$('saveClientButton').textContent=profile?'Update saved terms':'Save client profile';}
 function hideSuggestions(){client.setAttribute('aria-expanded','false');$('clientSuggestions').hidden=true;}
 function suggestions(){const query=client.value.trim(),matches=query?clientMatches(ctx.office().clients,query).slice(0,6):[];client.setAttribute('aria-expanded',String(matches.length>0));$('clientSuggestions').hidden=!matches.length;$('clientSuggestions').innerHTML=matches.map(p=>`<button type="button" role="option" aria-selected="false" data-action="loadClient" data-id="${e(p.id)}"><strong>${e(p.agreement.client)}</strong><small>${e(p.agreement.address||FREQUENCIES[p.agreement.frequency].label)} · ${e(quoteLabel(p.agreement))}</small></button>`).join('');}
 function renderClients(){const profiles=clientMatches(ctx.office().clients,$('clientSearch').value);$('clientList').innerHTML=profiles.length?profiles.map(p=>`<div class="record"><button type="button" class="record-open" data-action="clientInfo" data-id="${e(p.id)}"><strong>${e(p.agreement.client)}</strong><small>${e(p.agreement.address||FREQUENCIES[p.agreement.frequency].label)}<br>${e(quoteLabel(p.agreement))} · ${p.agreement.extras.length} extras</small></button><button type="button" class="remove" data-action="deleteClient" data-id="${e(p.id)}" aria-label="Delete client ${e(p.agreement.client)}">Delete</button></div>`).join(''):'<p class="hint">No matching clients. Enter the client name in the walkthrough, then use Details → Save client profile.</p>';}
 function loadAgreement(id){const profile=ctx.office().clients.find(p=>p.id===id);if(!profile)return;ctx.replaceDraft(loadClient(profile));hideSuggestions();if($('clientsDialog').open)$('clientsDialog').close();ctx.message('Saved agreement loaded. Use Undo to return to the previous draft.');}
 function renderMarket(){
  const zip=$('marketZip').value,type=$('marketType').value,band=MARKET.bands.find(b=>b.id===$('marketBand').value);
  if(zip!==MARKET.zip){$('marketResults').innerHTML=`<p class="notice">There are no verified saved references for ${e(zip)} yet. This release includes Clovis / Fresno references for 93612.</p><a class="text-button" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?q=${encodeURIComponent('house cleaning published prices '+zip)}">Research published prices for this ZIP ↗</a>`;return;}
  const range=band?.[type],base=cents(ctx.draft().basePrice);
  let comparison='';if(range&&type===ctx.draft().cleanType&&base!==null){const low=range[0]*100,high=range[1]*100;comparison=base<low?'Your base quote is '+money(low-base)+' below this provider’s published range.':base>high?'Your base quote is '+money(base-high)+' above this provider’s published range.':'Your base quote is within this provider’s published range.';}
  $('marketResults').innerHTML=`<h3>${MARKET.area} · ${MARKET.zip}</h3><p class="hint">Checked ${MARKET.checked}. Saved published examples, not a ZIP-code average or a live market feed. No client information is sent for this comparison.</p>${range?`<div class="market-reference"><strong>${money(range[0]*100)}–${money(range[1]*100)}</strong><span>New Star Cleaning · ${e(TYPES[type])}</span><small>${e(band.label)} · one-time, standard-condition home</small></div>${comparison?`<p>${e(comparison)}</p>`:''}`:`<p class="hint">${type==='construction'?'No verified post-construction range is saved.':'Choose a comparable home size above to see the published range.'}</p>`}<p class="hint">Compare your main cleaning price before repeat discounts. Extras, condition, included work, staffing, and travel can change the quote. These examples do not determine whether you are undercharging or overcharging.</p><div class="market-sources">${MARKET.sources.map(s=>`<p><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.name} ↗</a><small>${e(s.detail)}</small></p>`).join('')}</div>`;
 }
 $('clientSearch').addEventListener('input',renderClients);
 document.addEventListener('input',event=>{if(event.target!==client)return;const d=ctx.draft(),profile=ctx.office().clients.find(p=>p.id===d.clientId);if(profile&&searchKey(profile.agreement.client)!==searchKey(d.client)){d.clientId=null;ctx.persist();}renderHints();suggestions();});
 client.addEventListener('keydown',event=>{if(event.key==='Escape')hideSuggestions();if(event.key==='ArrowDown'&&!$('clientSuggestions').hidden){event.preventDefault();$('clientSuggestions').querySelector('button')?.focus();}});
 $('clientSuggestions').addEventListener('keydown',event=>{if(event.key==='Escape'){hideSuggestions();client.focus();}else if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();const options=[...$('clientSuggestions').querySelectorAll('button')],index=options.indexOf(document.activeElement);options[(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length]?.focus();}});
 document.addEventListener('click',event=>{if(!event.target.closest('.client-card'))hideSuggestions();});
 $('marketForm').addEventListener('submit',event=>{event.preventDefault();const next={...ctx.office(),settings:{...ctx.office().settings,marketZip:$('marketZip').value}};ctx.saveOffice(next);renderMarket();});
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-action]');if(!button)return;const {action,id}=button.dataset;
  if(action==='clients'){renderClients();$('clientsDialog').showModal();}
  else if(action==='saveClient'){
   try{const d=ctx.draft(),existing=ctx.office().clients.find(p=>searchKey(p.agreement.client)===searchKey(d.client)&&searchKey(p.agreement.address)===searchKey(d.address)),profileId=d.clientId||existing?.id||ctx.uid();
    if(!d.clientId&&existing&&!confirm('Update the saved agreement for '+d.client+' at this address?'))return;
    const clients=saveClient(ctx.office().clients,d,profileId);if(ctx.saveOffice({...ctx.office(),clients})){d.clientId=profileId;d.pricingMode='manual';d.adjustmentCents=0;ctx.persist();ctx.refresh();renderHints();ctx.message('Client agreement saved on this device.');$('clientDialog').close();}
   }catch(error){alert(error.message);}
  }
  else if(action==='loadClient')loadAgreement(id);
  else if(action==='deleteClient'){const profile=ctx.office().clients.find(p=>p.id===id);if(profile&&confirm('Delete this saved client profile? Saved invoices and estimates will remain.')){if(ctx.saveOffice({...ctx.office(),clients:ctx.office().clients.filter(p=>p.id!==id)})){if(ctx.draft().clientId===id){ctx.draft().clientId=null;ctx.persist();}renderClients();renderHints();}}}
  else if(action==='included')checklistUI.open();
  else if(action==='prices')ctx.showSettings('extras');
  else if(action==='market'){$('marketZip').value=ctx.office().settings.marketZip;$('marketType').value=ctx.draft().cleanType;renderMarket();$('marketDialog').showModal();}
 });
 return {
  loadAgreement,
  openClients(){renderClients();$('clientsDialog').showModal();},
  openMarket(){document.querySelector('[data-action="market"]').click();},
  openChecklist(){checklistUI.open(true);},
  render(){renderHints();hideSuggestions();if($('clientsDialog').open)renderClients();},
  renderSummary:renderHints,
  settingsOpened(){$('extraPresetFields').innerHTML=EXTRA_PRESETS.filter(p=>!['fridge','oven'].includes(p.id)).map(p=>`<div><label for="preset-${p.id}">${p.name} · ${p.unit} ($)</label>${ctx.priceInput(`id="preset-${p.id}" name="preset-${p.id}"`,ctx.office().settings.extraPrices[p.id],'Set default')}</div>`).join('');},
  settingsValues(form){return Object.fromEntries(EXTRA_PRESETS.filter(p=>!['fridge','oven'].includes(p.id)).map(p=>[p.id,String(form.get('preset-'+p.id)||'')]));}
 };
}
