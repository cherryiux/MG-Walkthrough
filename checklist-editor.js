import {TYPES,bedPolicyText} from './pricing.mjs?v=12';
import {parseChecklist,checklistText,defaultChecklistText} from './catalog.mjs?v=12';
import {checklistPdf,readyPdfButtons,savePdf,sharePdf} from './pdf-export.js?v=12';

export function initChecklistEditor(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape,dialog=$('includedDialog');
 let type='standard',groups=[],summary='',editing=false,forDefault=false;
 dialog.innerHTML=`<div class="dialog-heading"><div><p class="eyebrow">WHAT’S INCLUDED</p><h2 id="includedTitle"></h2></div><button type="button" class="close" data-close aria-label="Close checklist">×</button></div><div class="dialog-body"><label for="checklistType">Cleaning checklist</label><select id="checklistType">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><p class="hint" id="checklistNotice"></p><div id="checklistView"></div><div class="button-row"><button type="button" class="btn secondary" data-check="edit">Edit checklist</button><button type="button" class="btn outline" data-check="copy">Copy checklist</button><button type="button" class="text-button" data-check="reset">Reset to supplied checklist</button></div><p id="checklistStatus" role="status"></p></div><div class="dialog-footer checklist-actions"><button type="button" class="btn outline" data-check="save">Save as type default</button><button type="button" class="btn" data-check="apply" id="applyChecklistButton">Use for this quote</button></div>`;
 dialog.querySelector('.button-row').insertAdjacentHTML('afterbegin','<button type="button" class="btn" data-check="sharePdf" data-pdf>Share PDF</button><button type="button" class="btn outline" data-check="savePdf" data-pdf>Save PDF</button>');
 $('checklistNotice').insertAdjacentHTML('afterend','<p id="checklistBedPolicy" class="hint"></p>');
 dialog.querySelector('.dialog-footer').prepend(dialog.querySelector('[data-check="sharePdf"]'));
 readyPdfButtons(dialog);
 const value=()=>checklistText([...(summary.trim()?[{title:'Summary',items:[summary.trim()]}]:[]),...groups]);
 const policy=()=>forDefault?null:ctx.draft().bedPolicy||null;
 function load(text){const parsed=parseChecklist(text),intro=parsed.find(g=>g.title.toLowerCase()==='summary');summary=intro?.items.join(' ')||'';groups=parsed.filter(g=>g!==intro);draw();}
 function arrows(index,length,group,task=''){return `<span class="reorder-controls"><button type="button" data-check="up" data-group="${group}" data-task="${task}" aria-label="Move ${task===''?'category':'task'} up" ${index===0?'disabled':''}>↑</button><button type="button" data-check="down" data-group="${group}" data-task="${task}" aria-label="Move ${task===''?'category':'task'} down" ${index===length-1?'disabled':''}>↓</button><button type="button" data-check="remove" data-group="${group}" data-task="${task}" aria-label="Remove ${task===''?'category':'task'}">×</button></span>`;}
 function draw(){
  $('includedTitle').textContent=TYPES[type];$('checklistType').value=type;
  dialog.querySelector('[data-check="edit"]').textContent=editing?'Preview checklist':'Edit checklist';
  $('checklistNotice').textContent=forDefault?'Edit the reusable default. Existing client agreements keep their saved scope.':'This quote’s scope. Save a default to reuse changes, or apply them to this quote.';
  $('applyChecklistButton').hidden=forDefault;
  $('checklistBedPolicy').textContent=['standard','deep'].includes(type)?bedPolicyText(policy()):'';
  $('checklistBedPolicy').hidden=!$('checklistBedPolicy').textContent;
  $('checklistView').innerHTML=editing?`<label for="checklistSummary">Summary</label><textarea id="checklistSummary" data-check-summary>${e(summary)}</textarea>${groups.map((g,i)=>`<section class="checklist-edit-group"><div class="checklist-edit-heading"><input aria-label="Category name" data-group-title="${i}" value="${e(g.title)}">${arrows(i,groups.length,i)}</div>${g.items.map((item,j)=>`<div class="checklist-edit-task"><span aria-hidden="true">✓</span><textarea rows="2" aria-label="Task" data-group-item="${i}" data-task-index="${j}">${e(item)}</textarea>${arrows(j,g.items.length,i,j)}</div>`).join('')}<button class="text-button" type="button" data-check="addTask" data-group="${i}">+ Add task</button></section>`).join('')}<button class="btn outline" type="button" data-check="addGroup">+ Add category</button>`:`${summary?`<p class="checklist-summary">${e(summary)}</p>`:''}<div class="checklist-grid">${groups.map(g=>`<details class="checklist-category"><summary><span class="category-mark" aria-hidden="true">${e(g.title.slice(0,2))}</span><strong>${e(g.title)}</strong><small>${g.items.length} items ›</small></summary><ul>${g.items.map(item=>`<li>${e(item)}</li>`).join('')}</ul></details>`).join('')}</div>`;
 }
 function open(defaults=false){forDefault=defaults;type=ctx.draft().cleanType;editing=defaults;$('checklistStatus').textContent='';load((defaults?'':ctx.draft().scopeText)||(ctx.office().settings.checklists[type]??defaultChecklistText(type)));dialog.showModal();}
 $('checklistType').addEventListener('change',()=>{if(editing&&!confirm('Switch checklist? Save your changes as a default first if you want to keep them.')){$('checklistType').value=type;return;}type=$('checklistType').value;load(ctx.office().settings.checklists[type]);});
 dialog.addEventListener('input',event=>{const f=event.target;if(f.hasAttribute('data-check-summary'))summary=f.value;else if(f.dataset.groupTitle!==undefined)groups[Number(f.dataset.groupTitle)].title=f.value;else if(f.dataset.groupItem!==undefined)groups[Number(f.dataset.groupItem)].items[Number(f.dataset.taskIndex)]=f.value;});
 dialog.addEventListener('click',async event=>{const b=event.target.closest('[data-check]');if(!b)return;const action=b.dataset.check,i=Number(b.dataset.group),j=b.dataset.task===''?null:Number(b.dataset.task);
  if(action==='edit'){editing=!editing;draw();b.textContent=editing?'Preview checklist':'Edit checklist';}
  else if(action==='reset'){if(confirm('Restore this checklist to the wording in your supplied PDF? Save as default to keep the reset.'))load(defaultChecklistText(type));}
  else if(action==='addGroup'){groups.push({title:'New category',items:[]});draw();$('checklistView').querySelectorAll('[data-group-title]')[groups.length-1]?.focus();}
  else if(action==='addTask'){groups[i].items.push('');draw();$('checklistView').querySelector(`[data-group-item="${i}"][data-task-index="${groups[i].items.length-1}"]`)?.focus();}
  else if(['up','down','remove'].includes(action)){const list=j===null?groups:groups[i].items,index=j===null?i:j;if(action==='remove')list.splice(index,1);else{const next=index+(action==='up'?-1:1);if(next>=0&&next<list.length)[list[index],list[next]]=[list[next],list[index]];}draw();}
  else if(action==='sharePdf'||action==='savePdf'){try{const file=checklistPdf({settings:ctx.office().settings,type,text:value(),bedPolicy:policy()});if(action==='sharePdf')await sharePdf(file,$('checklistStatus'));else savePdf(file,$('checklistStatus'));}catch(error){$('checklistStatus').textContent=error.message;readyPdfButtons(dialog);}}
  else if(action==='save'||action==='apply'){
   if(groups.some(g=>!g.title.trim()||g.items.some(item=>!item.trim()))){$('checklistStatus').textContent='Fill in empty category names and tasks, or remove them before saving.';return;}
   if(action==='save'){if(ctx.saveOffice({...ctx.office(),settings:{...ctx.office().settings,checklists:{...ctx.office().settings.checklists,[type]:value()}}}))$('checklistStatus').textContent='Default saved for '+TYPES[type]+'.';}
   else{if(type!==ctx.draft().cleanType&&!ctx.office().settings.enabledTypes.includes(type)){$('checklistStatus').textContent='Enable this cleaning type in Settings to use it on a quote.';return;}ctx.mutate(()=>{ctx.setCleaningType(type);ctx.draft().scopeText=value();});dialog.close();ctx.message('Checklist applied to this quote.');}
  }else if(action==='copy'){try{await navigator.clipboard.writeText(TYPES[type]+'\n\n'+value());$('checklistStatus').textContent='Checklist copied.';}catch{$('checklistStatus').textContent='Copy is unavailable in this browser.';}}
 });
 return {open};
}
