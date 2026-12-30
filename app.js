import {STORAGE_KEY,ROOMS,CONDITIONS,clone,money,cents,quantity,today,fresh,migrate,normalizeSettings,hasPricingInputs,calculate,makeDocument,normalizeRecords,roomDescriptions,floorDescription,cleaningService,bedPolicyText,offeredExtraPresets,hasConditionRates,extraRate} from './pricing.mjs?v=31';
import {EXTRA_PRESETS,isWindowExtra,orderedExtras,extraCatalog,extraFitsService,isOriginalBusinessChecklist,isPetFee} from './catalog.mjs?v=31';
import {SERVICE_CATEGORIES,categoryFor,isResidential,RENTAL_LINEN_POLICY} from './service-categories.mjs?v=31';
import {automaticBase,syncAutoPrice} from './estimator.mjs?v=31';
import {initQuoteTools} from './quote-tools.js?v=31';
import {normalizeOffice,reserveInvoiceNumber,seedInvoiceNumber,invoiceMonth,previewInvoice,issueInvoice,invoiceSequenceCorrection,updateInvoicePayment,invoiceHistory,invoiceBalance} from './clients.mjs?v=31';
import {initFeatures} from './features.js?v=31';
import {initWorkspaceUI} from './workspace-ui.js?v=31';
import {customerDocumentMarkup,customerDocumentText,customerDocumentModel,documentScope,withoutPetFees,invoiceShareTitle} from './customer-documents.mjs?v=31';
import {documentPdf,readyPdfButtons,savePdf,sharePdf,printDocument,documentLogoData} from './pdf-export.js?v=31';
import {initServiceOptions} from './service-options.js?v=31';
import {initEstimateDraftUI} from './estimate-draft-ui.js?v=31';
import {moveBedChargeToExtras} from './legacy-beds.mjs?v=31';
import {availableFrequencies,captureQuoteRules,discountPercent,frequencyLabel,frequencyOptions,commercialMonthlyTotal,MONTHLY_ESTIMATE_NOTE} from './quote-rules.mjs?v=31';
import {initQuoteSettings} from './quote-settings-ui.js?v=31';
import {initExtraSettings} from './extras-settings-ui.js?v=31';
import {initFloorScope} from './floor-scope-ui.js?v=31';
import {initRoomCounterSettings} from './room-counter-settings.js?v=31';
import {updateRoomDefaultPrices} from './room-options.mjs?v=31';
import {initTotalEditor,setMainCleaningPrice} from './total-editor.js?v=31';
import {initGoogleSync} from './google-sync.mjs?v=31';
let featureUI=null,quoteUI=null,workspaceUI=null,serviceUI=null,estimateUI=null,quoteSettingsUI=null,extraSettingsUI=null,floorUI=null,roomCounterSettings=null,totalEditor=null,googleSync=null;

const DATA_KEY='mg-cleaners-office-v1';
const $=id=>document.getElementById(id);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const priceInput=(attrs,value,placeholder='Set price',step='0.01',max='1000000')=>`<div class="money-field"><span aria-hidden="true">$</span><input type="number" min="0" max="${max}" step="${step}" inputmode="decimal" ${attrs} value="${escape(value)}" placeholder="${placeholder}"></div>`;
const field=(id,label,type='text',placeholder='')=>`<div><label for="${id}">${label}</label><input id="${id}" data-field="${id}" type="${type}" placeholder="${placeholder}" autocomplete="off"></div>`;
const section=(n,title,content,aside='',className='')=>`<section class="card ${className}"><div class="section-title"><h2>${title}</h2>${aside}</div>${content}</section>`;

$('app').innerHTML=`
<header class="masthead"><div class="header-inner"><a class="brand" href="./" aria-label="MG Cleaners home"><img class="brand-logo" src="assets/hummingbird.svg" width="54" height="42" alt=""><span>MG CLEANERS</span></a><nav aria-label="Tools"><button type="button" class="nav-button" data-action="records">Saved <span id="recordCount">0</span></button><button type="button" class="nav-button" data-action="settings" aria-haspopup="dialog">Menu</button></nav></div></header>
<main class="workspace"><div class="page-title"><h1>Walkthrough</h1><button class="btn outline" data-action="new" type="button">+ New</button></div><div id="storageWarning" class="notice" role="alert" hidden></div><div id="updateNotice" class="notice" hidden>An update is ready. <button type="button" class="text-button" data-action="refreshApp">Refresh app</button></div><div class="layout"><div class="editor">
${section('01','Client',`<div class="client-row"><label for="client" class="sr-only">Client name</label><input id="client" data-field="client" autocomplete="off" placeholder="Client name"><button type="button" class="btn outline" data-action="clientDetails" aria-haspopup="dialog">Details <span aria-hidden="true">›</span></button></div>`,'','client-card')}
${section('02','Cleaning',`<div id="cleanTypes" class="choice-grid" role="group" aria-label="Type of cleaning"></div><div class="fields two pricing-fields"><div><label for="condition">Home condition</label><select id="condition" data-field="condition"><option value="light">Light upkeep</option><option value="average">Average</option><option value="heavy">Heavy / extra attention</option></select></div><div><label for="basePrice">Main cleaning</label>${priceInput('id="basePrice" data-field="basePrice"','','Your quote')}</div></div><details class="scope"><summary>Rooms & included services</summary><p class="hint">Room counts describe the job. Set your cleaning price after inspecting the home.</p><div id="rooms" class="room-grid"></div><label for="scopeText">Included services</label><textarea id="scopeText" data-field="scopeText" placeholder="Add included services, one per line."></textarea></details><h3 class="label-heading">Frequency</h3><div id="frequencies" class="frequency-grid" role="group" aria-label="Cleaning frequency"></div><p class="hint discount-hint">Discounts on cleaning only. Extras stay full price.</p>`)}
${section('03','Extras',`<div id="extraPresets" class="extra-shortcuts" aria-label="Extra service presets"></div><div id="extras"></div><details class="scope" id="tallyDetails"><summary>Windows & counted items <span id="tallyCount"></span></summary><p class="hint">Tap to count. Enter a price per item, or 0 if included.</p><div id="standard"></div><div id="custom"></div><div class="add-row"><input id="newItem" placeholder="e.g. Blinds or patio doors" aria-label="New countable item"><button class="btn secondary" type="button" data-action="addItem">Add item</button></div></details><details class="scope custom-extra"><summary>Add another extra</summary><div class="add-row"><input id="extraName" placeholder="e.g. Inside cabinets" aria-label="Extra service name"><button class="btn secondary" type="button" data-action="addExtra">Add extra</button></div></details>`,'<button type="button" class="text-button preset-price-link" data-action="prices">Organize extras</button>')}
<details class="card compact-disclosure" id="notesDetails"><summary>Notes & invoice details <span id="notesBadge">Optional</span></summary><div class="disclosure-body"><label for="notes">Client requests & notes</label><textarea id="notes" data-field="notes" placeholder="Areas to skip, special requests…"></textarea><p class="hint">Included on the client’s document.</p><details class="scope"><summary>Private walkthrough notes</summary><label for="privateNotes" class="sr-only">Private walkthrough notes</label><textarea id="privateNotes" data-field="privateNotes" placeholder="For you only. Excluded from client documents."></textarea></details><details class="scope"><summary>Invoice details</summary><div class="fields two">${field('invoiceNumber','Invoice number <span>optional</span>','text','Monthly number when saved')}${field('dueDate','Payment due <span>optional</span>','date')}<div class="full"><label for="paymentNotes">Payment instructions</label><textarea id="paymentNotes" data-field="paymentNotes" placeholder="Accepted payment methods, payment terms…"></textarea></div></div></details></div></details>
<div class="editor-footer"><button class="text-button" type="button" data-action="undo" id="undo">↶ Undo</button><p id="status" role="status" aria-live="polite"></p></div><p class="privacy-note">Saved on this device · Export a backup in Saved.</p></div>
<aside class="quote-column" aria-label="Estimate summary"><section class="quote-card" id="quoteSummary"><p class="eyebrow">YOUR WALKTHROUGH, ADDED UP</p><div class="quote-heading"><h2>At a glance</h2><span id="frequencyBadge" class="quote-pill"></span></div><button type="button" class="quote-total editable-total" data-action="editTotal" aria-label="Edit visit total" aria-haspopup="dialog"><span id="quoteTotal">—</span><span class="total-edit-mark" aria-hidden="true">✎</span></button><p class="quote-caption">per cleaning visit</p><div class="quote-lines" id="quoteLines"></div><p class="quote-warning" id="priceWarning"></p><div id="frequencyComparison" class="comparison"></div><div class="quote-actions"><button class="btn cream" type="button" data-action="estimate">Create estimate <span aria-hidden="true">↗</span></button><button class="btn ghost" type="button" data-action="invoice">Create invoice</button><button class="text-button light" type="button" data-action="walkthrough">Save walkthrough notes</button></div></section><p class="summary-note">Clear pricing. A personal touch.<br>Made for MG Cleaners.</p></aside></div></main>
<div class="mobile-bar"><div class="mobile-total-button"><button type="button" class="editable-total" data-action="editTotal" aria-label="Edit visit total" aria-haspopup="dialog"><small>TOTAL PER VISIT</small><strong><span id="mobileTotal">—</span><span class="total-edit-mark" aria-hidden="true">✎</span></strong></button><button type="button" class="mobile-price-details" data-action="priceDetails" aria-haspopup="dialog">Price details ›</button></div><div class="mobile-actions"><button type="button" class="btn cream" data-action="estimate">Estimate ↗</button><button type="button" class="btn ghost" data-action="invoice">Invoice</button></div></div>`;

