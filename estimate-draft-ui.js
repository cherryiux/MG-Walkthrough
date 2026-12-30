import {saveEstimateDraft,loadEstimateDraft} from './estimate-drafts.mjs?v=28';
import {calculate,money} from './pricing.mjs?v=28';

export function initEstimateDraftUI(ctx){
 const $=id=>document.getElementById(id),e=ctx.escape;
 const button='<button type="button" class="btn outline" data-action="saveEstimateDraft">Save estimate draft</button>';
 document.querySelector('#priceDetailsDialog .button-row').insertAdjacentHTML('beforeend',button);
 document.querySelector('.quote-actions').insertAdjacentHTML('beforeend','<button type="button" class="text-button light" data-action="saveEstimateDraft">Save estimate draft</button>');
 document.querySelector('#settingsDrawer .drawer-body').insertAdjacentHTML('afterbegin','<button type="button" data-action="saveEstimateDraft">Save estimate draft <span>↧</span></button>');
 const search=$('recordSearch');search.previousElementSibling.insertAdjacentHTML('beforebegin','<div class="saved-tabs" role="group" aria-label="Saved work"><button type="button" data-saved-tab="documents" aria-pressed="true">Documents <span id="savedDocumentCount"></span></button><button type="button" data-saved-tab="invoices" aria-pressed="false">Invoices <span id="savedInvoiceCount"></span></button><button type="button" data-saved-tab="drafts" aria-pressed="false">Drafts <span id="savedDraftCount"></span></button></div>');
 $('recordList').insertAdjacentHTML('afterend','<div id="estimateDraftList" hidden></div>');
 $('dialogs').insertAdjacentHTML('beforeend','<dialog id="estimateDraftDialog" class="wide-dialog"><div class="dialog-heading"><h2>Save estimate draft</h2><button class="close" type="button" data-close aria-label="Close estimate draft">×</button></div><form id="estimateDraftForm"><div class="dialog-body"><label for="estimateDraftLabel">Draft name</label><input id="estimateDraftLabel" maxlength="200" placeholder="Client or property name"><p class="hint">Save now, even with missing details or prices. Resume from Settings → Saved → Drafts. This does not issue an estimate or update a client agreement.</p><p id="estimateDraftStatus" role="status"></p></div><div class="dialog-footer"><button type="submit" class="btn">Save draft</button></div></form></dialog>');
 function render(){
  const office=ctx.office(),query=$('recordSearch').value.trim().toLowerCase(),items=office.estimateDrafts.filter(x=>(x.label+' '+x.draft.client+' '+x.draft.address).toLowerCase().includes(query)).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  $('savedDocumentCount').textContent=office.records.length;$('savedInvoiceCount').textContent=office.records.filter(record=>record.kind==='invoice').length;$('savedDraftCount').textContent=office.estimateDrafts.length;
  $('estimateDraftList').innerHTML=items.length?items.map(item=>{const r=calculate(item.draft),pending=!item.draft.client.trim()||r.missing.length;return `<div class="record"><button type="button" class="record-open" data-action="loadEstimateDraft" data-id="${e(item.id)}"><strong>${e(item.label)}</strong><small>${e(item.draft.address||item.draft.client||'Client details unfinished')}<br>Draft · ${pending?'Details / pricing incomplete':money(r.total)+' current total'}</small></button><button type="button" class="remove" data-action="deleteEstimateDraft" data-id="${e(item.id)}" aria-label="Delete draft ${e(item.label)}">Delete</button></div>`;}).join(''):'<p class="hint">No matching drafts. Use Save estimate draft to keep unfinished work.</p>';
 }
 function setTab(tab){$('recordList').hidden=tab!=='documents';$('estimateDraftList').hidden=tab!=='drafts';$('invoiceHistory').hidden=tab!=='invoices';document.querySelectorAll('[data-saved-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.savedTab===tab)));search.placeholder=tab==='drafts'?'Draft, client, or address':tab==='invoices'?'Client, date, or invoice number':'Client name or document number';render();}
 $('estimateDraftForm').addEventListener('submit',event=>{
  event.preventDefault();ctx.persist();const d=ctx.draft(),existing=ctx.office().estimateDrafts.find(x=>x.id===d.estimateDraftId),id=existing?.id||ctx.uid();
  const estimateDrafts=saveEstimateDraft(ctx.office().estimateDrafts,d,id,$('estimateDraftLabel').value.trim());
  if(!ctx.saveOffice({...ctx.office(),estimateDrafts})){$('estimateDraftStatus').textContent='Draft could not be saved. Export a backup before closing.';return;}
  d.estimateDraftId=id;ctx.persist();ctx.refresh();render();$('estimateDraftDialog').close();ctx.message('Estimate draft saved. Resume from Settings → Saved → Drafts.');
 });
 document.addEventListener('click',event=>{
  const tab=event.target.closest('[data-saved-tab]');if(tab){setTab(tab.dataset.savedTab);return;}
  const b=event.target.closest('[data-action]');if(!b)return;const {action,id}=b.dataset;
  if(action==='saveEstimateDraft'){for(const dialogId of ['settingsDrawer','priceDetailsDialog'])if($(dialogId).open)$(dialogId).close();const existing=ctx.office().estimateDrafts.find(x=>x.id===ctx.draft().estimateDraftId);$('estimateDraftLabel').value=existing?.label||ctx.draft().client||'';$('estimateDraftStatus').textContent='';$('estimateDraftDialog').showModal();}
  else if(action==='loadEstimateDraft'){const item=ctx.office().estimateDrafts.find(x=>x.id===id);if(!item)return;ctx.replaceDraft(loadEstimateDraft(item));$('recordsDialog').close();ctx.message('Draft restored. Automatic pricing uses current defaults. Undo returns to the previous walkthrough.');}
  else if(action==='deleteEstimateDraft'){const item=ctx.office().estimateDrafts.find(x=>x.id===id);if(item&&confirm('Delete the saved draft “'+item.label+'”? Issued documents and the current walkthrough remain.')){if(ctx.saveOffice({...ctx.office(),estimateDrafts:ctx.office().estimateDrafts.filter(x=>x.id!==id)})){if(ctx.draft().estimateDraftId===id){ctx.draft().estimateDraftId=null;ctx.persist();}render();}}}
 });
 render();return {render};
}
