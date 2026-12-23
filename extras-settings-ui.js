import {CONDITIONS,extraRate,hasConditionRates} from './pricing.mjs?v=25';
import {EXTRA_PRESETS,isWindowExtra,orderedExtras,isDishesName} from './catalog.mjs?v=25';
import {SERVICE_CATEGORIES} from './service-categories.mjs?v=25';

export function initExtraSettings({escape,priceInput,uid}) {
  const $=id=>document.getElementById(id);
  const section=key=>document.querySelector(`[data-settings-section="${key}"]`);
  section('extras').insertAdjacentHTML('beforeend','<p class="hint">Set the price per window and choose which services are available in the window tally.</p><div id="windowSettings" class="fields two"></div>');
  section('order').insertAdjacentHTML('beforeend',`
    <p class="hint">Move presets with the arrows. Default prices apply when you add an extra to a walkthrough.</p>
    <div class="add-row"><input id="newExtraPreset" aria-label="New preset name" maxlength="100" placeholder="e.g. Clean blinds">
    <button type="button" class="btn secondary" id="addExtraPreset">Add preset</button></div>
    <div id="extraOrderList" class="extra-settings-list"></div>`);
  $('estimateSettings').insertAdjacentHTML('beforeend',`
    <details class="scope" id="estimatePresetSettings">
      <summary>Default optional extras <span id="estimatePresetCount"></span></summary>
      <p class="hint">Checked extras are selected when you create an estimate. You can change that estimate’s list before saving.</p>
      <div id="estimatePresetList" class="fields two"></div>
    </details>`);
  const order=$('extraOrderList'),windows=$('windowSettings');
  const windowPresets=EXTRA_PRESETS.filter(preset=>isWindowExtra({presetId:preset.id}));
  let exclusions=new Set();
  function toggles(preset,settings) {
    const id=preset.id;
    return `<div class="preset-toggles">
      <label class="setting-check"><input type="checkbox" name="show-${id}" ${settings.hiddenExtras.includes(id)?'':'checked'}> Show in walkthrough</label>
    </div>`;
  }
  function price(name,label,rate) {
    return `<div><label for="${name}">${label}</label>${priceInput(`id="${name}" name="${name}"`,rate,'Price')}</div>`;
  }
  function row(preset,settings) {
    const id=preset.id,custom=id.startsWith('extra-');
    const heading=custom?`<label class="sr-only" for="name-${id}">Preset name</label><input id="name-${id}" name="name-${id}" value="${escape(preset.name)}" maxlength="100" required>`:`<strong>${escape(preset.name)}</strong>`;
    const rates=hasConditionRates(id)?`<div class="fields three">${Object.entries(CONDITIONS).map(([condition,label])=>price(id+'-'+condition,label,extraRate(settings,id,condition))).join('')}</div>`:price('preset-'+id,'Price '+preset.unit,extraRate(settings,id));
    return `<section class="extra-setting" data-preset-row="${id}" data-preset-name="${escape(preset.name)}"><div class="preset-heading">${heading}
      <div class="reorder-controls"><button type="button" data-move="up" aria-label="Move ${escape(preset.name)} up">↑</button><button type="button" data-move="down" aria-label="Move ${escape(preset.name)} down">↓</button></div></div>
      ${rates}${toggles(preset,settings)}
      ${custom?`<fieldset><legend>Show for services</legend>${Object.entries(SERVICE_CATEGORIES).map(([key,{label}])=>`<label class="setting-check"><input type="checkbox" name="service-${id}" value="${key}" ${preset.categories?.includes(key)?'checked':''}> ${label}</label>`).join('')}</fieldset><button type="button" class="text-button" data-remove-preset>Remove preset</button>`:''}</section>`;
  }
  function updateArrows(){
    for(const item of order.children){
      item.querySelector('[data-move=up]').disabled=!item.previousElementSibling;
      item.querySelector('[data-move=down]').disabled=!item.nextElementSibling;
    }
  }
  function drawEstimatePresets(){
    const rows=Array.from(order.children,item=>({
      id:item.dataset.presetRow,
      name:item.querySelector('input[name^=name-]')?.value.trim()||item.dataset.presetName
    }));
    const available=[...rows,...windowPresets].filter(preset=>$('settingsForm').elements.namedItem('show-'+preset.id)?.checked);
    $('estimatePresetList').innerHTML=available.map(({id,name})=>`<label class="setting-check"><input type="checkbox" data-estimate-preset="${id}" ${exclusions.has(id)?'':'checked'}> ${escape(name)}</label>`).join('');
    $('estimatePresetCount').textContent=available.filter(preset=>!exclusions.has(preset.id)).length+' selected';
  }
  $('estimatePresetList').addEventListener('change',event=>{
    const input=event.target,id=input.dataset.estimatePreset;
    if(input.checked)exclusions.delete(id);
    else exclusions.add(id);
    $('estimatePresetCount').textContent=$('estimatePresetList').querySelectorAll('input:checked').length+' selected';
  });
  for(const list of [order,windows])list.addEventListener('change',event=>{
    if(event.target.matches('input[name^=show-],input[name^=name-]'))drawEstimatePresets();
  });
  function addPreset(){
    const input=$('newExtraPreset'),name=input.value.trim();
    if(!name)return;
    if(isDishesName(name)){
      input.setCustomValidity('Edit the existing Dishes preset below.');
      input.reportValidity();
      return;
    }
    const preset={id:'extra-'+uid(),name,unit:'per item',categories:['residential']};
    order.insertAdjacentHTML('afterbegin',row(preset,{extraPrices:{},hiddenExtras:[]}));
    input.value='';
    updateArrows();
    drawEstimatePresets();
    $('preset-'+preset.id).focus();
  }
  $('addExtraPreset').addEventListener('click',addPreset);
  $('newExtraPreset').addEventListener('input',event=>event.target.setCustomValidity(''));
  $('newExtraPreset').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addPreset();}});
  order.addEventListener('click',event=>{
    const button=event.target.closest('[data-move],[data-remove-preset]');
    if(!button)return;
    const item=button.closest('[data-preset-row]');
    if(button.hasAttribute('data-remove-preset')){item.remove();$('newExtraPreset').focus();}
    else if(button.dataset.move==='up')item.previousElementSibling.before(item);
    else item.nextElementSibling.after(item);
    updateArrows();
    drawEstimatePresets();
    if(!button.disabled)button.focus({preventScroll:true});
    $('settingsStatus').textContent='';
  });
  return {
    settingsOpened(settings){
      exclusions=new Set(settings.documentOptions.optionalExtraExclusions);
      $('newExtraPreset').value='';
      $('newExtraPreset').setCustomValidity('');
      windows.innerHTML=windowPresets.map(preset=>`<div class="extra-setting">${price('preset-'+preset.id,preset.name+' · per window',extraRate(settings,preset.id))}${toggles(preset,settings)}</div>`).join('');
      order.innerHTML=orderedExtras(settings).filter(preset=>!isWindowExtra({presetId:preset.id})).map(preset=>row(preset,settings)).join('');
      updateArrows();
      drawEstimatePresets();
    },
    settingsValues(form){
      const extraOrder=Array.from(order.children,item=>item.dataset.presetRow);
      const customExtras=extraOrder.filter(id=>id.startsWith('extra-')).map(id=>({id,name:String(form.get('name-'+id)).trim(),categories:form.getAll('service-'+id)}));
      if(customExtras.some(preset=>!preset.name))throw new Error('Give each custom extra a name or remove its preset.');
      if(customExtras.some(preset=>isDishesName(preset.name)))throw new Error('Dishes already has its own preset. Choose a different name for the custom extra.');
      const allIds=[...extraOrder,...windowPresets.map(preset=>preset.id)];
      const read=name=>String(form.get(name)||'');
      const extraPrices=Object.fromEntries(allIds.filter(id=>id!=='fridge').map(id=>[id,read(hasConditionRates(id)?id+'-average':'preset-'+id)]));
      return {
        extraPrices,extraOrder,customExtras,
        fridge:Object.fromEntries(Object.keys(CONDITIONS).map(condition=>[condition,read('fridge-'+condition)])),
        ovenConditionPrices:{light:read('oven-light'),heavy:read('oven-heavy')},
        dishesConditionPrices:{light:read('dishes-light'),heavy:read('dishes-heavy')},
        hiddenExtras:allIds.filter(id=>!form.has('show-'+id)),
        optionalExtraExclusions:allIds.filter(id=>exclusions.has(id)),
      };
    }
  };
}