$('app').insertAdjacentHTML('afterend',`<main id="settingsPage" class="settings-page" aria-labelledby="settingsTitle" hidden><form id="settingsForm"><div class="dialog-body"><p class="hint">Defaults are starting points. Every job price is adjustable. Room pricing updates an automatic quote. Fixed client quotes and saved documents keep their agreed prices.</p><h3>Your business</h3><div class="fields"><div><label for="businessName">Business name</label><input id="businessName" name="businessName" required maxlength="200"></div><div><label for="businessContact">Contact details on documents</label><textarea id="businessContact" name="contact" placeholder="Phone, email, business address"></textarea></div><div><label for="defaultPayment">Default payment instructions</label><textarea id="defaultPayment" name="paymentNotes" placeholder="Cash / Check / Zelle"></textarea></div><div class="fields two"><div><label for="venmoHandle">Venmo handle</label><input id="venmoHandle" name="venmoHandle" maxlength="100" placeholder="@username" autocapitalize="none" spellcheck="false"></div><div><label for="cashAppHandle">Cash App handle</label><input id="cashAppHandle" name="cashAppHandle" maxlength="100" placeholder="$cashtag" autocapitalize="none" spellcheck="false"></div></div></div><h3>Optional cleaning starting prices</h3><p class="hint">Leave blank to quote each home after inspecting it.</p><div class="fields two" id="baseSettings"></div><div class="fields two"><div><label for="windowDefault">Price per window</label>${priceInput('name="window" id="windowDefault"','','Quote per job')}</div></div></div><div class="dialog-footer"><button type="submit" class="btn">Save settings</button></div></form></main>`);

$('dialogs').innerHTML=`
<dialog id="clientDialog" class="wide-dialog"><div class="dialog-heading"><h2>Client details</h2><button type="button" class="close" data-close aria-label="Close client details">×</button></div><div class="dialog-body"><div class="fields"><div class="fields two">${field('visitDate','Document date','date')}${field('serviceDate','Cleaning date <span>optional</span>','date')}</div>${field('phone','Phone or email <span>optional</span>','text','Contact details')}${field('address','Service address <span>optional</span>','text','Street address')}</div></div><div class="dialog-footer"><button type="button" class="btn" data-close>Done</button></div></dialog>
<dialog id="priceDetailsDialog" class="wide-dialog"><div class="dialog-heading"><h2>Price details</h2><button type="button" class="close" data-close aria-label="Close price details">×</button></div><div class="dialog-body price-details-body"><div id="mobileBreakdown"></div><p id="mobilePriceWarning" class="hint"></p><div id="mobileComparison"></div><div class="button-row"><button type="button" class="btn" data-action="estimate">Create estimate</button><button type="button" class="btn outline" data-action="invoice">Create invoice</button><button type="button" class="text-button" data-action="walkthrough">Save walkthrough notes</button></div></div></dialog>

<dialog id="recordsDialog" class="wide-dialog"><div class="dialog-heading"><div><p class="eyebrow">ON THIS DEVICE</p><h2>Saved estimates & invoices</h2></div><button type="button" class="close" data-close aria-label="Close saved documents">×</button></div><div class="dialog-body"><p class="hint">Saved documents keep their original prices and business details. Client data is not uploaded to GitHub.</p><label for="recordSearch">Find a document</label><input id="recordSearch" type="search" placeholder="Client name or document number"><div id="recordList"></div><section id="invoiceHistory" hidden>
  <div class="invoice-history-totals" id="invoiceHistoryTotals"></div><label for="invoicePaymentFilter">Payment status</label><select id="invoicePaymentFilter"><option value="all">All invoices</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="untracked">Payment not recorded</option></select>
  <div id="invoiceHistoryList"></div><button class="text-button" type="button" data-action="seedInvoice">Continue numbering from an existing invoice</button><button class="text-button" type="button" data-action="correctInvoiceSequence">Correct numbering after test invoices</button>
</section><div class="backup-tools"><h3>Keep a copy</h3><p class="hint">A backup includes the walkthrough, named estimate drafts, settings, clients, and saved documents. Store it somewhere private; this file is not encrypted.</p><div class="button-row"><button type="button" class="btn secondary" data-action="backup">Export backup</button><button type="button" class="btn outline" data-action="import">Restore backup</button></div><input id="backupFile" type="file" accept="application/json,.json" hidden></div></div></dialog>
<dialog id="documentDialog" class="document-dialog"><div class="dialog-heading"><h2 id="documentTitle">Document</h2><button type="button" class="close" data-close aria-label="Close document">×</button></div><div class="document-tools"><label class="document-format" for="documentFormat">PDF layout<select id="documentFormat"><option value="phone">Phone</option><option value="letter">US Letter</option></select></label><button class="btn" type="button" data-action="issueInvoice" id="issueInvoiceButton" hidden>Issue invoice</button><button class="btn" type="button" data-action="saveDocumentPdf" data-issued-only data-pdf>Save PDF</button><button class="btn secondary" type="button" data-action="shareDocumentPdf" data-issued-only data-pdf>Share PDF</button><button class="btn outline" type="button" data-action="print" data-issued-only>Print Letter</button><button class="btn secondary" type="button" data-action="share" data-issued-only>Share text</button><button class="btn outline" type="button" data-action="downloadDocument" data-issued-only>Download HTML</button><button class="text-button" type="button" data-action="convert" id="convertButton" hidden>Use for an invoice ↗</button><button class="btn outline" type="button" data-action="editInvoicePayment" id="documentPaymentButton" hidden>Payment status</button><p class="hint" data-issued-only>Save PDF creates a file directly. Share PDF opens supported sharing options. Print Letter opens the system print dialog.</p><p id="documentStatus" role="status" aria-live="polite"></p></div><article id="documentPreview" class="document-paper"></article></dialog>`;

