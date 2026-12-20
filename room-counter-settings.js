import {ROOM_NAMES,normalizeRoomCounters,roomNameKey} from './room-options.mjs?v=21';

export function initRoomCounterSettings({escape,priceInput,uid}){
 const $=id=>document.getElementById(id);
 $('roomRateFields').insertAdjacentHTML('afterend',`
  <h3>Room rates & display</h3>
  <p class="hint">Set starting prices and choose which rooms appear on the walkthrough. Tap the name of an added room to pick a price for that job.</p>
  <label class="setting-check"><input type="checkbox" name="showPriceEditPencils"> Show price edit pencils</label>
  <div class="add-row"><input id="newRoomCounter" maxlength="100" placeholder="e.g. Mudroom" aria-label="New room name">
  <button type="button" class="btn secondary" id="addRoomCounter">Add room</button></div>
  <p id="roomCounterStatus" class="hint" role="status"></p>
  <div id="roomCounterList" class="room-counter-list"></div>`);
 const list=$('roomCounterList');
 function row(preset,roomPricing){
  const {id,visible}=preset,builtIn=Object.hasOwn(ROOM_NAMES,id),name=ROOM_NAMES[id]||preset.name;
  const priceId=builtIn?'room-'+id:'room-default-'+id;
  const priceAttributes=builtIn?`name="${priceId}"`:'data-room-default';
  return `<div class="room-counter-setting" data-room-counter="${id}">
    <div class="preset-heading"><strong id="room-label-${id}">${escape(name)}</strong><span class="reorder-controls">
      <button type="button" data-move-room="up" aria-label="Move ${escape(name)} up">↑</button>
      <button type="button" data-move-room="down" aria-label="Move ${escape(name)} down">↓</button>
    </span></div>
    <div class="room-counter-options">
      <div class="room-counter-price"><label for="${priceId}" id="label-${priceId}">Default room price</label>${priceInput(`id="${priceId}" ${priceAttributes} aria-labelledby="room-label-${id} label-${priceId}"`,builtIn?roomPricing[id]:preset.price,'Set price')}</div>
      <label class="setting-check"><input type="checkbox" data-room-visible ${visible?'checked':''}> Show on walkthrough</label>
    </div>
    ${builtIn?'':`<button type="button" class="text-button" data-remove-room-counter>Remove room</button>`}
  </div>`;
 }
 function updateArrows(){
  for(const item of list.children){
   item.querySelector('[data-move-room=up]').disabled=!item.previousElementSibling;
   item.querySelector('[data-move-room=down]').disabled=!item.nextElementSibling;
  }
 }
 function addRoom(){
  const input=$('newRoomCounter'),name=input.value.trim();
  if(!name)return;
  if(Array.from(list.children).some(item=>roomNameKey(item.querySelector('strong').textContent)===roomNameKey(name))){
   $('roomCounterStatus').textContent='This room already has a counter.';
   return;
  }
  const id='room-preset-'+uid();
  list.insertAdjacentHTML('afterbegin',row({id,name,price:'',visible:true}));
  input.value='';
  $('roomCounterStatus').textContent='';
  $('settingsStatus').textContent='';
  updateArrows();
  $('room-default-'+id).focus();
 }
 $('addRoomCounter').addEventListener('click',addRoom);
 $('newRoomCounter').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addRoom();}});
 list.addEventListener('click',event=>{
  const button=event.target.closest('[data-move-room],[data-remove-room-counter]');
  if(!button)return;
  const item=button.closest('[data-room-counter]');
  if(button.hasAttribute('data-remove-room-counter')){item.remove();$('newRoomCounter').focus();}
  else{
   if(button.dataset.moveRoom==='up')item.previousElementSibling.before(item);
   else item.nextElementSibling.after(item);
  }
  updateArrows();
  if(button.isConnected&&!button.disabled)button.focus({preventScroll:true});
  $('settingsStatus').textContent='';
 });
 return {
  settingsOpened(settings){
   $('newRoomCounter').value='';$('roomCounterStatus').textContent='';
   $('settingsForm').elements.showPriceEditPencils.checked=settings.showPriceEditPencils;
   list.innerHTML=settings.roomCounters.map(preset=>row(preset,settings.roomPricing)).join('');
   updateArrows();
  },
  settingsValues(){
   return normalizeRoomCounters(Array.from(list.children,item=>({
    id:item.dataset.roomCounter,name:item.querySelector('strong').textContent,
    visible:item.querySelector('[data-room-visible]').checked,price:item.querySelector('[data-room-default]')?.value
   })));
  }
 };
}
