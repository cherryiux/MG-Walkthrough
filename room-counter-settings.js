import {ROOM_NAMES,normalizeRoomCounters,roomNameKey} from './room-options.mjs?v=19';

export function initRoomCounterSettings({escape,priceInput,uid}){
 const $=id=>document.getElementById(id);
 document.querySelector('[data-settings-section="roomCounters"]').insertAdjacentHTML('beforeend',`
  <p class="hint">Choose which counters appear under Rooms to clean. Rooms already counted on a quote stay visible so you can adjust them.</p>
  <div class="add-row"><input id="newRoomCounter" maxlength="100" placeholder="e.g. Mudroom" aria-label="New room counter name">
  <button type="button" class="btn secondary" id="addRoomCounter">Add counter</button></div>
  <p id="roomCounterStatus" class="hint" role="status"></p>
  <div id="roomCounterList" class="room-counter-list"></div>`);
 const list=$('roomCounterList');
 function row(preset){
  const {id,visible}=preset,builtIn=Object.hasOwn(ROOM_NAMES,id),name=ROOM_NAMES[id]||preset.name;
  return `<div class="room-counter-setting" data-room-counter="${id}">
    <div class="preset-heading"><strong>${escape(name)}</strong><span class="reorder-controls">
      <button type="button" data-move-room="up" aria-label="Move ${escape(name)} up">↑</button>
      <button type="button" data-move-room="down" aria-label="Move ${escape(name)} down">↓</button>
    </span></div>
    <label class="setting-check"><input type="checkbox" data-room-visible ${visible?'checked':''}> Show counter</label>
    ${builtIn?'':`<div class="room-counter-price"><label for="rate-${id}">Default price per room</label>${priceInput(`id="rate-${id}" data-room-default`,preset.price,'Set price')}</div><button type="button" class="text-button" data-remove-room-counter>Remove counter</button>`}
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
  $('rate-'+id).focus();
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
  settingsOpened(counters){
   $('newRoomCounter').value='';$('roomCounterStatus').textContent='';
   list.innerHTML=counters.map(row).join('');updateArrows();
  },
  settingsValues(){
   return normalizeRoomCounters(Array.from(list.children,item=>({
    id:item.dataset.roomCounter,name:item.querySelector('strong').textContent,
    visible:item.querySelector('[data-room-visible]').checked,price:item.querySelector('[data-room-default]')?.value
   })));
  }
 };
}
