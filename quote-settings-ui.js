import {PRICING_METHODS,VISIBILITY,frequencyOptions} from './quote-rules.mjs?v=30';
import {ROOMS} from './pricing.mjs?v=30';
import {BUSINESS_PRICING,CLEANING_TYPES,SERVICE_CATEGORIES,isResidential} from './service-categories.mjs?v=30';

export function initQuoteSettings(ctx) {
  const $ = id => document.getElementById(id);
  const section = key => document.querySelector(`[data-settings-section="${key}"]`);
  const choices = values => Object.entries(values).map(([key,label])=>`<option value="${key}">${label}</option>`).join('');
  const typeEntries = Object.entries(SERVICE_CATEGORIES.residential.types);
  const businessTypes = Object.keys(BUSINESS_PRICING);
  const roomRates = {setup:'Base charge per turnover',...ROOMS};
  const recurringTypes = [...typeEntries,['office',CLEANING_TYPES.office]];
  section('methods').insertAdjacentHTML('beforeend',`
    <label for="defaultPricingMethod">Method for new walkthroughs</label>
    <select id="defaultPricingMethod" name="pricingMethod">${choices(PRICING_METHODS)}</select>
    <label class="setting-check"><input type="checkbox" name="applyPricingMethod"> Also apply this method and its rates to the open walkthrough</label>
    <p class="hint">Applying to the open walkthrough switches it to automatic pricing.</p>
    <label class="setting-check"><input type="checkbox" name="professionalMode"> Professional mode</label>
    <p class="hint">Show square footage even when you price by room or by the hour.</p>
    <h3>Rates by cleaning type</h3>
    <p class="hint">Hourly uses time on site × team size × rate per cleaner. Square-foot pricing uses the area being cleaned × the rate. Enter the rate for each service you offer.</p>
    <div id="unitSettings"></div>
    <h3>Minimum charge</h3>
    <p class="hint">The total for a visit stays at or above this amount after extras, discounts, and rounding. A blank service minimum uses the general minimum.</p>
    <label for="minimum-all">All cleanings</label>${ctx.priceInput('name="minimum" id="minimum-all"','','No minimum')}
    <div class="fields two" id="minimumSettings"></div>`);
  section('cleanings').insertAdjacentHTML('beforeend',`
    <p class="hint">Choose the services you offer and their repeat-visit discounts. Discounts apply to the main cleaning.</p>
    <div id="cleaningSettings"></div>`);
  section('businessRates').insertAdjacentHTML('beforeend',`
    <p class="hint">Starting rates for new walkthroughs. Set your own rates and minimums after estimating your crew time, supplies, and travel. Condition multipliers also apply to these services.</p>
    <label class="setting-check"><input type="checkbox" name="applyBusinessPricing"> Apply these rates to the open commercial or turnover walkthrough</label>
    <div id="businessRateFields"></div>`);
  section('customer').insertAdjacentHTML('beforeend',`
    <section id="estimateSettings" aria-labelledby="estimateSettingsTitle">
      <h3 id="estimateSettingsTitle">Estimates</h3>
      <label for="docVisibility">Price display</label>
      <select id="docVisibility" name="docVisibility">${choices(VISIBILITY)}</select>
      <label class="setting-check"><input type="checkbox" name="includeChecklist"> Include service checklist</label>
      <label class="setting-check"><input type="checkbox" name="estimatePaymentInstructions"> Show payment instructions</label>
      <label class="setting-check"><input type="checkbox" name="offerExtras"> List optional extras on estimates</label>
      <p class="hint">Customers can reply to request an optional extra. The estimate total covers the work already selected.</p>
    </section>
    <section class="invoice-settings" aria-labelledby="invoiceSettingsTitle">
      <h3 id="invoiceSettingsTitle">Invoices</h3>
      <label for="invoiceDisplay">Show on new invoices</label>
      <select id="invoiceDisplay" name="invoiceDisplay">
        <option value="summary">Cleaning type and price</option>
        <option value="details">Cleaning details and price</option>
      </select>
      <label class="setting-check"><input type="checkbox" name="invoicePaymentInstructions"> Show payment instructions</label>
      <p class="hint">Cleaning details include rooms, extras, the service checklist and client notes.</p>
    </section>`);
  $('basePrice').closest('.pricing-fields').insertAdjacentHTML('beforebegin',`
    <div class="quote-method" id="quoteMethodInputs" hidden>
      <div class="fields three" id="unitQuoteFields">
        <div id="quoteHours"><label for="hours">Estimated hours</label><input type="number" id="hours" data-field="hours" min="0.01" max="10000" step="0.01" inputmode="decimal"></div>
        <div id="quoteTeam"><label for="teamSize">Cleaners</label><input type="number" id="teamSize" data-field="teamSize" min="1" max="100" step="1" inputmode="numeric"></div>
        <div id="quoteArea"><label for="squareFeet">Square feet to clean</label><input type="number" id="squareFeet" data-field="squareFeet" min="1" max="10000000" step="1" inputmode="numeric"></div>
        <div id="quoteRate"><label for="unitRate" id="unitRateLabel">Rate</label>${ctx.priceInput('id="unitRate" data-field="unitRate"','','Set rate','0.0001')}</div>
      </div>
    </div>`);

  const moneyInput = (name,value,placeholder='Set rate') => ctx.priceInput(`id="${name}" name="${name}"`,value,placeholder);
  function businessFields(type,rates) {
    return `<h3>${CLEANING_TYPES[type]}</h3><label for="method-${type}">Pricing method</label>
      <select id="method-${type}" name="method-${type}">${Object.entries(PRICING_METHODS).filter(([key])=>type!=='office'||key!=='room').map(([key,label])=>`<option value="${key}" ${key===rates.method?'selected':''}>${label}</option>`).join('')}</select>
      <div class="fields two">
       <div><label for="rate-hourly-${type}">Per cleaner / hour</label>${moneyInput('rate-hourly-'+type,rates.hourlyRate)}</div>
       <div><label for="rate-area-${type}">Per cleanable square foot</label>${ctx.priceInput(`id="rate-area-${type}" name="rate-area-${type}"`,rates.areaRate,'Set rate','0.0001')}</div>
       <div><label for="rate-minimum-${type}">Minimum per visit</label>${moneyInput('rate-minimum-'+type,rates.minimum,'No minimum')}</div>
      </div>
      ${rates.roomPricing?`<details class="scope"><summary>Turnover room rates</summary><div class="fields two">${Object.entries(roomRates).map(([id,label])=>`<div><label for="turnover-room-${id}">${label}</label>${moneyInput('turnover-room-'+id,rates.roomPricing[id])}</div>`).join('')}</div></details>`:''}`;
  }
  function settingsOpened(settings) {
    const form=$('settingsForm').elements, rules=settings.quoteDefaults;
    form.pricingMethod.value=rules.method;
    form.applyPricingMethod.checked=false;
    form.applyBusinessPricing.checked=false;
    $('businessRateFields').innerHTML=businessTypes.map(type=>businessFields(type,settings.businessPricing[type])).join('');
    form.professionalMode.checked=settings.professionalMode;
    form.minimum.value=rules.minimum;
    form.floorRoomRate.value=rules.floorRoomRate;
    form.docVisibility.value=settings.documentOptions.visibility;
    form.includeChecklist.checked=settings.documentOptions.includeChecklist;
    form.estimatePaymentInstructions.checked=settings.documentOptions.showPaymentInstructions;
    form.offerExtras.checked=settings.documentOptions.offerExtras;
    form.invoiceDisplay.value=settings.invoiceOptions.showDetails?'details':'summary';
    form.invoicePaymentInstructions.checked=settings.invoiceOptions.showPaymentInstructions;
    $('unitSettings').innerHTML=typeEntries.map(([type,label])=>`<details class="scope"><summary>${label}</summary><div class="fields two">
      <div><label for="hourly-${type}">Per cleaner / hour</label>${moneyInput('hourly-'+type,rules.hourlyRates[type])}</div>
      <div><label for="area-${type}">Per square foot</label>${ctx.priceInput(`id="area-${type}" name="area-${type}"`,rules.areaRates[type],'Set rate','0.0001')}</div></div></details>`).join('');
    $('minimumSettings').innerHTML=typeEntries.map(([type,label])=>`<div><label for="minimum-${type}">${label}</label>${moneyInput('minimum-'+type,rules.minimums[type],'Use general')}</div>`).join('');
    $('cleaningSettings').innerHTML=recurringTypes.map(([type,label])=>`<details class="scope"><summary>${label}</summary>
      ${isResidential(type)?`<label class="setting-check"><input type="checkbox" name="enabled-${type}" ${settings.enabledTypes.includes(type)?'checked':''}> Offer this cleaning type</label>`:''}
      <label class="setting-check"><input type="checkbox" name="repeat-${type}" ${rules.recurring[type].enabled?'checked':''}> Offer recurring visits</label>
      <div class="fields three">${Object.entries(frequencyOptions(type)).slice(1).map(([key,f])=>`<div><label for="discount-${type}-${key}">${f.label} (%)</label><input type="number" id="discount-${type}-${key}" name="discount-${type}-${key}" min="0" max="100" step="0.01" inputmode="decimal" value="${rules.recurring[type].discounts[key]}"></div>`).join('')}</div></details>`).join('');
  }
  function settingsValues(form) {
    const byType=read=>Object.fromEntries(typeEntries.map(([type])=>[type,read(type)]));
    const enabledTypes=typeEntries.map(([type])=>type).filter(type=>form.has('enabled-'+type));
    if(!enabledTypes.length)throw new Error('Keep at least one cleaning type available.');
    return {
      enabledTypes,
      businessPricing:Object.fromEntries(businessTypes.map(type=>[type,{
        method:form.get('method-'+type),hourlyRate:form.get('rate-hourly-'+type),
        areaRate:form.get('rate-area-'+type),minimum:form.get('rate-minimum-'+type),
        ...(type==='turnover'?{roomPricing:Object.fromEntries(Object.keys(roomRates).map(key=>[key,form.get('turnover-room-'+key)||'0']))}:{})
      }])),
      professionalMode:form.has('professionalMode'),
      documentOptions:{visibility:form.get('docVisibility'),includeChecklist:form.has('includeChecklist'),offerExtras:form.has('offerExtras'),showPaymentInstructions:form.has('estimatePaymentInstructions')},
      invoiceOptions:{showDetails:form.get('invoiceDisplay')==='details',showPaymentInstructions:form.has('invoicePaymentInstructions')},
      quoteDefaults:{
        method:form.get('pricingMethod'),
        floorRoomRate:form.get('floorRoomRate'),
        hourlyRates:byType(type=>form.get('hourly-'+type)),
        areaRates:byType(type=>form.get('area-'+type)),
        minimum:form.get('minimum'),
        minimums:byType(type=>form.get('minimum-'+type)),
        recurring:Object.fromEntries(recurringTypes.map(([type])=>[type,{enabled:form.has('repeat-'+type),discounts:Object.fromEntries(Object.keys(frequencyOptions(type)).slice(1).map(key=>[key,form.get(`discount-${type}-${key}`)]))}]))
      }
    };
  }
  function render(draft,settings) {
    const hourly=draft.pricingMethod==='hourly',area=draft.pricingMethod==='area';
    $('quoteHours').hidden=$('quoteTeam').hidden=!hourly;
    $('quoteArea').hidden=!area&&!settings.professionalMode;
    $('quoteRate').hidden=!hourly&&!area;
    $('unitQuoteFields').hidden=!hourly&&!area&&!settings.professionalMode;
    $('quoteMethodInputs').hidden=$('unitQuoteFields').hidden;
    $('unitRateLabel').textContent=hourly?'Rate per cleaner / hour':'Rate per square foot';
    const defaultRate=draft.quoteRules?.[hourly?'hourlyRates':'areaRates']?.[draft.cleanType];
    $('unitRate').placeholder=defaultRate||'Set rate';
  }
  return {settingsOpened,settingsValues,render};
}
