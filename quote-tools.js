import {WINDOW_SERVICES,isWindowExtra} from './catalog.mjs?v=14';
import {setWindowCounts} from './window-services.mjs?v=14';
import {automaticBase,DEFAULT_ROOMS,normalizeRoomPricing} from './estimator.mjs?v=14';
import {ROOMS,money,cents,quantity,roomDescriptions} from './pricing.mjs?v=14';

export function initQuoteTools(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape;
 const house=$('cleanTypes').closest('.card');house.id='houseCleaningCard';

 const rooms=$('rooms'),oldScope=rooms.closest('details');oldScope.querySelector('summary').textContent='Custom service scope';oldScope.querySelector('.hint')?.remove();
 $('cleanTypes').insertAdjacentHTML('beforebegin','<div class="rooms-heading"><label>Rooms to clean</label><button type="button" class="text-button" data-action="clearRooms">Clear rooms</button></div><div id="pricedRooms"></div><p id="roomSelectionSummary" class="hint"></p>');$('pricedRooms').append(rooms);
 document.querySelector('#notesDetails .disclosure-body').prepend(oldScope);
 $('basePrice').closest('.pricing-fields').insertAdjacentHTML('afterend','<div class="auto-price-controls"><p id="autoPriceHint" class="hint"></p><div class="button-row"><button type="button" class="text-button" data-action="autoPrice" id="autoPriceButton">Use calculated price</button><button type="button" class="text-button" data-action="fixedPrice" id="fixedPriceButton">Use a fixed quote</button></div></div>');
 $('basePrice').previousElementSibling?.setAttribute('aria-hidden','true');
 const extras=$('extraPresets').closest('.card');$('tallyDetails').insertAdjacentHTML('beforebegin','<details class="scope window-panel" id="windowPanel"><summary>Window tally <span id="windowServiceCount">0 services</span></summary><div class="disclosure-body"><p class="hint">Count each requested service. Glass and sills/seals have separate prices.</p><div class="window-bulk"><div class="window-bulk-heading"><label for="windowBulkCount">Count once, apply to selected services</label><button type="button" class="text-button" data-action="copyInsideCount">Use inside count</button></div><div class="add-row"><input id="windowBulkCount" type="number" inputmode="numeric" min="0" max="10000" step="1" value="0" aria-label="Window count to apply"><button type="button" class="btn secondary" data-action="applyWindowCount">Apply count</button></div><div class="window-bulk-choices"><label><input type="checkbox" data-bulk-service="interiorWindows" checked> Inside</label><label><input type="checkbox" data-bulk-service="windowSills"> Sills / seals</label><label><input type="checkbox" data-bulk-service="exteriorWindows"> Outside</label></div><p id="windowBulkStatus" class="hint" role="status">Apply sets the count; it does not add the same windows twice.</p></div><div id="windowRows"></div><div id="legacyWindowRows"></div></div></details>');
 $('tallyDetails').querySelector('summary').innerHTML='Other counted items <span id="tallyCount"></span>';
 $('standard').hidden=true;
 $('mobileTotal').insertAdjacentHTML('afterend','<span id="mobilePriceNote" class="mobile-price-note"></span>');
 const settingsHeading=$('baseSettings').previousElementSibling.previousElementSibling;settingsHeading.textContent='Reference home prices · optional';$('baseSettings').previousElementSibling.textContent='Optional prices for 3 bedrooms, 2 bathrooms, 1 kitchen, and 1 living/dining area. Other room selections scale from these. Blank fields use the starter model below.';
 $('baseSettings').insertAdjacentHTML('afterend','<details class="scope" id="roomPricingSettings"><summary>Room-pricing formula & condition adjustments</summary><p class="hint">Editable starting weights, calibrated to the saved 93612 provider examples. Standard starts around $260 for the reference home. These weights are model assumptions; review them for your business.</p><div id="roomRateFields" class="fields two"></div><h3>Service multipliers</h3><div id="serviceFactorFields" class="fields two"></div><h3>Condition multipliers</h3><div id="conditionFactorFields" class="fields three"></div><label for="room-round">Round the calculated base to</label><select id="room-round" name="room-round"><option value="1">Nearest $1</option><option value="5">Nearest $5</option><option value="10">Nearest $10</option></select><p class="hint">Setup and room weights are scaled by the reference price, cleaning type, and condition. Setup applies once when any house rooms are selected. Excluded rooms cost $0. Your frequency discount applies afterward to house cleaning only.</p></details>');
 document.querySelector('.editor').insertAdjacentHTML('afterbegin','<p class="notice" id="legacyJobMode" hidden>This saved quote has no house-cleaning charge. <button type="button" class="text-button" data-action="restoreHouse">Add home cleaning</button></p>');
 let modeWasWindows=null;
 function rateFor(id){return Object.hasOwn(ctx.draft().windowRates,id)?ctx.draft().windowRates[id]:ctx.office().settings.extraPrices[id];}
 function controls(service,extra,index){const id=extra?.id,count=extra?quantity(extra.quantity):0,rate=extra?.price??rateFor(service.id),suffix=id||service.id,label=service.name+(index>0?' · saved rate '+(index+1):'');return `<div class="window-row"><button type="button" class="counter-label" data-action="windowCount" data-kind="${service.id}" ${id?`data-id="${e(id)}"`:''} data-delta="1">${e(label)}<small>Tap to add 1</small></button><div class="counter-controls"><button type="button" class="step" data-action="windowCount" data-kind="${service.id}" ${id?`data-id="${e(id)}"`:''} data-delta="-1" aria-label="Subtract one ${e(label)}" ${!count?'disabled':''}>−</button><span class="counter-number">${count}</span><button type="button" class="step plus" data-action="windowCount" data-kind="${service.id}" ${id?`data-id="${e(id)}"`:''} data-delta="1" aria-label="Add one ${e(label)}">+</button></div><div class="unit-price"><label for="window-rate-${e(suffix)}">Price each</label>${ctx.priceInput(`id="window-rate-${e(suffix)}" ${id?`data-extra="${e(id)}" data-prop="price"`:`data-window-rate="${service.id}"`}`,rate)}</div></div>`;}
 function renderWindows(){const d=ctx.draft();$('windowRows').innerHTML=WINDOW_SERVICES.map(service=>{const entries=d.extras.filter(x=>x.presetId===service.id);return entries.length?entries.map((extra,index)=>controls(service,extra,index)).join(''):ctx.office().settings.hiddenExtras.includes(service.id)?'':controls(service,null,0);}).join('');
  for(const input of document.querySelectorAll('[data-bulk-service]')){
   const hidden=ctx.office().settings.hiddenExtras.includes(input.dataset.bulkService);
   input.disabled=hidden;
   input.closest('label').hidden=hidden;
  }
  document.querySelector('.window-bulk').hidden=WINDOW_SERVICES.every(service=>ctx.office().settings.hiddenExtras.includes(service.id));
  $('windowPanel').hidden=document.querySelector('.window-bulk').hidden&&!d.extras.some(isWindowExtra)&&!quantity(d.counts.windows);
  $('legacyWindowRows').innerHTML=quantity(d.counts.windows)?`<div class="legacy-window-note"><p class="hint">Previous unclassified window count · kept at its original price. These are already counted below.</p>${ctx.tallyRow('windows','Previous window tally',d.windowPrice)}</div>`:'';
  $('windowServiceCount').textContent=(d.extras.filter(isWindowExtra).reduce((sum,x)=>sum+quantity(x.quantity),0)+quantity(d.counts.windows))+' service counts';
 }
 function renderSummary(){const d=ctx.draft(),auto=automaticBase(d,ctx.office().settings);$('houseCleaningCard').hidden=d.windowsOnly;oldScope.hidden=d.windowsOnly;
  $('legacyJobMode').hidden=!d.windowsOnly;
  if(modeWasWindows!==d.windowsOnly){if(d.windowsOnly)$('windowPanel').open=true;modeWasWindows=d.windowsOnly;}
  $('roomSelectionSummary').textContent=roomDescriptions(d).join(' · ')||'No house rooms selected. Add only the rooms being cleaned.';
  const adjusted=d.adjustmentCents?` · ${d.adjustmentCents>0?'+':'−'}${money(Math.abs(d.adjustmentCents))} adjustment`:'';
  const roomMethod=!d.pricingMethod||d.pricingMethod==='room';
  $('autoPriceHint').textContent=d.pricingMode==='auto'?(auto.amount===null?(auto.missing?.length?'Enter '+auto.missing.join(', ')+'.':auto.missingRooms?.length?'Set the room weight for '+auto.missingRooms.join(', ')+'.':'Set a reference price or service multiplier for this cleaning type.'):(roomMethod?'Automatic room price':d.pricingMethod==='hourly'?'Hourly estimate':'Square-foot estimate')+adjusted+' · edit to adjust.'): 'Fixed quote · use calculated price to reprice this visit.';
  $('autoPriceButton').textContent=auto.amount===null?'Use calculated pricing':'Use calculated '+money(auto.amount);$('autoPriceButton').hidden=d.pricingMode==='auto'&&!d.adjustmentCents;$('fixedPriceButton').hidden=d.pricingMode==='manual';
  if(document.activeElement!==$('basePrice'))$('basePrice').value=d.basePrice;
 }
 document.addEventListener('input',event=>{const field=event.target;if(!field.dataset.windowRate)return;ctx.remember();ctx.draft().windowRates[field.dataset.windowRate]=field.value;ctx.persist();ctx.updateSummary();});
 $('basePrice').addEventListener('blur',()=>{$('basePrice').value=ctx.draft().basePrice;});
 document.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(!button)return;const {action,id}=button.dataset;
  if(action==='restoreHouse')ctx.mutate(()=>ctx.draft().windowsOnly=false);
  else if(action==='copyInsideCount'){$('windowBulkCount').value=ctx.draft().extras.filter(x=>x.presetId==='interiorWindows').reduce((sum,x)=>sum+quantity(x.quantity),0);$('windowBulkStatus').textContent='Inside count copied. Select the services you want, then Apply count.';}
  else if(action==='applyWindowCount'){const ids=[...document.querySelectorAll('[data-bulk-service]:checked:not(:disabled)')].map(x=>x.dataset.bulkService),field=$('windowBulkCount');if(!ids.length||!field.value||!field.checkValidity()){$('windowBulkStatus').textContent='Enter a whole count and select at least one service.';return;}try{const d=ctx.draft();for(const id of ids)if(d.extras.filter(x=>x.presetId===id).length>1)throw new Error('Multiple saved rates: adjust those rows separately to keep their prices.');ctx.mutate(()=>setWindowCounts(d,ids,field.value,ctx.office().settings.extraPrices,ctx.uid));$('windowBulkStatus').textContent='Count applied to the selected services.';}catch(error){$('windowBulkStatus').textContent=error.message;}}
  else if(action==='clearRooms')ctx.mutate(()=>{for(const key of Object.keys(ROOMS))ctx.draft().rooms[key]=0;for(const room of ctx.draft().customRooms)room.count=0;});
  else if(action==='autoPrice')ctx.mutate(()=>{ctx.draft().pricingMode='auto';ctx.draft().adjustmentCents=0;});
  else if(action==='fixedPrice')ctx.mutate(()=>{ctx.draft().pricingMode='manual';ctx.draft().adjustmentCents=0;});
  else if(action==='windowCount'){const service=WINDOW_SERVICES.find(x=>x.id===button.dataset.kind);if(!service)return;ctx.mutate(()=>{const d=ctx.draft();let extra=id?d.extras.find(x=>x.id===id):d.extras.find(x=>x.presetId===service.id);if(!extra&&Number(button.dataset.delta)>0){extra={id:ctx.uid(),name:service.name,presetId:service.id,condition:'',quantity:0,price:rateFor(service.id)};d.extras.push(extra);}if(extra){const next=quantity(extra.quantity+Number(button.dataset.delta));if(next===0){d.windowRates[service.id]=extra.price;d.extras=d.extras.filter(x=>x.id!==extra.id);}else extra.quantity=next;}});}
 });
 return {
  render(){renderWindows();renderSummary();},renderSummary,
  settingsOpened(){const m=ctx.office().settings.roomPricing;
   $('roomRateFields').innerHTML=Object.entries({setup:'Base charge per visit',...ROOMS}).map(([key,label])=>`<div><label for="room-${key}">${label}</label>${ctx.priceInput(`id="room-${key}" name="room-${key}"${key==='setup'?' aria-describedby="setupExplanation"':''}`,m[key])}${key==='setup'?'<p class="hint" id="setupExplanation">The room estimate starts with this amount once per visit, then adds the selected room prices. For example, $50 base + one $25 bedroom gives $75 before any multipliers, discounts, or minimums. Set it to 0 to skip the base charge.</p>':''}</div>`).join('');
   $('serviceFactorFields').innerHTML=Object.entries({standard:'Standard',deep:'Deep',move:'Move in/out',construction:'Post-build'}).map(([key,label])=>`<div><label for="factor-${key}">${label}</label><input id="factor-${key}" name="factor-${key}" type="number" min="0.1" max="10" step="0.01" value="${e(m.multipliers[key])}" placeholder="Set multiplier"></div>`).join('');
   $('conditionFactorFields').innerHTML=Object.entries({light:'Light',average:'Average',heavy:'Heavy'}).map(([key,label])=>`<div><label for="condition-factor-${key}">${label}</label><input id="condition-factor-${key}" name="condition-factor-${key}" type="number" min="0.1" max="10" step="0.01" value="${e(m.condition[key])}"></div>`).join('');$('room-round').value=m.roundTo;
   $('windowDefault').closest('.fields').hidden=!quantity(ctx.draft().counts.windows);
   $('windowDefault').labels[0].textContent='Previous window tally · price each';
  },
  settingsValues(fd){const m={multipliers:{},condition:{}};for(const key of ['setup',...Object.keys(DEFAULT_ROOMS)])m[key]=String(fd.get('room-'+key)||'0');for(const key of ['standard','deep','move','construction'])m.multipliers[key]=String(fd.get('factor-'+key)||'');for(const key of ['light','average','heavy'])m.condition[key]=String(fd.get('condition-factor-'+key)||'1');m.roundTo=fd.get('room-round');return normalizeRoomPricing(m);}
 };
}
