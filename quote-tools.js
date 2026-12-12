import {WINDOW_SERVICES,isWindowExtra} from './catalog.mjs?v=8';
import {automaticBase,DEFAULT_ROOMS,normalizeRoomPricing} from './estimator.mjs?v=8';
import {ROOMS,money,cents,quantity} from './pricing.mjs?v=8';

export function initQuoteTools(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape;
 const house=$('cleanTypes').closest('.card');house.id='houseCleaningCard';
 document.querySelector('.page-title').insertAdjacentHTML('afterend','<div class="job-modes" role="group" aria-label="Job type"><button type="button" data-action="jobMode" data-value="house">Home cleaning</button><button type="button" data-action="jobMode" data-value="windows">Windows / extras only</button></div>');
 const rooms=$('rooms'),oldScope=rooms.closest('details');oldScope.querySelector('summary').textContent='Custom service scope';oldScope.querySelector('.hint')?.remove();
 $('cleanTypes').insertAdjacentHTML('beforebegin','<div class="rooms-heading"><label>Rooms to clean</label><button type="button" class="text-button" data-action="clearRooms">Clear rooms</button></div><div id="pricedRooms"></div><p id="roomSelectionSummary" class="hint"></p>');$('pricedRooms').append(rooms);
 document.querySelector('#notesDetails .disclosure-body').prepend(oldScope);
 $('basePrice').closest('.pricing-fields').insertAdjacentHTML('afterend','<div class="auto-price-controls"><p id="autoPriceHint" class="hint"></p><div class="button-row"><button type="button" class="text-button" data-action="autoPrice" id="autoPriceButton">Use calculated price</button><button type="button" class="text-button" data-action="fixedPrice" id="fixedPriceButton">Use a fixed quote</button></div></div>');
 $('basePrice').previousElementSibling?.setAttribute('aria-hidden','true');
 const extras=$('extraPresets').closest('.card');extras.insertAdjacentHTML('beforebegin','<details class="card compact-disclosure window-panel" id="windowPanel"><summary>Window tally <span id="windowServiceCount">0 services</span></summary><div class="disclosure-body"><p class="hint">Count each requested service separately. Glass and sills/seals have independent counts and editable per-window prices.</p><div id="windowRows"></div><div id="legacyWindowRows"></div></div></details>');
 $('tallyDetails').querySelector('summary').innerHTML='Other counted items <span id="tallyCount"></span>';
 $('standard').hidden=true;
 $('mobileTotal').insertAdjacentHTML('afterend','<span id="mobilePriceNote" class="mobile-price-note"></span>');
 const settingsHeading=$('baseSettings').previousElementSibling.previousElementSibling;settingsHeading.textContent='Reference home prices · optional';$('baseSettings').previousElementSibling.textContent='Optional prices for 3 bedrooms, 2 bathrooms, 1 kitchen, and 1 living/dining area. Other room selections scale from these. Blank fields use the starter model below.';
 $('baseSettings').insertAdjacentHTML('afterend','<details class="scope" id="roomPricingSettings"><summary>Room-pricing formula & condition adjustments</summary><p class="hint">Editable MG Tally starting weights, calibrated to the saved 93612 provider examples. Standard starts around $260 for the reference home. These weights are model assumptions; review them for your business.</p><div id="roomRateFields" class="fields two"></div><h3>Service multipliers</h3><div id="serviceFactorFields" class="fields two"></div><h3>Condition multipliers</h3><div id="conditionFactorFields" class="fields three"></div><label for="room-round">Round the calculated base to</label><select id="room-round" name="room-round"><option value="1">Nearest $1</option><option value="5">Nearest $5</option><option value="10">Nearest $10</option></select><p class="hint">Setup and room weights are scaled by the reference price, cleaning type, and condition. Setup applies once when any house rooms are selected. Excluded rooms cost $0. Windows-only jobs have no house charge. Your frequency discount applies afterward to house cleaning only.</p></details>');
 let modeWasWindows=null;
 function rateFor(id){return Object.hasOwn(ctx.draft().windowRates,id)?ctx.draft().windowRates[id]:ctx.office().settings.extraPrices[id];}
 function controls(service,extra,index){const id=extra?.id,count=extra?quantity(extra.quantity):0,rate=extra?.price??rateFor(service.id),suffix=id||service.id,label=service.name+(index>0?' · saved rate '+(index+1):'');return `<div class="window-row"><button type="button" class="counter-label" data-action="windowCount" data-kind="${service.id}" ${id?`data-id="${e(id)}"`:''} data-delta="1">${e(label)}<small>Tap to add 1</small></button><div class="counter-controls"><button type="button" class="step" data-action="windowCount" data-kind="${service.id}" ${id?`data-id="${e(id)}"`:''} data-delta="-1" aria-label="Subtract one ${e(label)}" ${!count?'disabled':''}>−</button><span class="counter-number">${count}</span><button type="button" class="step plus" data-action="windowCount" data-kind="${service.id}" ${id?`data-id="${e(id)}"`:''} data-delta="1" aria-label="Add one ${e(label)}">+</button></div><div class="unit-price"><label for="window-rate-${e(suffix)}">$ each</label>${ctx.priceInput(`id="window-rate-${e(suffix)}" ${id?`data-extra="${e(id)}" data-prop="price"`:`data-window-rate="${service.id}"`}`,rate)}</div></div>`;}
 function renderWindows(){const d=ctx.draft();$('windowRows').innerHTML=WINDOW_SERVICES.map(service=>{const entries=d.extras.filter(x=>x.presetId===service.id);return entries.length?entries.map((extra,index)=>controls(service,extra,index)).join(''):controls(service,null,0);}).join('');
  $('legacyWindowRows').innerHTML=quantity(d.counts.windows)?`<div class="legacy-window-note"><p class="hint">Previous unclassified window count · kept at its original price. These are already counted below.</p>${ctx.tallyRow('windows','Previous window tally',d.windowPrice)}</div>`:'';
  $('windowServiceCount').textContent=(d.extras.filter(isWindowExtra).reduce((sum,x)=>sum+quantity(x.quantity),0)+quantity(d.counts.windows))+' service counts';
 }
 function renderSummary(){const d=ctx.draft(),auto=automaticBase(d,ctx.office().settings);$('houseCleaningCard').hidden=d.windowsOnly;oldScope.hidden=d.windowsOnly;
  document.querySelectorAll('[data-action="jobMode"]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.value==='windows')===d.windowsOnly)));
  if(modeWasWindows!==d.windowsOnly){if(d.windowsOnly)$('windowPanel').open=true;modeWasWindows=d.windowsOnly;}
  $('roomSelectionSummary').textContent=Object.entries(ROOMS).filter(([key])=>d.rooms[key]>0).map(([key,label])=>d.rooms[key]+' '+label.toLowerCase()).join(' · ')||'No house rooms selected. Add only the rooms being cleaned.';
  const adjusted=d.adjustmentCents?` · ${d.adjustmentCents>0?'+':'−'}${money(Math.abs(d.adjustmentCents))} adjustment`:'';
  $('autoPriceHint').textContent=d.pricingMode==='auto'?(auto.amount===null?'Set a reference price or service multiplier for this cleaning type.':'Automatic room price'+adjusted+' · edit to adjust.'): 'Fixed quote · use calculated price to reprice the selected rooms.';
  $('autoPriceButton').textContent=auto.amount===null?'Use room pricing':'Use calculated '+money(auto.amount);$('autoPriceButton').hidden=d.pricingMode==='auto'&&!d.adjustmentCents;$('fixedPriceButton').hidden=d.pricingMode==='manual';
  if(document.activeElement!==$('basePrice'))$('basePrice').value=d.basePrice;
 }
 document.addEventListener('input',event=>{const field=event.target;if(!field.dataset.windowRate)return;ctx.remember();ctx.draft().windowRates[field.dataset.windowRate]=field.value;ctx.persist();ctx.updateSummary();});
 $('basePrice').addEventListener('blur',()=>{$('basePrice').value=ctx.draft().basePrice;});
 document.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(!button)return;const {action,id}=button.dataset;
  if(action==='jobMode')ctx.mutate(()=>ctx.draft().windowsOnly=button.dataset.value==='windows');
  else if(action==='clearRooms')ctx.mutate(()=>{for(const key of Object.keys(ROOMS))ctx.draft().rooms[key]=0;});
  else if(action==='autoPrice')ctx.mutate(()=>{ctx.draft().pricingMode='auto';ctx.draft().adjustmentCents=0;});
  else if(action==='fixedPrice')ctx.mutate(()=>{ctx.draft().pricingMode='manual';ctx.draft().adjustmentCents=0;});
  else if(action==='windowCount'){const service=WINDOW_SERVICES.find(x=>x.id===button.dataset.kind);if(!service)return;ctx.mutate(()=>{const d=ctx.draft();let extra=id?d.extras.find(x=>x.id===id):d.extras.find(x=>x.presetId===service.id);if(!extra&&Number(button.dataset.delta)>0){extra={id:ctx.uid(),name:service.name,presetId:service.id,condition:'',quantity:0,price:rateFor(service.id)};d.extras.push(extra);}if(extra){const next=quantity(extra.quantity+Number(button.dataset.delta));if(next===0){d.windowRates[service.id]=extra.price;d.extras=d.extras.filter(x=>x.id!==extra.id);}else extra.quantity=next;}});}
 });
 return {
  render(){renderWindows();renderSummary();},renderSummary,
  settingsOpened(){const m=ctx.office().settings.roomPricing;
   $('roomRateFields').innerHTML=Object.entries({setup:'One-time setup',...ROOMS}).map(([key,label])=>`<div><label for="room-${key}">${label} ($)</label>${ctx.priceInput(`id="room-${key}" name="room-${key}"`,m[key])}</div>`).join('');
   $('serviceFactorFields').innerHTML=Object.entries({standard:'Standard',deep:'Deep',move:'Move in/out',construction:'Post-build'}).map(([key,label])=>`<div><label for="factor-${key}">${label}</label><input id="factor-${key}" name="factor-${key}" type="number" min="0.1" max="10" step="0.01" value="${e(m.multipliers[key])}" placeholder="Set multiplier"></div>`).join('');
   $('conditionFactorFields').innerHTML=Object.entries({light:'Light',average:'Average',heavy:'Heavy'}).map(([key,label])=>`<div><label for="condition-factor-${key}">${label}</label><input id="condition-factor-${key}" name="condition-factor-${key}" type="number" min="0.1" max="10" step="0.01" value="${e(m.condition[key])}"></div>`).join('');$('room-round').value=m.roundTo;
   $('windowDefault').closest('div').hidden=!quantity(ctx.draft().counts.windows);$('windowDefault').previousElementSibling.textContent='Previous window tally ($ each)';
  },
  settingsValues(fd){const m={multipliers:{},condition:{}};for(const key of ['setup',...Object.keys(DEFAULT_ROOMS)])m[key]=String(fd.get('room-'+key)||'0');for(const key of ['standard','deep','move','construction'])m.multipliers[key]=String(fd.get('factor-'+key)||'');for(const key of ['light','average','heavy'])m.condition[key]=String(fd.get('condition-factor-'+key)||'1');m.roundTo=fd.get('room-round');return normalizeRoomPricing(m);}
 };
}
