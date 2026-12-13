import {PRICING_METHODS,VISIBILITY,FREQUENCIES} from './quote-rules.mjs?v=13';
import {TYPES} from './pricing.mjs?v=13';
import {EXTRA_PRESETS} from './catalog.mjs?v=13';

export function initQuoteSettings(ctx) {
  const $ = id => document.getElementById(id);
  const section = key => document.querySelector(`[data-settings-section="${key}"]`);
  const choices = values => Object.entries(values).map(([key,label])=>`<option value="${key}">${label}</option>`).join('');
  const typeEntries = Object.entries(TYPES);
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
    <label for="minimum-all">All cleanings ($)</label>${ctx.priceInput('name="minimum" id="minimum-all"','','No minimum')}
    <div class="fields two" id="minimumSettings"></div>`);
  section('cleanings').insertAdjacentHTML('beforeend',`
    <p class="hint">Choose the services you offer and their repeat-visit discounts. Discounts apply to the main cleaning.</p>
    <div id="cleaningSettings"></div>`);
  section('customer').insertAdjacentHTML('beforeend',`
    <label for="docVisibility">Price display</label>
    <select id="docVisibility" name="docVisibility">${choices(VISIBILITY)}</select>
    <label class="setting-check"><input type="checkbox" name="includeChecklist"> Include service checklist</label>
    <label class="setting-check"><input type="checkbox" name="offerExtras"> List optional extras on estimates</label>
    <p class="hint">Checklist and optional extras are separate choices. Customers can reply with the extras they want. The estimate total covers the work already selected.</p>`);
  section('extras').insertAdjacentHTML('beforeend',`
    <h3>Extra availability</h3><div class="fields two" id="extraAvailability"></div>
    <h3>Custom extra presets</h3><div id="customExtraSettings"></div>
    <div class="add-row"><input id="newExtraPreset" aria-label="New extra preset name" maxlength="100" placeholder="e.g. Clean blinds">
    <button type="button" class="btn secondary" id="addExtraPreset">Add preset</button></div>`);
  $('basePrice').closest('.pricing-fields').insertAdjacentHTML('beforebegin',`
    <div class="quote-method" id="quoteMethodInputs" hidden>
      <div class="fields three" id="unitQuoteFields">
        <div id="quoteHours"><label for="hours">Estimated hours</label><input type="number" id="hours" data-field="hours" min="0.01" max="10000" step="0.01" inputmode="decimal"></div>
        <div id="quoteTeam"><label for="teamSize">Cleaners</label><input type="number" id="teamSize" data-field="teamSize" min="1" max="100" step="1" inputmode="numeric"></div>
        <div id="quoteArea"><label for="squareFeet">Square feet to clean</label><input type="number" id="squareFeet" data-field="squareFeet" min="1" max="10000000" step="1" inputmode="numeric"></div>
        <div id="quoteRate"><label for="unitRate" id="unitRateLabel">Rate ($)</label><input type="number" id="unitRate" data-field="unitRate" min="0" max="1000000" step="0.0001" inputmode="decimal" placeholder="Set rate"></div>
      </div>
    </div>`);

  let customExtras = [];
  const moneyInput = (name,value,placeholder='Set rate') => ctx.priceInput(`id="${name}" name="${name}"`,value,placeholder);
  function customRow(preset,price,visible) {
    const id = preset.id;
    return `<div class="custom-extra-setting" data-custom-preset="${id}"><div class="fields two">
      <div><label for="name-${id}">Extra name</label><input id="name-${id}" name="name-${id}" maxlength="100" value="${ctx.escape(preset.name)}"></div>
      <div><label for="rate-${id}">Price each ($)</label>${moneyInput('rate-'+id,price)}</div>
      </div><div class="button-row"><label class="setting-check"><input type="checkbox" name="show-${id}" ${visible?'checked':''}> Show in walkthrough</label>
      <button type="button" class="text-button" data-remove-preset="${id}">Remove preset</button></div></div>`;
  }
  function addPreset() {
    const name = $('newExtraPreset').value.trim();
    if (!name) return;
    const preset = {id:'extra-'+ctx.uid(),name};
    customExtras.push(preset);
    $('customExtraSettings').insertAdjacentHTML('beforeend',customRow(preset,'',true));
    $('newExtraPreset').value='';
    $('rate-'+preset.id).focus();
  }
  $('addExtraPreset').addEventListener('click',addPreset);
  $('newExtraPreset').addEventListener('keydown',event=>{
    if(event.key==='Enter'){event.preventDefault();addPreset();}
  });
  $('customExtraSettings').addEventListener('click',event=>{
    const button=event.target.closest('[data-remove-preset]');
    if(!button)return;
    customExtras=customExtras.filter(preset=>preset.id!==button.dataset.removePreset);
    button.closest('[data-custom-preset]').remove();
  });
  function settingsOpened(settings) {
    const form=$('settingsForm').elements, rules=settings.quoteDefaults;
    form.pricingMethod.value=rules.method;
    form.applyPricingMethod.checked=false;
    form.professionalMode.checked=settings.professionalMode;
    form.minimum.value=rules.minimum;
    form.docVisibility.value=settings.documentOptions.visibility;
    form.includeChecklist.checked=settings.documentOptions.includeChecklist;
    form.offerExtras.checked=settings.documentOptions.offerExtras;
    $('unitSettings').innerHTML=typeEntries.map(([type,label])=>`<details class="scope"><summary>${label}</summary><div class="fields two">
      <div><label for="hourly-${type}">Per cleaner / hour ($)</label>${moneyInput('hourly-'+type,rules.hourlyRates[type])}</div>
      <div><label for="area-${type}">Per square foot ($)</label><input type="number" id="area-${type}" name="area-${type}" value="${rules.areaRates[type]}" min="0" max="1000000" step="0.0001" placeholder="Set rate" inputmode="decimal"></div></div></details>`).join('');
    $('minimumSettings').innerHTML=typeEntries.map(([type,label])=>`<div><label for="minimum-${type}">${label} ($)</label>${moneyInput('minimum-'+type,rules.minimums[type],'Use general')}</div>`).join('');
    $('cleaningSettings').innerHTML=typeEntries.map(([type,label])=>`<details class="scope"><summary>${label}</summary>
      <label class="setting-check"><input type="checkbox" name="enabled-${type}" ${settings.enabledTypes.includes(type)?'checked':''}> Offer this cleaning type</label>
      <label class="setting-check"><input type="checkbox" name="repeat-${type}" ${rules.recurring[type].enabled?'checked':''}> Offer recurring visits</label>
      <div class="fields three">${Object.entries(FREQUENCIES).slice(1).map(([key,f])=>`<div><label for="discount-${type}-${key}">${f.label} (%)</label><input type="number" id="discount-${type}-${key}" name="discount-${type}-${key}" min="0" max="100" step="0.01" inputmode="decimal" value="${rules.recurring[type].discounts[key]}"></div>`).join('')}</div></details>`).join('');
    $('extraAvailability').innerHTML=EXTRA_PRESETS.map(preset=>`<label class="setting-check"><input type="checkbox" name="show-${preset.id}" ${settings.hiddenExtras.includes(preset.id)?'':'checked'}> ${preset.name}</label>`).join('');
    customExtras=settings.customExtras.map(preset=>({...preset}));
    $('newExtraPreset').value='';
    $('customExtraSettings').innerHTML=customExtras.map(preset=>customRow(preset,settings.extraPrices[preset.id],!settings.hiddenExtras.includes(preset.id))).join('');
  }
  function settingsValues(form,settings) {
    const byType=read=>Object.fromEntries(typeEntries.map(([type])=>[type,read(type)]));
    const enabledTypes=Object.keys(TYPES).filter(type=>form.has('enabled-'+type));
    if(!enabledTypes.length)throw new Error('Keep at least one cleaning type available.');
    const customPresets=customExtras.map(preset=>({...preset,name:String(form.get('name-'+preset.id)||'').trim()}));
    if(customPresets.some(preset=>!preset.name))throw new Error('Give each custom extra a name or remove its preset.');
    const extraPrices={...settings.extraPrices};
    for(const preset of customPresets)extraPrices[preset.id]=form.get('rate-'+preset.id);
    return {
      enabledTypes,extraPrices,customExtras:customPresets,
      hiddenExtras:[...EXTRA_PRESETS,...customPresets].filter(preset=>!form.has('show-'+preset.id)).map(preset=>preset.id),
      professionalMode:form.has('professionalMode'),
      documentOptions:{visibility:form.get('docVisibility'),includeChecklist:form.has('includeChecklist'),offerExtras:form.has('offerExtras')},
      quoteDefaults:{
        method:form.get('pricingMethod'),
        hourlyRates:byType(type=>form.get('hourly-'+type)),
        areaRates:byType(type=>form.get('area-'+type)),
        minimum:form.get('minimum'),
        minimums:byType(type=>form.get('minimum-'+type)),
        recurring:byType(type=>({enabled:form.has('repeat-'+type),discounts:Object.fromEntries(Object.keys(FREQUENCIES).slice(1).map(key=>[key,form.get(`discount-${type}-${key}`)]))}))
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
    $('unitRateLabel').textContent=hourly?'Rate per cleaner / hour ($)':'Rate per square foot ($)';
    $('unitRate').placeholder=draft.quoteRules?.[hourly?'hourlyRates':'areaRates']?.[draft.cleanType]||'Set rate';
  }
  return {settingsOpened,settingsValues,render};
}
