import {FLOOR_TASKS,floorRoomCount} from './estimator.mjs?v=25';
import {ROOMS,floorDescription,quantity} from './pricing.mjs?v=25';
import {walkthroughRoomCounters,roomPresetsFor} from './room-options.mjs?v=25';

export function initFloorScope({draft,settings,mutate,escape,priceInput}){
  const $=id=>document.getElementById(id);
  document.querySelector('.custom-extra').insertAdjacentHTML('afterend',`
    <button type="button" class="floors-button" id="floorScopeButton" aria-haspopup="dialog">
      <span><strong>Floors only</strong><small id="floorScopeSummary" hidden></small></span><span aria-hidden="true">›</span>
    </button>`);
  $('dialogs').insertAdjacentHTML('beforeend',`
    <dialog class="wide-dialog" id="floorScopeDialog" aria-labelledby="floorScopeTitle">
      <div class="dialog-heading"><h2 id="floorScopeTitle">Floors only</h2><button type="button" class="close" data-close aria-label="Close floor scope">×</button></div>
      <form id="floorScopeForm">
        <div class="dialog-body">
          <p class="hint">Use Move to floors to switch a counted room in one tap. Use + or − to adjust individual counts.</p>
          <fieldset class="floor-task-options"><legend>Floor tasks</legend>
            ${Object.entries(FLOOR_TASKS).map(([id,label])=>`<label class="setting-check"><input type="checkbox" name="floorTask" value="${id}"> ${label}</label>`).join('')}
          </fieldset>
          <div class="floor-area-row floor-area-heading" aria-hidden="true"><span>Room</span><span>Full clean</span><span>Floors only</span></div>
          <div id="floorAreaFields"></div>
          <div id="floorRateField"><label for="floorRate">Floors-only price per room</label>${priceInput('id="floorRate"','','Set rate')}
            <p class="hint" id="floorRateHint"></p>
          </div>
          <p class="hint" id="floorUnitHint" hidden>Include these rooms when entering the hours or square footage for this quote.</p>
          <p id="floorScopeError" role="status"></p>
        </div>
        <div class="dialog-footer"><button type="submit" class="btn">Apply room scope</button></div>
      </form>
    </dialog>`);
  const dialog=$('floorScopeDialog'),form=$('floorScopeForm'),rate=$('floorRate'),fields=$('floorAreaFields');
  let areas=[];
  function countInput(name,scope,index,value){
    const label=escape(name+' · '+(scope==='full'?'Full clean':'Floors only'));
    return `<div class="floor-counter"><button class="step" type="button" data-floor-step="-1" aria-label="Subtract one ${label}" ${value===0?'disabled':''}>−</button>
      <input type="number" min="0" max="10000" step="1" inputmode="numeric" aria-label="${label}" name="${scope}-${index}" value="${value}">
      <button class="step plus" type="button" data-floor-step="1" aria-label="Add one ${label}" ${value===10000?'disabled':''}>+</button></div>`;
  }
  function updateSteps(input){
    const value=quantity(input.value),counter=input.closest('.floor-counter');
    counter.querySelector('[data-floor-step="-1"]').disabled=value===0;
    counter.querySelector('[data-floor-step="1"]').disabled=value===10000;
    const row=counter.closest('.floor-area-row');
    const full=quantity(row.querySelector('[name^=full-]').value),floor=quantity(row.querySelector('[name^=floor-]').value);
    const move=row.querySelector('[data-move-floor]');
    const label=row.querySelector('.floor-room-label span').textContent;
    move.hidden=full===0&&floor===0;
    move.textContent=full?'Move to floors ›':'‹ Move to full';
    move.setAttribute('aria-label',`Move ${label} to ${full?'floors only':'full cleaning'}`);
    move.disabled=full+floor>10000;
  }
  fields.addEventListener('input',event=>{if(event.target.matches('input'))updateSteps(event.target);});
  fields.addEventListener('click',event=>{
    const button=event.target.closest('[data-floor-step],[data-move-floor]');
    if(!button)return;
    if(button.hasAttribute('data-move-floor')){
      const row=button.closest('.floor-area-row');
      const full=row.querySelector('[name^=full-]'),floor=row.querySelector('[name^=floor-]');
      const fullCount=quantity(full.value),floorCount=quantity(floor.value);
      full.value=fullCount?0:floorCount;
      floor.value=fullCount?fullCount+floorCount:0;
      updateSteps(full);updateSteps(floor);
      return;
    }
    const input=button.closest('.floor-counter').querySelector('input');
    input.value=quantity(quantity(input.value)+Number(button.dataset.floorStep));
    updateSteps(input);
  });
  $('floorScopeButton').addEventListener('click',()=>{
    const d=draft(),byRoom=!d.pricingMethod||d.pricingMethod==='room';
    areas=walkthroughRoomCounters(d,roomPresetsFor(d,settings()));
    fields.innerHTML=areas.map(({id,name,count},index)=>{
      const floors=d.floorRooms?.[id]??0;
      return `<div class="floor-area-row"><div class="floor-room-label"><span>${escape(name)}</span>
        <button type="button" class="text-button" data-move-floor aria-label="Move ${escape(name)} to ${count?'floors only':'full cleaning'}" ${count||floors?'':'hidden'} ${count+floors>10000?'disabled':''}>${count?'Move to floors ›':'‹ Move to full'}</button>
        </div>${countInput(name,'full',index,count)}${countInput(name,'floor',index,floors)}</div>`;
    }).join('')||'<p class="hint">Add a room or show a room counter to select floor work.</p>';
    const tasks=d.floorTasks?.length?d.floorTasks:['sweep','mop'];
    form.querySelectorAll('[name=floorTask]').forEach(input=>input.checked=tasks.includes(input.value));
    const defaultRate=d.quoteRules?.floorRoomRate||settings().quoteDefaults.floorRoomRate;
    rate.value=d.floorRate||'';
    rate.placeholder=defaultRate||'Set rate';
    $('floorRateField').hidden=!byRoom;
    $('floorUnitHint').hidden=byRoom;
    $('floorRateHint').textContent=d.pricingMode==='manual'?'This quote is fixed. Edit Main cleaning to change the total, or switch to calculated pricing.':defaultRate?'Leave blank to use your saved floor rate.':'Set a rate for this job, or save a default in House cleaning prices. A fixed quote can cover all the work.';
    $('floorScopeError').textContent='';
    dialog.showModal();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const d=draft(),values=new FormData(form);
    const entries=areas.map((room,index)=>({room,full:quantity(values.get('full-'+index)),floor:quantity(values.get('floor-'+index))}));
    const floors=Object.fromEntries(entries.filter(entry=>entry.floor).map(({room,floor})=>[room.id,floor]));
    const tasks=values.getAll('floorTask');
    if(Object.keys(floors).length&&!tasks.length){$('floorScopeError').textContent='Select at least one floor task.';return;}
    mutate(()=>{
      for(const {room,full,floor} of entries){
        const {id}=room;
        if(Object.hasOwn(ROOMS,id))d.rooms[id]=full;
        else{
          const saved=d.customRooms.find(room=>room.id===id);
          if(saved)saved.count=full;
          else if(full||floor)d.customRooms.push({...room,count:full});
        }
      }
      if(d.rooms.dining||floors.dining)d.combinedLiving=false;
      d.floorRooms=floors;
      d.floorTasks=tasks;
      if(!d.pricingMethod||d.pricingMethod==='room')d.floorRate=rate.value||(d.quoteRules?.floorRoomRate?'':settings().quoteDefaults.floorRoomRate);
    });
    dialog.close();
  });
  return {render(){
    const d=draft(),count=floorRoomCount(d),summary=$('floorScopeSummary');
    $('floorScopeButton').hidden=d.windowsOnly;
    const description=count?floorDescription(d).replace(/^Floors only · /,''):'';
    summary.hidden=!description;
    summary.textContent=description;
  }};
}
