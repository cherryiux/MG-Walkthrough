import {ROOMS,quantity,money,cents} from './pricing.mjs?v=24';
import {normalizeRoomShortcuts,normalizeRoomPriceChoices,roomChoicePrice,roomNameKey,walkthroughRoomCounters,roomPresetsFor} from './room-options.mjs?v=24';
import {isResidential} from './service-categories.mjs?v=24';

export function initServiceOptions(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape;
 document.querySelector('.rooms-heading button').insertAdjacentHTML('beforebegin','<button type="button" class="text-button" data-action="addRoom">+ Add room</button>');
 $('dialogs').insertAdjacentHTML('beforeend',`<dialog id="roomEditorDialog" class="wide-dialog"><div class="dialog-heading"><h2 id="roomEditorTitle">Add a room</h2><button type="button" class="close" data-close aria-label="Close room editor">×</button></div><form id="roomEditorForm"><div class="dialog-body"><label for="roomPreset">Room</label><select id="roomPreset"></select><div id="customRoomNameField" hidden><label for="roomName">Custom room name</label><input id="roomName" maxlength="100" required placeholder="e.g. Playroom"></div><label for="roomPriceChoice">Standard room price</label><select id="roomPriceChoice"></select><div id="customRoomPriceField" hidden><label for="customRoomPrice">Custom amount</label>${ctx.priceInput('id="customRoomPrice"','','Set price')}</div><p class="hint">Cleaning type and condition multipliers apply to this room. Fixed quotes keep their agreed amount. Manage room shortcuts and price choices in Settings → House cleaning prices.</p><p id="roomEditorError" class="hint" role="status"></p></div><div class="dialog-footer"><button type="button" class="btn outline" id="removeCustomRoom">Remove room</button><button type="submit" class="btn">Save room</button></div></form></dialog>`);
 document.querySelector('[data-settings-section="house"]').insertAdjacentHTML('beforeend',`<details class="scope" id="roomShortcutSettings"><summary>Room shortcuts & price choices</summary><h3>Room shortcuts</h3><div id="roomShortcutChips" class="setting-chips"></div><div class="add-row"><input id="newRoomShortcut" maxlength="100" placeholder="e.g. Playroom" aria-label="New room shortcut"><button type="button" class="btn secondary" data-room-setting="addName">Add room</button></div><h3>Room price choices</h3><p class="hint">New rooms start with the first saved price. Removing a choice keeps rates already used in walkthroughs and agreements. A custom amount is always available.</p><div id="roomPriceChips" class="setting-chips"></div><div class="add-row">${ctx.priceInput('id="newRoomPriceChoice" aria-label="New room price choice"','','e.g. 40')}<button type="button" class="btn secondary" data-room-setting="addPrice">Add price</button></div><p id="roomShortcutStatus" class="hint" role="status"></p></details>`);
 let editingId=null,shortcutDraft=[],priceDraft=[];
 const settings=()=>ctx.office().settings;
 const roomPresets=()=>roomPresetsFor(ctx.draft(),settings());
 const shortcuts=()=>normalizeRoomShortcuts([...(ctx.draft().cleanType==='office'?[]:settings().roomShortcuts),...roomPresets().filter(room=>room.name).map(room=>room.name)]);
 const prices=()=>settings().roomPriceChoices;
 const showRoomPrice=()=>isResidential(ctx.draft().cleanType)||ctx.draft().pricingMethod==='room';
 const roomByName=name=>ctx.draft().customRooms.find(room=>roomNameKey(room.name)===roomNameKey(name));
 const presetByName=name=>roomPresets().find(room=>room.name&&roomNameKey(room.name)===roomNameKey(name));
 function priceForName(name){
  const preset=presetByName(name);
  const saved=ctx.draft().customRooms.find(room=>room.id===preset?.id)||roomByName(name);
  return saved?.price??(preset?.price||prices()[0]||'');
 }
 function priceOptions(value){
  const choices=prices(),current=roomChoicePrice(value),ordered=normalizeRoomPriceChoices([...choices,current]);
  $('roomPriceChoice').innerHTML='<option value="">Choose a price</option>'+ordered.map(p=>`<option value="${p}">${choices.includes(p)?'':'Current price · '}${e(money(cents(p)))}</option>`).join('')+'<option value="custom">Custom amount…</option>';
  $('roomPriceChoice').value=current??(choices.length?'':'custom');$('customRoomPrice').value=current??value??'';$('customRoomPriceField').hidden=$('roomPriceChoice').value!=='custom';
 }
 function editRoom(id){
  const saved=ctx.draft().customRooms.find(room=>room.id===id);
  const room=saved||roomPresets().find(room=>room.id===id);
  editingId=room?.id||null;
  const names=shortcuts(),match=room?names.findIndex(name=>roomNameKey(name)===roomNameKey(room.name)):-1;
  $('roomEditorTitle').textContent=room?'Edit room':'Add a room';$('roomPreset').innerHTML=names.map((n,i)=>`<option value="${i}">${e(n)}</option>`).join('')+'<option value="custom">Custom room…</option>';
  $('roomPreset').value=room?(match<0?'custom':String(match)):(names.length?'0':'custom');
  $('roomPreset').disabled=Boolean(id&&roomPresets().some(preset=>preset.id===id));
  $('roomName').value=room?.name||names[0]||'';
  $('customRoomNameField').hidden=$('roomPreset').value!=='custom';
  $('roomName').readOnly=$('roomPreset').disabled;
  const byRoom=showRoomPrice();
  $('roomPriceChoice').hidden=$('roomPriceChoice').labels[0].hidden=!byRoom;
  $('roomPriceChoice').disabled=!byRoom;
  priceOptions(room?.price??priceForName($('roomName').value));
  $('roomEditorForm').querySelector('.hint').hidden=!byRoom;
  if(!byRoom)$('customRoomPriceField').hidden=true;
  $('removeCustomRoom').hidden=!saved;$('roomEditorError').textContent='';$('roomEditorDialog').showModal();
 }
 $('roomPreset').addEventListener('change',()=>{const custom=$('roomPreset').value==='custom';$('customRoomNameField').hidden=!custom;$('roomName').value=custom?'':shortcuts()[Number($('roomPreset').value)];if(!editingId&&!$('roomPriceChoice').hidden)priceOptions(priceForName($('roomName').value));$('roomEditorError').textContent='';if(custom)$('roomName').focus();});
 $('roomPriceChoice').addEventListener('change',()=>{const custom=$('roomPriceChoice').value==='custom';$('customRoomPriceField').hidden=!custom;$('customRoomPrice').value=custom?'':$('roomPriceChoice').value;$('roomEditorError').textContent='';if(custom)$('customRoomPrice').focus();});
 $('roomEditorForm').addEventListener('submit',event=>{
  event.preventDefault();
  const name=$('roomName').value.trim(),byRoom=showRoomPrice(),price=byRoom?$('customRoomPrice').value:'';
  if(!name)return;
  const d=ctx.draft(),edited=d.customRooms.find(room=>room.id===editingId);
  const targetPreset=presetByName(name);
  const existing=d.customRooms.find(room=>room.id===targetPreset?.id)||roomByName(name);
  if(editingId&&targetPreset&&targetPreset.id!==editingId&&(!edited||roomNameKey(edited.name)!==roomNameKey(name))){$('roomEditorError').textContent='That room already has a counter. Edit that counter to change its rate.';return;}
  const differentRate=byRoom&&existing&&cents(existing.price)!==cents(price);
  if(existing&&existing!==edited&&(editingId||differentRate&&(existing.count||d.floorRooms[existing.id]))){
   $('roomEditorError').textContent='That room already has a counter. Edit its room card to change its rate, or use a different name.';
   return;
  }
  ctx.mutate(()=>{
   if(edited){edited.name=name;if(byRoom){edited.price=price;edited.usesDefault=false;}}
   else if(existing){
    if(byRoom){
      if(cents(existing.price)!==cents(price))existing.usesDefault=false;
      existing.price=price;
    }
    existing.count=quantity(existing.count+1);
   }
   else d.customRooms.push({id:editingId||targetPreset?.id||'room-'+ctx.uid(),name,price,count:editingId?0:1,usesDefault:false});
  });
  $('roomEditorDialog').close();
 });
 $('removeCustomRoom').addEventListener('click',()=>{ctx.mutate(()=>{const d=ctx.draft();d.customRooms=d.customRooms.filter(r=>r.id!==editingId);delete d.floorRooms?.[editingId];});$('roomEditorDialog').close();});
 function drawSettings(){
  $('roomShortcutChips').innerHTML=shortcutDraft.map((name,i)=>`<span class="setting-chip">${e(name)}<button type="button" data-room-setting="removeName" data-index="${i}" aria-label="Remove ${e(name)} shortcut">×</button></span>`).join('')||'<p class="hint">Custom room names are still available.</p>';
  $('roomPriceChips').innerHTML=priceDraft.map((price,i)=>`<span class="setting-chip">${e(money(cents(price)))}<button type="button" data-room-setting="removePrice" data-index="${i}" aria-label="Remove ${e(money(cents(price)))} price choice">×</button></span>`).join('')||'<p class="hint">Enter a custom amount when adding a room.</p>';
 }
 $('roomShortcutSettings').addEventListener('click',event=>{const b=event.target.closest('[data-room-setting]');if(!b)return;$('roomShortcutStatus').textContent='';const action=b.dataset.roomSetting;
  if(action==='addName'){const name=$('newRoomShortcut').value.trim();if(!name)return;const next=normalizeRoomShortcuts([...shortcutDraft,name]);if(next.length===shortcutDraft.length){$('roomShortcutStatus').textContent='That room shortcut already exists.';return;}shortcutDraft=next;$('newRoomShortcut').value='';}
  else if(action==='addPrice'){const price=roomChoicePrice($('newRoomPriceChoice').value);if(price===null){$('roomShortcutStatus').textContent='Enter a valid price, or 0 for an included room.';return;}if(priceDraft.includes(price)){$('roomShortcutStatus').textContent='That price choice already exists.';return;}priceDraft=normalizeRoomPriceChoices([...priceDraft,price]);$('newRoomPriceChoice').value='';}
  else if(action==='removeName')shortcutDraft.splice(Number(b.dataset.index),1);
  else if(action==='removePrice')priceDraft.splice(Number(b.dataset.index),1);
  drawSettings();
 });
 for(const [id,action] of [['newRoomShortcut','addName'],['newRoomPriceChoice','addPrice']])$(id).addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();document.querySelector(`[data-room-setting="${action}"]`).click();}});
 document.addEventListener('click',event=>{
  const b=event.target.closest('[data-action]');if(!b)return;
  const {action,id}=b.dataset;
  if(action==='addRoom')editRoom();
  else if(action==='editRoom')editRoom(id);
  else if(action==='organizeRooms')ctx.showSettings('house');
  else if(action==='customRoomCount')ctx.mutate(()=>{
   const d=ctx.draft(),room=d.customRooms.find(room=>room.id===id);
   if(room)room.count=quantity(room.count+Number(b.dataset.delta));
   else if(Number(b.dataset.delta)>0){
    const preset=roomPresets().find(room=>room.id===id);
    if(preset)d.customRooms.push({id,name:preset.name,price:preset.price,count:1,usesDefault:true});
   }
  });
 });
 return {
  renderRooms(){
   const office=ctx.draft().cleanType==='office';
   const byRoom=showRoomPrice();
   $('rooms').innerHTML=walkthroughRoomCounters(ctx.draft(),roomPresets()).map(room=>{
    const {id,name,count}=room;
    if(Object.hasOwn(ROOMS,id))return `<div class="room"><span class="room-name">${e(name)}</span>${ctx.counterControls(id,name,count,true)}</div>`;
    const controls=ctx.counterControls(id,name,count,true,'customRoomCount');
    if(office&&!byRoom&&roomPresets().some(preset=>preset.id===id))return `<div class="room custom-room"><span class="room-name">${e(name)}</span>${controls}</div>`;
    return `<div class="room custom-room"><button type="button" class="room-name room-edit-name" data-action="editRoom" data-id="${e(id)}" aria-label="Edit ${e(name)}${byRoom?' price':''}" aria-haspopup="dialog">${e(name)}${settings().showPriceEditPencils?' <span aria-hidden="true">✎</span>':''}</button>${controls}</div>`;
   }).join('')||'<p class="hint">No room counters are displayed. <button type="button" class="text-button" data-action="organizeRooms">Organize rooms</button></p>';
  },
  settingsOpened(){shortcutDraft=[...settings().roomShortcuts];priceDraft=[...prices()];$('roomShortcutStatus').textContent='';drawSettings();},
  settingsValues(){return {roomShortcuts:normalizeRoomShortcuts(shortcutDraft),roomPriceChoices:normalizeRoomPriceChoices(priceDraft)};}
 };
}