let storageBlocked=false,initialProblem='',office, draft;
try { const raw=localStorage.getItem(DATA_KEY); const parsed=raw?JSON.parse(raw):{}; office=normalizeOffice(parsed); }
catch {storageBlocked=true;initialProblem='Saved business data could not be read. It has not been overwritten. Export a recovery backup before restoring data.';office=normalizeOffice();}
try {const saved=localStorage.getItem(STORAGE_KEY),source=saved?JSON.parse(saved):null;draft=source?migrate(source):freshWithSettings();if(source&&draft.pricingMode==='auto'&&!draft.clientId&&!draft.documentId){if(!source.roundingMode)draft.roundingMode=office.settings.roundingMode;}}
catch {storageBlocked=true;initialProblem='Your saved draft could not be read. It has not been overwritten. Export a recovery backup from Saved before restoring data.';draft=fresh();}
if(!draft.quoteRules)draft.quoteRules=captureQuoteRules(office.settings,true,draft.cleanType);
if(!draft.estimateDraftId&&!draft.clientId&&!draft.documentId&&draft.pricingMode==='auto'&&isOriginalBusinessChecklist(draft.cleanType,draft.scopeText)){
  draft.scopeText=office.settings.checklists[draft.cleanType];
}
moveBedChargeToExtras(draft,uid);
let history=[],currentDocument=null,documentIsPreview=false,invoiceIssueInProgress=false,focusSnapshot=null,editedInput=null;
const message=text=>{$('status').textContent=text;};
function warn(text){$('storageWarning').hidden=false;$('storageWarning').textContent=text;}
function write(key,value){if(storageBlocked){warn(initialProblem||'Saving is unavailable. Export a backup before closing.');return false;}try{localStorage.setItem(key,JSON.stringify(value));googleSync?.localChanged();return true;}catch{warn('Browser storage is unavailable or full. Your latest changes are not saved. Export a backup before closing.');return false;}}
async function withInvoiceOffice(action){
  const run=()=>{
    if(storageBlocked){warn(initialProblem||'Saving is unavailable.');return;}
    try{const raw=localStorage.getItem(DATA_KEY);if(raw)office=normalizeOffice(JSON.parse(raw));}
    catch{alert('Saved invoices could not be read. Export a recovery backup before continuing.');return;}
    return action();
  };
  if(navigator.locks?.request)return navigator.locks.request('mg-cleaners-invoice-register',run);
  return run();
}
function persist(){if(!draft.quoteRules)draft.quoteRules=captureQuoteRules(office.settings,true,draft.cleanType);moveBedChargeToExtras(draft,uid);syncAutoPrice(draft,office.settings);write(STORAGE_KEY,draft);}
function remember(snapshot=draft){history.push(clone(snapshot));if(history.length>50)history.shift();$('undo').disabled=false;}
function commitMutation(fn){remember();fn();persist();render();}
function uid(){return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function startNewWalkthrough(){if(confirm('Start a new walkthrough? Saved documents will stay in Saved. Copy or save the current walkthrough first if needed.')){commitMutation(()=>draft=freshWithSettings(categoryFor(draft.cleanType)));message('Ready for the next client.');window.scrollTo({top:0,behavior:'smooth'});}}
function freshWithSettings(category='residential'){
  const d=fresh(),settings=office.settings;
  d.cleanType=category==='residential'?settings.enabledTypes[0]:Object.keys(SERVICE_CATEGORIES[category].types)[0];
  d.quoteRules=captureQuoteRules(settings,false,d.cleanType);
  d.pricingMethod=d.quoteRules.method;
  d.teamSize='1';
  d.roundingMode=settings.roundingMode;
  d.windowPrice=settings.window;
  d.paymentNotes=settings.paymentNotes;
  d.scopeText=settings.checklists[d.cleanType];
  for(const key of Object.keys(d.rooms))d.rooms[key]=0;
  return d;
}

function switchService(category){
  const current=categoryFor(draft.cleanType);
  if(!Object.hasOwn(SERVICE_CATEGORIES,category)||current===category)return;
  const previous=draft;
  const editedScope=previous.scopeText!==office.settings.checklists[previous.cleanType];
  if((hasPricingInputs(previous)||previous.estimateDraftId||previous.clientId||previous.documentId||editedScope)
    &&!confirm('Switch services and start a new scope and price for this client? Undo restores this walkthrough.'))return;
  commitMutation(()=>{
    draft=freshWithSettings(category);
    for(const field of ['client','phone','address','visitDate','serviceDate','notes','privateNotes'])draft[field]=previous[field];
  });
  message(SERVICE_CATEGORIES[category].label+' walkthrough ready.');
}

function setCleaningType(type){
  if(draft.cleanType===type)return;
  if(draft.pricingMode==='auto')draft.adjustmentCents=0;
  draft.unitRate='';
  draft.cleanType=type;
  draft.scopeText=office.settings.checklists[type];
  if(!availableFrequencies(draft).includes(draft.frequency))draft.frequency='once';
}

function counterControls(id,name,value,room=false,action='count'){return `<div class="counter-controls"><button type="button" class="step" data-action="${action}" data-id="${escape(id)}" data-room="${room}" data-delta="-1" aria-label="Subtract one ${escape(name)}" ${value===0?'disabled':''}>−</button><span class="counter-number" aria-label="${escape(name)}: ${value}">${value}</span><button type="button" class="step plus" data-action="${action}" data-id="${escape(id)}" data-room="${room}" data-delta="1" aria-label="Add one ${escape(name)}">+</button></div>`;}
function tallyRow(id,name,price,custom=false){const n=quantity(draft.counts[id]);return `<div class="counter-row"><button type="button" class="counter-label" data-action="count" data-id="${escape(id)}" data-delta="1" aria-label="Count one ${escape(name)}">${escape(name)}<small>Tap here to add 1</small></button>${counterControls(id,name,n)}<div class="unit-price"><label for="rate-${escape(id)}">Price per item</label>${priceInput(`id="rate-${escape(id)}" data-rate="${escape(id)}"`,price,'Price')}</div>${custom?`<button type="button" class="remove" data-action="removeItem" data-id="${escape(id)}" aria-label="Remove ${escape(name)}">×</button>`:''}</div>`;}
function renderCounters(){
  serviceUI?.renderRooms();
  $('standard').innerHTML='';
  $('custom').innerHTML=draft.custom.map(item=>tallyRow(item.id,item.name,item.price,true)).join('');
  $('tallyCount').textContent='('+draft.custom.reduce((sum,item)=>sum+quantity(draft.counts[item.id]),0)+')';
}
function renderExtras(){
  const presets=orderedExtras(office.settings).filter(p=>extraFitsService(p,draft.cleanType)&&!isWindowExtra({presetId:p.id})&&!office.settings.hiddenExtras.includes(p.id));
  $('extraPresets').innerHTML=presets.map(p=>{const rate=extraRate(office.settings,p.id),amount=cents(rate);return `<button class="extra-add" type="button" data-action="${hasConditionRates(p.id)?p.id:'presetExtra'}" data-preset="${p.id}"><span class="extra-icon" aria-hidden="true">${p.icon}</span><span>${escape(p.name)}<small>${amount===null?'Set default':(hasConditionRates(p.id)?'Average ':'')+money(amount)}</small></span><span aria-hidden="true">+</span></button>`;}).join('');
  $('extras').innerHTML=draft.extras.filter(e=>!isWindowExtra(e)).map(e=>`<div class="extra-card"><div class="extra-card-head"><strong>${escape(e.name)}</strong><button type="button" class="remove" data-action="removeExtra" data-id="${escape(e.id)}" aria-label="Remove ${escape(e.name)}">Remove</button></div><div class="fields ${(hasConditionRates(e.presetId)||e.condition)?'three':'two'}">${(hasConditionRates(e.presetId)||e.condition)?`<div><label for="condition-${escape(e.id)}">Condition</label><select id="condition-${escape(e.id)}" data-extra="${escape(e.id)}" data-prop="condition">${e.condition?'':'<option value="" disabled selected>Saved rate</option>'}${Object.entries(CONDITIONS).map(([k,v])=>`<option value="${k}" ${e.condition===k?'selected':''}>${v}</option>`).join('')}</select></div>`:''}<div><label for="quantity-${escape(e.id)}">Qty</label><input id="quantity-${escape(e.id)}" data-extra="${escape(e.id)}" data-prop="quantity" type="number" min="1" max="10000" step="1" inputmode="numeric" value="${e.quantity}"></div><div><label for="price-${escape(e.id)}">${EXTRA_PRESETS.find(p=>p.id===e.presetId)?.unit==='per window'?'Price per window':'Price each'}</label>${priceInput(`id="price-${escape(e.id)}" data-extra="${escape(e.id)}" data-prop="price"`,e.price)}</div></div></div>`).join('');
}
function renderSummary(){
  syncAutoPrice(draft,office.settings);
  const r=calculate(draft),complete=r.missing.length===0,showWarning=!complete&&hasPricingInputs(draft);
  const totalNote=showWarning?r.missing.length+' price / selection needed':
    r.minimumAdjustment?'Before minimum '+money(r.unroundedTotal-r.minimumAdjustment):
    r.rounding?'Before rounding '+money(r.unroundedTotal):'';
  const frequencies=availableFrequencies(draft);
  const frequencyChoices=frequencyOptions(draft.cleanType);
  const commercial=draft.cleanType==='office'&&!draft.windowsOnly;
  const monthly=complete?commercialMonthlyTotal(draft,r.total):null;
  const amount=money(r.total); $('quoteTotal').textContent=amount;$('mobileTotal').textContent=amount;
  for(const button of document.querySelectorAll('[data-action=editTotal]')){button.setAttribute('aria-label','Edit visit total, '+amount);button.disabled=draft.windowsOnly;}
  for(const pencil of document.querySelectorAll('.total-edit-mark'))pencil.hidden=!office.settings.showPriceEditPencils;
  $('frequencyBadge').textContent=frequencyLabel(draft);
  const line=(name,value,cls='')=>`<p class="quote-line ${cls}"><span>${escape(name)}</span><strong>${escape(value)}</strong></p>`;
  $('quoteLines').innerHTML=line(draft.windowsOnly?'House cleaning base':cleaningService(draft),!draft.windowsOnly&&cents(draft.basePrice)===null?'Set price':money(r.base))+line('Extras · full price',money(r.extras))+(r.percent?line(`Cleaning discount · ${r.percent}%`,'−'+money(r.discount),'savings'):'')+(r.minimumAdjustment?line('Minimum charge increase','+'+money(r.minimumAdjustment)):'')+line('Total per visit',amount,'total');
  $('priceWarning').textContent=showWarning?`Set a price for ${r.missing.join(', ')}. Enter 0 for an included service.`:'';
  $('frequencyComparison').innerHTML=commercial||frequencies.length<2?'':'<h3>COMPARE CLEANING FREQUENCIES</h3>'+frequencies.map(key=>[key,{...frequencyChoices[key],percent:discountPercent(draft,key)}]).map(([key,f])=>`<div class="comparison-row ${key===draft.frequency?'selected':''}"><span>${f.label}${f.percent?' · −'+f.percent+'%':''}</span><strong>${(showWarning?'From ':'')+money(calculate({...draft,frequency:key}).total)}</strong></div>`).join('');
  if(r.rounding){const row=document.createElement('p');row.className='rounding-line';row.innerHTML='<span>Rounding adjustment</span><strong>'+(r.rounding>0?'+':'−')+money(Math.abs(r.rounding))+'</strong>';$('quoteLines').insertBefore(row,$('quoteLines').lastElementChild);}
  if(monthly!==null)$('quoteLines').insertAdjacentHTML('beforeend',line('Estimated monthly total',money(monthly))+`<p class="quote-monthly-note">${MONTHLY_ESTIMATE_NOTE}</p>`);
  $('mobileBreakdown').innerHTML=$('quoteLines').innerHTML;
  $('mobilePriceWarning').textContent=$('priceWarning').textContent;
  $('mobileComparison').innerHTML=$('frequencyComparison').innerHTML;
  const shortFrequency={once:'One time',four:'4 weeks',two:'2 weeks',weekly:'Weekly'};
  const selectedFrequencies=[...new Set([...frequencies,draft.frequency])];
  $('frequencies').innerHTML=commercial?'':selectedFrequencies.map(key=>[key,{...frequencyChoices[key],percent:discountPercent(draft,key)}]).map(([key,f])=>`<button type="button" class="frequency" data-action="frequency" data-value="${key}" aria-label="${f.label}${f.percent?', '+f.percent+'% off cleaning':''}" aria-pressed="${key===draft.frequency}">${shortFrequency[key]}<strong>${f.percent?'−'+f.percent+'%':'No discount'}</strong></button>`).join('');
  $('officeFrequency').innerHTML=commercial?selectedFrequencies.map(key=>`<option value="${key}">${frequencyChoices[key].label}</option>`).join(''):'';
  $('officeFrequency').value=draft.frequency;
  $('officeFrequency').disabled=selectedFrequencies.length<2;
  $('notesBadge').textContent=draft.notes||draft.privateNotes?'Notes saved':'Optional';
  $('undo').disabled=history.length===0;$('recordCount').textContent=office.records.length+office.estimateDrafts.length;featureUI?.renderSummary();quoteUI?.renderSummary();workspaceUI?.renderSummary();quoteSettingsUI?.render(draft,office.settings);
  $('mobilePriceNote').textContent=totalNote;
  $('mobilePriceNote').hidden=!totalNote;
  $('mobileMonthlyTotal').textContent=monthly===null?'':money(monthly)+' est. / month';
  $('mobileMonthlyTotal').hidden=monthly===null;
  document.querySelector('.quote-caption').textContent=showWarning?'Current subtotal · some prices or selections still needed':totalNote||'per cleaning visit';
}
function render(){
  for(const el of document.querySelectorAll('[data-field]'))el.value=draft[el.dataset.field]??'';
  const category=categoryFor(draft.cleanType);
  $('serviceCategory').value=category;
  $('rentalLinenPolicy').hidden=category!=='rental';
  document.querySelector('.rooms-heading label').textContent=category==='commercial'?'Areas to clean':'Rooms to clean';
  $('condition').labels[0].textContent=category==='residential'?'Home condition':'Condition';
  const commercial=category==='commercial'&&!draft.windowsOnly;
  const showFrequency=category==='residential';
  $('frequencies').hidden=$('frequencies').previousElementSibling.hidden=!showFrequency;
  $('officeSchedule').hidden=!commercial;
  document.querySelector('.discount-hint').hidden=!showFrequency;
  const shortTypes={standard:'Standard',deep:'Deep',move:'Move in/out',construction:'Post-build'};
  $('cleanTypes').hidden=category!=='residential';
  $('cleanTypes').innerHTML=Object.entries(SERVICE_CATEGORIES.residential.types).filter(([key])=>office.settings.enabledTypes.includes(key)||key===draft.cleanType).map(([key,label])=>`<button type="button" class="choice" data-action="type" data-value="${key}" aria-label="${label}" aria-pressed="${key===draft.cleanType}">${shortTypes[key]}</button>`).join('');
  renderCounters();renderExtras();renderSummary();featureUI?.render();quoteUI?.render();floorUI?.render();
}

function showSettings(section){
  const s=office.settings, form=$('settingsForm');form.elements.businessName.value=s.businessName;form.elements.contact.value=s.contact;form.elements.paymentNotes.value=s.paymentNotes;form.elements.venmoHandle.value=s.venmoHandle;form.elements.cashAppHandle.value=s.cashAppHandle;form.elements.window.value=s.window;
  $('baseSettings').innerHTML=Object.entries(SERVICE_CATEGORIES.residential.types).map(([k,v])=>`<div><label for="default-${k}">${v}</label>${priceInput(`id="default-${k}" name="base-${k}"`,s.basePrices[k],'Quote per job')}</div>`).join('');
  quoteUI.settingsOpened();serviceUI.settingsOpened();quoteSettingsUI.settingsOpened(s);extraSettingsUI.settingsOpened(s);roomCounterSettings.settingsOpened(s);workspaceUI.openSettings(section);
}
$('settingsForm').addEventListener('submit',event=>{
  event.preventDefault();
  const fd=new FormData(event.currentTarget),s=normalizeSettings(office.settings);
  try{
    const {optionalExtraExclusions,...presets}=extraSettingsUI.settingsValues(fd);
    Object.assign(s,quoteSettingsUI.settingsValues(fd),presets);
    s.documentOptions.optionalExtraExclusions=optionalExtraExclusions;
  }
  catch(error){alert(error.message);return;}
  for(const k of ['businessName','contact','paymentNotes','venmoHandle','cashAppHandle','window'])s[k]=String(fd.get(k)||'').trim();
  for(const k of Object.keys(SERVICE_CATEGORIES.residential.types))s.basePrices[k]=String(fd.get('base-'+k)||'');
  s.roomPricing=quoteUI.settingsValues(fd);s.roundingMode=String(fd.get('roundingMode')||'nearest10');Object.assign(s,serviceUI.settingsValues());
  s.roomCounters=roomCounterSettings.settingsValues();
  s.showPriceEditPencils=fd.has('showPriceEditPencils');
  const next={...office,settings:normalizeSettings(s)};
  if(!write(DATA_KEY,next)){alert('Settings could not be saved. Export a backup before closing.');return;}
  const previousRooms=office.settings.roomCounters;
  office=next;
  // Saved quotes and agreements retain the rates captured for that visit.
  const rooms=isResidential(draft.cleanType)&&draft.pricingMode==='auto'&&!draft.estimateDraftId&&!draft.clientId&&!draft.documentId
    ?updateRoomDefaultPrices(draft.customRooms,previousRooms,next.settings.roomCounters)
    :draft.customRooms;
  if(fd.has(isResidential(draft.cleanType)?'applyPricingMethod':'applyBusinessPricing')){
    commitMutation(()=>{
      draft.customRooms=rooms;
      const rules=captureQuoteRules(office.settings,false,draft.cleanType);
      draft.pricingMethod=rules.method;
      draft.pricingMode='auto';
      draft.adjustmentCents=0;
      draft.unitRate='';
      draft.quoteRules=isResidential(draft.cleanType)
        ?{...draft.quoteRules,method:rules.method,roomPricing:rules.roomPricing,floorRoomRate:rules.floorRoomRate,basePrices:rules.basePrices,hourlyRates:rules.hourlyRates,areaRates:rules.areaRates}
        :rules;
    });
  }else if(rooms!==draft.customRooms){
    commitMutation(()=>draft.customRooms=rooms);
  }else{persist();render();}
  workspaceUI.settingsSaved();
  message('Settings saved.');

});

$('dialogs').insertAdjacentHTML('beforeend',`<dialog class="wide-dialog" id="invoicePaymentDialog"><div class="dialog-heading"><h2>Invoice payment</h2><button class="close" type="button" data-close aria-label="Close payment">×</button></div><form id="invoicePaymentForm"><div class="dialog-body"><p id="invoicePaymentLabel"></p><label for="paymentStatus">Status</label><select id="paymentStatus"><option value="pending">Pending</option><option value="paid">Paid</option><option value="untracked">Payment not recorded</option></select><div id="paymentDateField"><label for="paidDate">Payment date (optional)</label><input type="date" id="paidDate"></div></div><div class="dialog-footer"><button class="btn" type="submit">Save payment</button></div></form></dialog>
<dialog class="wide-dialog" id="invoiceSeedDialog"><div class="dialog-heading"><h2>Continue invoice numbering</h2><button class="close" type="button" data-close aria-label="Close numbering">×</button></div><form id="invoiceSeedForm"><div class="dialog-body"><label for="lastInvoiceNumber">Last invoice number already issued</label><input id="lastInvoiceNumber" inputmode="numeric" required placeholder="122026002"><p class="hint">Enter the highest number already used for a month, including invoices from your old spreadsheet. The next invoice for that month continues from it. Later months start at 001.</p></div><div class="dialog-footer"><button class="btn" type="submit">Save last number</button></div></form></dialog>
<dialog class="wide-dialog" id="invoiceCorrectionDialog"><div class="dialog-heading"><h2>Correct invoice numbering</h2><button class="close" type="button" data-close aria-label="Close correction">×</button></div><form id="invoiceCorrectionForm"><div class="dialog-body"><div class="fields two"><div><label for="correctionMonth">Invoice month</label><input id="correctionMonth" type="month" required></div><div><label for="lastRealSequence">Last real invoice sequence</label><input id="lastRealSequence" type="number" min="0" max="999" step="1" required placeholder="2"></div></div><p class="hint">Enter only the final three digits of the last actual invoice. Enter 0 if none were issued that month.</p><div id="invoiceCorrectionReview" role="status"></div><label class="setting-check"><input type="checkbox" id="confirmUnsent" required> I confirm that all listed invoices were test copies and were never sent or given to clients.</label></div><div class="dialog-footer"><button class="btn" type="submit" id="applyInvoiceCorrection" disabled>Remove test invoices and reset number</button></div></form></dialog>`);
let paymentRecordId=null;
const paymentLabel=status=>({pending:'Pending',paid:'Paid',untracked:'Payment not recorded'})[status]||'Payment not recorded';
function renderInvoiceHistory(){
  const totals=invoiceBalance(office.records),rows=invoiceHistory(office.records,$('recordSearch').value,$('invoicePaymentFilter').value);
  $('invoiceHistoryTotals').innerHTML=`<div><small>Outstanding</small><strong>${money(totals.pending)}</strong></div><div><small>Paid</small><strong>${money(totals.paid)}</strong></div><div><small>Untracked</small><strong>${money(totals.untracked)}</strong></div>`;
  $('invoiceHistoryList').innerHTML=rows.length?rows.map(record=>{
    const payment=record.payment,number=escape(record.number),date=escape(record.draft.serviceDate||record.draft.visitDate);
    return `<div class="invoice-history-row"><button class="record-open" type="button" data-action="openRecord" data-id="${escape(record.id)}"><strong>${escape(record.draft.client)}</strong><small>${number} · ${date}</small></button><strong class="record-amount">${money(record.calculation.total)}</strong><div class="invoice-payment-row"><button class="payment-status" type="button" data-status="${payment.status}" data-action="editInvoicePayment" data-id="${escape(record.id)}">${paymentLabel(payment.status)}${payment.paidDate?' · '+escape(payment.paidDate):''} ›</button><button type="button" class="text-button" data-action="deleteRecord" data-id="${escape(record.id)}">Delete</button></div></div>`;
  }).join(''):'<p class="hint">No matching invoices.</p>';
}
function openInvoicePayment(record){
  if(record?.kind!=='invoice')return;
  paymentRecordId=record.id;
  $('invoicePaymentLabel').textContent=record.draft.client+' · '+record.number+' · '+money(record.calculation.total);
  $('paymentStatus').value=record.payment.status;
  $('paidDate').value=record.payment.paidDate;
  $('paymentDateField').hidden=record.payment.status!=='paid';
  $('invoicePaymentDialog').showModal();
}
$('invoicePaymentFilter').addEventListener('change',renderInvoiceHistory);
$('paymentStatus').addEventListener('change',()=>{$('paymentDateField').hidden=$('paymentStatus').value!=='paid';});
$('invoicePaymentForm').addEventListener('submit',event=>{
  event.preventDefault();
  withInvoiceOffice(()=>{
  if(!office.records.some(record=>record.kind==='invoice'&&record.id===paymentRecordId)){alert('This invoice is no longer in Saved.');return;}
  const records=updateInvoicePayment(office.records,paymentRecordId,{status:$('paymentStatus').value,paidDate:$('paidDate').value}),next={...office,records};
  if(!write(DATA_KEY,next))return;
  office=next;
  if(currentDocument?.id===paymentRecordId){currentDocument=records.find(record=>record.id===paymentRecordId);$('documentPaymentButton').textContent=paymentLabel(currentDocument.payment.status)+' · Edit payment';}
  renderRecords();$('invoicePaymentDialog').close();
  });
});
$('invoiceSeedForm').addEventListener('submit',event=>{
  event.preventDefault();
  withInvoiceOffice(()=>{
  try{
    const next={...office,invoiceSequences:seedInvoiceNumber(office,$('lastInvoiceNumber').value.trim())};
    if(write(DATA_KEY,next)){office=next;$('invoiceSeedDialog').close();renderInvoiceHistory();message('Invoice numbering updated.');}
  }catch(error){alert(error.message);}
  });
});
function reviewInvoiceCorrection(){
  $('confirmUnsent').checked=false;
  $('applyInvoiceCorrection').disabled=true;
  const month=$('correctionMonth').value,last=$('lastRealSequence').value;
  if(!month||last===''){$('invoiceCorrectionReview').textContent='Choose the month and last issued sequence.';return;}
  try{
    const correction=invoiceSequenceCorrection(office,month,Number(last));
    $('invoiceCorrectionReview').innerHTML=correction.removed.length?`<p>These saved invoices will be removed:</p><ul>${correction.removed.map(record=>`<li>${escape(record.number)} · ${escape(record.draft.client)} · ${money(record.calculation.total)}</li>`).join('')}</ul>`:'<p>There are no saved test records to remove. The monthly counter will be reset.</p>';
    $('applyInvoiceCorrection').disabled=false;
  }catch(error){$('invoiceCorrectionReview').textContent=error.message;}
}
$('correctionMonth').addEventListener('input',reviewInvoiceCorrection);
$('lastRealSequence').addEventListener('input',reviewInvoiceCorrection);
$('invoiceCorrectionForm').addEventListener('submit',event=>{
  event.preventDefault();
  if(!$('confirmUnsent').checked)return;
  const month=$('correctionMonth').value,last=Number($('lastRealSequence').value);
  withInvoiceOffice(()=>{
    try{
      const correction=invoiceSequenceCorrection(office,month,last);
      const list=correction.removed.map(record=>record.number+' · '+record.draft.client).join('\n');
      if(!confirm('Reset '+month+' to sequence '+String(last).padStart(3,'0')+'?'+(list?'\nRemove these unsent invoices:\n'+list:'\nNo saved invoices will be removed.')))return;
      if(write(DATA_KEY,correction.office)){office=correction.office;renderRecords();renderSummary();$('invoiceCorrectionDialog').close();message('Invoice numbering corrected.');}
    }catch(error){alert(error.message);}
  });
});
function showRecords(){renderRecords();$('recordsDialog').showModal();}
function renderRecords(){const query=$('recordSearch').value.trim().toLowerCase(),records=office.records.filter(r=>(r.draft.client+' '+r.number).toLowerCase().includes(query));$('recordList').innerHTML=records.length?records.map(r=>`<div class="record"><button class="record-open" type="button" data-action="openRecord" data-id="${escape(r.id)}"><strong>${escape(r.draft.client)}</strong><small>${r.kind==='invoice'?'Invoice':'Estimate'} · ${escape(r.number)} · ${escape(r.draft.visitDate)}</small></button><strong class="record-amount">${money(customerDocumentModel(r).total)}</strong><button type="button" class="remove" data-action="deleteRecord" data-id="${escape(r.id)}" aria-label="Delete ${escape(r.number)}">Delete</button></div>`).join(''):'<p class="hint">No documents here yet. Create an estimate or invoice from your walkthrough.</p>';estimateUI?.render();renderInvoiceHistory();}
$('recordSearch').addEventListener('input',renderRecords);

function documentMarkup(doc,logo){return customerDocumentMarkup(doc,escape,logo);}
function documentText(doc){return customerDocumentText(doc);}
const documentFormat=$('documentFormat');
documentFormat.value=matchMedia('(max-width:720px)').matches?'phone':'letter';
function updateDocumentFormat(){
  $('documentPreview').classList.toggle('document-phone',documentFormat.value==='phone');
  $('documentStatus').textContent=documentIsPreview?'Preview only. Issue the invoice when you are ready to save and share it.':'Saved on this device.';
}
documentFormat.addEventListener('change',updateDocumentFormat);
function showDocument(doc,{preview=false}={}){
  if($('priceDetailsDialog').open)$('priceDetailsDialog').close();
  currentDocument=doc;documentIsPreview=preview;
  $('documentTitle').textContent=(preview?'Invoice preview':doc.kind==='invoice'?'Invoice':'Estimate')+' · '+doc.number;
  $('documentPreview').innerHTML=documentMarkup(doc);
  $('convertButton').hidden=doc.kind!=='estimate';
  $('documentPaymentButton').hidden=doc.kind!=='invoice'||preview;
  $('issueInvoiceButton').hidden=!preview;
  $('documentDialog').querySelectorAll('[data-issued-only]').forEach(button=>button.hidden=preview);
  if(doc.kind==='invoice')$('documentPaymentButton').textContent=paymentLabel(doc.payment.status)+' · Edit payment';
  updateDocumentFormat();
  if(!$('documentDialog').open)$('documentDialog').showModal();
  if(!preview)readyPdfButtons($('documentDialog'));
}
function documentError(error){
  message(error.message);alert(error.message);
  if(!draft.client.trim())$('client').focus();else{const input=document.querySelector('#app input:invalid')||(!draft.basePrice?$('basePrice'):null);input?.focus();}
}
function openInvoicePreview(){
  try{showDocument(previewInvoice(office,draft,uid()),{preview:true});}
  catch(error){documentError(error);}
}
async function confirmInvoiceIssue(preview){
  if(!documentIsPreview||currentDocument!==preview||!$('documentDialog').open)return;
  invoiceIssueInProgress=true;
  $('issueInvoiceButton').disabled=true;
  $('documentDialog').querySelector('[data-close]').disabled=true;
  try{
    if(googleSync?.active()){
      $('documentStatus').textContent='Issuing through the shared Google register…';
      const document=await googleSync.issue(()=>issueInvoice(office,preview));
      renderSummary();showDocument(document);$('documentStatus').textContent='Saved and synced to Google Drive.';message('Invoice issued and synced.');
    }else{
      const result=issueInvoice(office,preview);
      if(!write(DATA_KEY,result.office))throw new Error('The invoice could not be saved. Export a backup or free browser storage, then try again.');
      office=result.office;renderSummary();showDocument(result.document);message('Invoice issued and saved.');
    }
  }catch(error){$('documentStatus').textContent=error.message;alert(error.message);}
  finally{invoiceIssueInProgress=false;$('issueInvoiceButton').disabled=false;$('documentDialog').querySelector('[data-close]').disabled=false;}
}
$('documentDialog').addEventListener('cancel',event=>{if(invoiceIssueInProgress)event.preventDefault();});
function saveDocument(kind,optionalExtras=[]){
  try{
    const id=uid();
    const number='EST-'+today().replaceAll('-','')+'-'+id.replaceAll('-','').slice(0,8).toUpperCase();
    if(office.records.some(r=>r.kind===kind&&r.number===number))throw new Error('That document number has already been used.');
    const doc=makeDocument(withoutPetFees(draft),office.settings,kind,number,id),next={...office,records:[doc,...office.records]};
    doc.optionalExtras=optionalExtras;
    if(!write(DATA_KEY,next))throw new Error('The document could not be saved. Export a backup or free browser storage, then try again.');
    office=next;renderSummary();showDocument(doc);message('Estimate saved.');
  }catch(error){documentError(error);}
}
function createEstimate(){
  if(!office.settings.documentOptions.offerExtras||!draft.client.trim()||calculate(withoutPetFees(draft)).missing.length){saveDocument('estimate');return;}
  const presets=offeredExtraPresets(draft,office.settings,{includeUnselected:true}).filter(preset=>!isPetFee(preset));
  if(!presets.length){saveDocument('estimate');return;}
  const exclusions=office.settings.documentOptions.optionalExtraExclusions;
  $('estimateExtrasChoices').innerHTML=presets.map(preset=>`<label class="setting-check"><input type="checkbox" name="suggestion" value="${escape(preset.name)}" ${exclusions.includes(preset.id)?'':'checked'}> ${escape(preset.name)}</label>`).join('');
  $('estimateExtrasDialog').showModal();
}
$('dialogs').insertAdjacentHTML('beforeend',`<dialog class="wide-dialog" id="estimateExtrasDialog" aria-labelledby="estimateExtrasTitle"><div class="dialog-heading"><h2 id="estimateExtrasTitle">Optional extras</h2><button type="button" class="close" data-close aria-label="Close optional extras">×</button></div><form id="estimateExtrasForm"><div class="dialog-body"><p class="hint">Choose what to suggest on this estimate. The total covers the work already selected.</p><div id="estimateExtrasChoices" class="fields two"></div></div><div class="dialog-footer"><button type="submit" class="btn">Create estimate</button></div></form></dialog>`);
$('estimateExtrasForm').addEventListener('submit',event=>{
  event.preventDefault();
  const suggestions=new FormData(event.currentTarget).getAll('suggestion');
  $('estimateExtrasDialog').close();
  saveDocument('estimate',suggestions);
});
function download(content,filename,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function walkthroughText(){return ['MG CLEANERS — ESTIMATE WALKTHROUGH',`Client: ${draft.client||'Not entered'}`,`Date: ${draft.visitDate}`,cleaningService(draft),draft.windowsOnly?'':`Condition: ${CONDITIONS[draft.condition]}`,frequencyLabel(draft),'',...(draft.windowsOnly?[]:[...roomDescriptions(draft),floorDescription(draft)].filter(Boolean)),draft.bedPolicy?'Beds requested: '+draft.beds:'',draft.cleanType==='turnover'?RENTAL_LINEN_POLICY:bedPolicyText(draft.bedPolicy),'',`Windows: ${draft.counts.windows}`,...draft.custom.map(e=>`${e.name}: ${draft.counts[e.id]}`),...draft.extras.map(e=>`${e.name}${e.condition?' · '+CONDITIONS[e.condition]:''}: ${e.quantity} × ${cents(e.price)===null?'price not set':money(cents(e.price))}`),'','CLIENT REQUESTS / NOTES',draft.notes||'None recorded',!draft.windowsOnly&&draft.scopeText?'\nSERVICE SCOPE\n'+documentScope(draft).map(group=>group.title+'\n'+group.items.join('\n')).join('\n\n'):''].join('\n');}

document.addEventListener('focusin',e=>{if(e.target.matches('[data-field],[data-extra],[data-rate]')){focusSnapshot=clone(draft);editedInput=null;}});
document.addEventListener('input',e=>{
  const el=e.target;if(!el.matches('input[data-field],textarea[data-field],input[data-extra],[data-rate]'))return;
  if(editedInput!==el){remember(focusSnapshot||draft);editedInput=el;}
  if(el.dataset.field==='basePrice')setMainCleaningPrice(draft,el.value,draft.pricingMode==='auto'?automaticBase(draft,office.settings).amount:null);
  else if(el.dataset.field)draft[el.dataset.field]=el.value;
  if(el.dataset.extra){const extra=draft.extras.find(x=>x.id===el.dataset.extra);if(extra)extra[el.dataset.prop]=el.dataset.prop==='quantity'?quantity(el.value):el.value;}
  if(el.dataset.rate){if(el.dataset.rate==='windows')draft.windowPrice=el.value;else{const item=draft.custom.find(x=>x.id===el.dataset.rate);if(item)item.price=el.value;}}
  persist();renderSummary();
});
document.addEventListener('change',e=>{const el=e.target;if(el.matches('select[data-field]')){commitMutation(()=>draft[el.dataset.field]=el.value);}else if(el.matches('select[data-extra]')){commitMutation(()=>{const extra=draft.extras.find(x=>x.id===el.dataset.extra);if(extra){extra.condition=el.value;extra.price=extraRate(office.settings,extra.presetId,el.value);}});} });

document.addEventListener('click',async event=>{
  const close=event.target.closest('[data-close]');if(close){close.closest('dialog').close();return;}
  const btn=event.target.closest('[data-action]');if(!btn)return;
  const {action,id,value}=btn.dataset;
  if(action==='settings')workspaceUI.open();
  else if(action==='resetDraft'){commitMutation(()=>draft=freshWithSettings(categoryFor(draft.cleanType)));message('Walkthrough reset to zero. Undo restores the previous draft.');}
  else if(action==='clientDetails')$('clientDialog').showModal();
  else if(action==='editTotal')totalEditor.open();
  else if(action==='priceDetails')$('priceDetailsDialog').showModal();
  else if(action==='refreshApp'){if(write(STORAGE_KEY,draft))location.reload();}
  else if(action==='records')showRecords();
  else if(action==='type'){if(draft.cleanType===value||!office.settings.enabledTypes.includes(value))return;commitMutation(()=>setCleaningType(value));message('Cleaning type changed. Review the price and included services.');}
  else if(action==='frequency'&&availableFrequencies(draft).includes(value))commitMutation(()=>draft.frequency=value);
  else if(action==='count'){commitMutation(()=>{const group=btn.dataset.room==='true'?draft.rooms:draft.counts;group[id]=quantity(quantity(group[id])+Number(btn.dataset.delta));if(btn.dataset.room==='true'&&(id==='living'||id==='dining'))draft.combinedLiving=false;});message('Count updated. Tap Undo to correct.');}
  else if((hasConditionRates(action)||['presetExtra','addExtra'].includes(action))){const preset=extraCatalog(office.settings).find(p=>p.id===(action==='presetExtra'?btn.dataset.preset:action)),name=preset?.name||$('extraName').value.trim();if(!name)return;commitMutation(()=>draft.extras.push({id:uid(),name,presetId:preset?.id||'',condition:hasConditionRates(preset?.id)?'average':'',quantity:1,price:preset?extraRate(office.settings,preset.id):''}));$('extraName').value='';$('extras').lastElementChild?.scrollIntoView({block:'nearest',behavior:'smooth'});}
  else if(action==='addItem'){const name=$('newItem').value.trim();if(!name)return;commitMutation(()=>{const item={id:'c'+uid(),name,price:''};draft.custom.push(item);draft.counts[item.id]=0;});$('newItem').value='';}
  else if(action==='removeExtra')commitMutation(()=>draft.extras=draft.extras.filter(x=>x.id!==id));
  else if(action==='removeItem'){if(confirm('Remove this counted item?'))commitMutation(()=>{draft.custom=draft.custom.filter(x=>x.id!==id);delete draft.counts[id];});}
  else if(action==='undo'){if(!history.length)return;draft=history.pop();persist();render();message('Last change undone.');}
  else if(action==='new')startNewWalkthrough();
  else if(action==='estimate')createEstimate();
  else if(action==='invoice')await withInvoiceOffice(openInvoicePreview);
  else if(action==='issueInvoice'){const preview=currentDocument;await withInvoiceOffice(()=>confirmInvoiceIssue(preview));}
  else if(action==='walkthrough'){download(walkthroughText(),'MG_Walkthrough_'+today()+'.txt','text/plain;charset=utf-8');message('Walkthrough text downloaded. Private notes are excluded.');}
  else if(action==='editInvoicePayment'&&(id||!documentIsPreview))openInvoicePayment(id?office.records.find(record=>record.id===id):currentDocument);
  else if(action==='correctInvoiceSequence'){$('correctionMonth').value=invoiceMonth(draft);$('lastRealSequence').value='';reviewInvoiceCorrection();$('invoiceCorrectionDialog').showModal();}
  else if(action==='seedInvoice'){$('lastInvoiceNumber').value='';$('invoiceSeedDialog').showModal();}
  else if(action==='openRecord'){const record=office.records.find(x=>x.id===id);if(record){$('recordsDialog').close();showDocument(record);}}
  else if(action==='deleteRecord'){const selected=office.records.find(x=>x.id===id);if(selected&&confirm(`Delete ${selected.number} from this device? Export a backup first if you need a copy.`)){await withInvoiceOffice(()=>{const record=office.records.find(x=>x.id===id);if(!record)return;const next={...office,records:office.records.filter(x=>x.id!==id),invoiceSequences:record.kind==='invoice'?reserveInvoiceNumber(office,record.number):office.invoiceSequences};if(write(DATA_KEY,next)){office=next;renderRecords();renderSummary();}});}}
  else if(action==='print'&&currentDocument&&!documentIsPreview){$('documentStatus').textContent=printDocument($('documentPreview'))?'Print opened. Close the print dialog to return to this document.':'Printing is unavailable here. Use Save PDF or Share PDF.';}
  else if(['saveDocumentPdf','shareDocumentPdf'].includes(action)&&currentDocument&&!documentIsPreview){try{const file=documentPdf(currentDocument,documentFormat.value);if(action==='shareDocumentPdf'){const title=currentDocument.kind==='invoice'?invoiceShareTitle(currentDocument):'';const sharedFile=title?new File([file],title+'.pdf',{type:file.type}):file;await sharePdf(sharedFile,$('documentStatus'),title);}else savePdf(file,$('documentStatus'));}catch(error){$('documentStatus').textContent=error.message;readyPdfButtons($('documentDialog'));}}
  else if(action==='share'&&currentDocument&&!documentIsPreview){const text=documentText(currentDocument);try{if(navigator.share)await navigator.share({title:currentDocument.number,text});else{await navigator.clipboard.writeText(text);$('documentStatus').textContent='Copied. Paste into a message to your client.';}}catch(error){if(error.name!=='AbortError'){$('documentStatus').textContent='Sharing is unavailable. A text copy has been downloaded instead.';download(text,currentDocument.number+'.txt','text/plain;charset=utf-8');}}}
  else if(action==='downloadDocument'&&currentDocument&&!documentIsPreview){const doc=currentDocument,paperClass=$('documentPreview').className;const [css,logo]=await Promise.all([fetch(document.querySelector('link[rel=stylesheet]').href).then(r=>r.ok?r.text():'').catch(()=>''),documentLogoData().catch(()=>new URL('assets/hummingbird.svg',location.href).href)]),html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(doc.number)}</title><style>${css}\nbody{background:white}.document-paper{width:calc(100% - 24px);max-width:800px;margin:20px auto}.document-paper.document-phone{max-width:420px}@media print{.document-paper{margin:0;padding:0}}</style></head><body><article class="${paperClass}">${documentMarkup(doc,logo)}</article></body></html>`;download(html,doc.number.replace(/[^a-z0-9_-]/gi,'_')+'.html','text/html;charset=utf-8');$('documentStatus').textContent='Document downloaded. Open it in a browser to print or save as PDF.';}
  else if(action==='convert'&&currentDocument){if(confirm('Use this estimate for an invoice? This replaces the current draft; the saved estimate stays unchanged.')){const snapshot=clone(withoutPetFees(currentDocument.draft));snapshot.invoiceNumber='';snapshot.visitDate=today();commitMutation(()=>draft=snapshot);$('documentDialog').close();message('Estimate loaded. Adjust the cleaning date or prices, then create the invoice.');(matchMedia('(max-width:720px)').matches?$('basePrice'):$('quoteSummary')).scrollIntoView({block:'start',behavior:'smooth'});}}
  else if(action==='backup'){const backup={app:'MG Cleaners',version:1,exportedAt:new Date().toISOString(),draft,office};if(storageBlocked){try{backup.recovery={draft:localStorage.getItem(STORAGE_KEY),office:localStorage.getItem(DATA_KEY)};}catch{}}download(JSON.stringify(backup,null,2),'MG_Cleaners_backup_'+today()+'.json','application/json');message('Backup exported. Keep it somewhere private.');}
  else if(action==='import')$('backupFile').click();
});
for(const [input,action] of [['newItem','addItem'],['extraName','addExtra']])$(input).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.querySelector(`[data-action="${action}"]`).click();}});
$('backupFile').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file)return;
  try{
    if(file.size>10000000)throw new Error('This backup is too large (10 MB maximum).');
    const data=JSON.parse(await file.text());if(!['MG Cleaners','MG Est','MG Tally'].includes(data.app)||data.version!==1||!data.draft||!data.office||!Array.isArray(data.office.records))throw new Error('Choose an MG Cleaners backup exported by this app.');
    const nextDraft=migrate(data.draft),nextOffice=normalizeOffice(data.office);if(!nextDraft.quoteRules)nextDraft.quoteRules=captureQuoteRules(nextOffice.settings,true,nextDraft.cleanType);moveBedChargeToExtras(nextDraft,uid);
    if(!confirm(`Replace this device’s draft, settings, and saved documents with this backup (${nextOffice.records.length} documents, ${nextOffice.clients.length} clients)? Export your current backup first if you need it.${googleSync?.active()?' This replacement will also sync to Google and your other connected device.':''}`))return;
    if(googleSync?.active())for(const [month,sequence] of Object.entries(office.invoiceSequences))nextOffice.invoiceSequences[month]=Math.max(nextOffice.invoiceSequences[month]||0,sequence);
    const oldDraft=localStorage.getItem(STORAGE_KEY),oldOffice=localStorage.getItem(DATA_KEY);
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(nextDraft));localStorage.setItem(DATA_KEY,JSON.stringify(nextOffice));}catch(error){try{if(oldDraft===null)localStorage.removeItem(STORAGE_KEY);else localStorage.setItem(STORAGE_KEY,oldDraft);if(oldOffice===null)localStorage.removeItem(DATA_KEY);else localStorage.setItem(DATA_KEY,oldOffice);}catch{}throw new Error('Restore could not be saved. Storage may be full. Keep both backup files and try again.');}
    draft=nextDraft;office=nextOffice;storageBlocked=false;initialProblem='';history=[];$('storageWarning').hidden=true;render();renderRecords();googleSync?.localChanged();message('Backup restored on this device.');
  }catch(error){alert('Backup not restored: '+error.message);}finally{event.target.value='';}
});
featureUI=initFeatures({
 office:()=>office,draft:()=>draft,escape,priceInput,uid,persist,message,showSettings,refresh:render,
 setCleaningType,mutate:fn=>commitMutation(fn),replaceDraft:value=>commitMutation(()=>draft=value),
 saveOffice:next=>{if(!write(DATA_KEY,next))return false;office=next;renderSummary();return true;}
});
quoteUI=initQuoteTools({
 office:()=>office,draft:()=>draft,escape,priceInput,tallyRow,uid,persist,remember,
 mutate:fn=>commitMutation(fn),updateSummary:renderSummary
});
workspaceUI=initWorkspaceUI({office:()=>office,draft:()=>draft,escape,showSettings,featureUI,newWalkthrough:startNewWalkthrough,mutate:fn=>commitMutation(fn)});
document.querySelector('.rooms-heading').insertAdjacentHTML('beforebegin',`<div class="service-category"><label for="serviceCategory">Service</label><select id="serviceCategory">${Object.entries(SERVICE_CATEGORIES).map(([key,{label}])=>`<option value="${key}">${label}</option>`).join('')}</select></div><p id="rentalLinenPolicy" class="hint">${RENTAL_LINEN_POLICY}</p>`);
$('frequencies').insertAdjacentHTML('afterend','<div id="officeSchedule" class="office-schedule" hidden><label for="officeFrequency">Commercial schedule</label><select id="officeFrequency"></select></div>');
$('mobilePriceNote').insertAdjacentHTML('afterend','<span id="mobileMonthlyTotal" class="mobile-price-note" hidden></span>');
$('officeFrequency').addEventListener('change',()=>{
  const frequency=$('officeFrequency').value;
  if(availableFrequencies(draft).includes(frequency))commitMutation(()=>draft.frequency=frequency);
});
$('serviceCategory').addEventListener('change',()=>{
  switchService($('serviceCategory').value);
  $('serviceCategory').value=categoryFor(draft.cleanType);
});
serviceUI=initServiceOptions({office:()=>office,draft:()=>draft,escape,priceInput,uid,showSettings,counterControls,mutate:commitMutation});
quoteSettingsUI=initQuoteSettings({priceInput,escape,uid});
extraSettingsUI=initExtraSettings({priceInput,escape,uid});
floorUI=initFloorScope({draft:()=>draft,settings:()=>office.settings,mutate:commitMutation,escape,priceInput});
roomCounterSettings=initRoomCounterSettings({escape,priceInput,uid});
totalEditor=initTotalEditor({draft:()=>draft,settings:()=>office.settings,priceInput,mutate:commitMutation});
estimateUI=initEstimateDraftUI({office:()=>office,draft:()=>draft,escape,uid,persist,message,refresh:render,replaceDraft:value=>commitMutation(()=>draft=value),saveOffice:next=>{if(!write(DATA_KEY,next))return false;office=next;renderSummary();return true;}});
googleSync=initGoogleSync({
  getState:()=>clone({draft,office}),
  canPull:()=>$('settingsPage').hidden&&[...document.querySelectorAll('dialog[open]')].every(dialog=>dialog.id==='googleSyncDialog'),
  exportBackup:()=>document.querySelector('[data-action=backup]').click(),
  applyState:state=>{
    if(storageBlocked)throw new Error('Local storage is blocked. Export a recovery backup before synchronizing.');
    if(!state?.draft||!Array.isArray(state.office?.records))throw new Error('The Google register is not valid.');
    const nextDraft=migrate(state.draft),nextOffice=normalizeOffice(state.office);
    if(!nextDraft.quoteRules)nextDraft.quoteRules=captureQuoteRules(nextOffice.settings,true,nextDraft.cleanType);
    moveBedChargeToExtras(nextDraft,uid);
    const oldDraft=localStorage.getItem(STORAGE_KEY),oldOffice=localStorage.getItem(DATA_KEY);
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(nextDraft));localStorage.setItem(DATA_KEY,JSON.stringify(nextOffice));}
    catch(error){
      try{if(oldDraft===null)localStorage.removeItem(STORAGE_KEY);else localStorage.setItem(STORAGE_KEY,oldDraft);if(oldOffice===null)localStorage.removeItem(DATA_KEY);else localStorage.setItem(DATA_KEY,oldOffice);}catch{}
      throw new Error('The Google copy could not be saved on this device. Export your backup and free browser storage.');
    }
    draft=nextDraft;office=nextOffice;history=[];render();renderRecords();
  }
});
if(initialProblem)warn(initialProblem);
render();message('Ready · saved on this device.');
if(history.state?.settings)showSettings();
if('serviceWorker' in navigator && (location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  const hadController=Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)$('updateNotice').hidden=false;});
  navigator.serviceWorker.register('./sw.js').catch(()=>message('Offline setup unavailable. Keep the app open while working.'));
}
