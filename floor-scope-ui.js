import {FLOOR_TASKS,floorRoomCount} from './estimator.mjs?v=16';
import {floorAreas,floorDescription,quantity} from './pricing.mjs?v=16';

export function initFloorScope({draft,settings,mutate,escape,priceInput}){
  const $=id=>document.getElementById(id);
  $('roomSelectionSummary').insertAdjacentHTML('afterend',`
    <button type="button" class="floors-button" id="floorScopeButton" aria-haspopup="dialog">
      <span><strong>Floors only</strong><small id="floorScopeSummary" hidden></small></span><span aria-hidden="true">›</span>
    </button>`);
  $('dialogs').insertAdjacentHTML('beforeend',`
    <dialog class="wide-dialog" id="floorScopeDialog" aria-labelledby="floorScopeTitle">
      <div class="dialog-heading"><h2 id="floorScopeTitle">Floors only</h2><button type="button" class="close" data-close aria-label="Close floor scope">×</button></div>
      <form id="floorScopeForm">
        <div class="dialog-body">
          <p class="hint">Count each room once. Use Full clean for rooms like the bathrooms, and Floors only for rooms getting just the selected floor tasks.</p>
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
  const dialog=$('floorScopeDialog'),form=$('floorScopeForm'),rate=$('floorRate');
  const countInput=(name,scope,index,value)=>`<input type="number" min="0" max="10000" step="1" inputmode="numeric" aria-label="${escape(name)} · ${scope==='full'?'Full clean':'Floors only'}" name="${scope}-${index}" value="${value}">`;
  $('floorScopeButton').addEventListener('click',()=>{
    const d=draft(),byRoom=!d.pricingMethod||d.pricingMethod==='room';
    const customCounts=Object.fromEntries(d.customRooms.map(room=>[room.id,room.count]));
    $('floorAreaFields').innerHTML=floorAreas(d).map(([id,name],index)=>{
      const label=id==='living'&&d.combinedLiving?'Living / dining':name;
      return `<div class="floor-area-row"><span>${escape(label)}</span>${countInput(label,'full',index,d.rooms[id]??customCounts[id]??0)}${countInput(label,'floor',index,d.floorRooms?.[id]??0)}</div>`;
    }).join('');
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
    const d=draft(),fields=new FormData(form);
    const entries=floorAreas(d).map(([id],index)=>[id,quantity(fields.get('full-'+index)),quantity(fields.get('floor-'+index))]);
    const floors=Object.fromEntries(entries.filter(([, ,count])=>count>0).map(([id,,count])=>[id,count]));
    const tasks=fields.getAll('floorTask');
    if(Object.keys(floors).length&&!tasks.length){$('floorScopeError').textContent='Select at least one floor task.';return;}
    mutate(()=>{
      for(const [id,count] of entries){
        if(Object.hasOwn(d.rooms,id))d.rooms[id]=count;
        else d.customRooms.find(room=>room.id===id).count=count;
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
    summary.hidden=!count;
    summary.textContent=count?floorDescription(d).replace(/^Floors only · /,''):'';
  }};
}
