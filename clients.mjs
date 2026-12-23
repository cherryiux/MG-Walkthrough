import {migrate,normalizeSettings,normalizeRecords,clone,today} from './pricing.mjs?v=25';
import {normalizeEstimateDrafts} from './estimate-drafts.mjs?v=25';
import {captureQuoteRules} from './quote-rules.mjs?v=25';
export const searchKey=value=>String(value||'').normalize('NFKC').trim().toLocaleLowerCase();
export function normalizeClients(raw){
 if(!Array.isArray(raw))throw new Error('The client list is invalid.');
 const ids=new Set();
 return raw.map(profile=>{
  if(!profile||typeof profile.id!=='string'||!profile.id||ids.has(profile.id)||!profile.agreement)throw new Error('A client profile is invalid or duplicated.');
  ids.add(profile.id);const agreement=migrate(profile.agreement);if(!agreement.client.trim())throw new Error('A client profile needs a name.');agreement.clientId=profile.id;agreement.pricingMode='manual';agreement.adjustmentCents=0;agreement.estimateDraftId=null;
  return {id:profile.id,agreement,updatedAt:typeof profile.updatedAt==='string'?profile.updatedAt:new Date().toISOString()};
 });
}
export function profilesFromRecords(records){
 const profiles=[],seen=new Set();
 for(const record of [...records].sort((a,b)=>b.createdAt.localeCompare(a.createdAt))){const key=searchKey(record.draft.client)+'|'+searchKey(record.draft.address);if(seen.has(key))continue;seen.add(key);profiles.push({id:'from-'+record.id,agreement:record.draft,updatedAt:record.createdAt});}
 return normalizeClients(profiles);
}
export function normalizeOffice(raw={}){
 const records=normalizeRecords(raw.records||[]);
 const settings=normalizeSettings(raw.settings);
 const estimateDrafts=normalizeEstimateDrafts(raw.estimateDrafts);
 for(const item of estimateDrafts)if(!item.draft.quoteRules)item.draft.quoteRules=captureQuoteRules(settings,true,item.draft.cleanType);
 return {settings,records,clients:Object.hasOwn(raw,'clients')?normalizeClients(raw.clients):profilesFromRecords(records),estimateDrafts};
}
export function clientMatches(clients,query){const term=searchKey(query);return clients.filter(c=>[c.agreement.client,c.agreement.address,c.agreement.phone].some(v=>searchKey(v).includes(term))).sort((a,b)=>a.agreement.client.localeCompare(b.agreement.client));}
export function loadClient(profile){const d=clone(profile.agreement);d.clientId=profile.id;d.visitDate=today();d.serviceDate='';d.dueDate='';d.invoiceNumber='';d.documentId=null;return migrate(d);}
export function saveClient(clients,draft,id){
 const agreement=migrate(draft);if(!agreement.client.trim())throw new Error('Enter a client name before saving a profile.');
 agreement.clientId=id;agreement.pricingMode='manual';agreement.adjustmentCents=0;agreement.estimateDraftId=null;
 const profile={id,agreement,updatedAt:new Date().toISOString()};
 return [profile,...clients.filter(c=>c.id!==id)];
}
