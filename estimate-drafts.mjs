import {migrate,clone} from './pricing.mjs?v=13';

export function normalizeEstimateDrafts(raw=[]){
 if(!Array.isArray(raw))throw new Error('The estimate draft list is invalid.');
 const ids=new Set();
 return raw.map(item=>{
  if(!item||typeof item.id!=='string'||!item.id||ids.has(item.id)||!item.draft||typeof item.draft!=='object')throw new Error('An estimate draft is invalid or duplicated.');
  ids.add(item.id);const draft=migrate(item.draft);draft.estimateDraftId=item.id;
  return {id:item.id,label:typeof item.label==='string'&&item.label.trim()?item.label.trim().slice(0,200):draft.client.trim()||'Untitled estimate',updatedAt:typeof item.updatedAt==='string'?item.updatedAt:new Date().toISOString(),draft};
 });
}
export function saveEstimateDraft(list,draft,id,label){
 const snapshot=migrate(clone(draft));snapshot.estimateDraftId=id;
 return normalizeEstimateDrafts([{id,label:label||snapshot.client||'Untitled estimate',updatedAt:new Date().toISOString(),draft:snapshot},...list.filter(item=>item.id!==id)]);
}
export function loadEstimateDraft(item){return migrate(clone(item.draft));}
