import {migrate,normalizeSettings,normalizeRecords,clone,today,documentIssueDate,validDocumentDate,invoicePaymentState} from './pricing.mjs?v=27';
import {normalizeEstimateDrafts} from './estimate-drafts.mjs?v=27';
import {captureQuoteRules} from './quote-rules.mjs?v=27';
export const searchKey=value=>String(value||'').normalize('NFKC').trim().toLocaleLowerCase();

function parseInvoiceNumber(number){
 const match=/^(1[0-2]|[1-9])(\d{4})(\d{3})$/.exec(String(number));
 if(!match||Number(match[3])===0)return null;
 return {month:match[2]+'-'+match[1].padStart(2,'0'),sequence:Number(match[3])};
}
export function normalizeInvoiceSequences(raw,records=[]){
 const sequences={};
 for(const [month,value] of Object.entries(raw||{}))if(/^\d{4}-(?:0[1-9]|1[0-2])$/.test(month)&&Number.isInteger(value)&&value>=0&&value<=999)sequences[month]=value;
 for(const record of records){
  if(record.kind!=='invoice')continue;
  const parsed=parseInvoiceNumber(record.number);
  if(parsed)sequences[parsed.month]=Math.max(sequences[parsed.month]||0,parsed.sequence);
 }
 return sequences;
}
export function invoiceMonth(draft){
 const date=validDocumentDate(draft.serviceDate)?draft.serviceDate:documentIssueDate(draft.visitDate);
 return date.slice(0,7);
}
export function nextInvoiceNumber(office,draft){
 const month=invoiceMonth(draft),[year,monthNumber]=month.split('-');
 const sequence=(normalizeInvoiceSequences(office.invoiceSequences,office.records)[month]||0)+1;
 if(sequence>999)throw new Error('This month has reached 999 invoices. Enter a unique invoice number manually.');
 return String(Number(monthNumber))+year+String(sequence).padStart(3,'0');
}
export function reserveInvoiceNumber(office,number){
 const sequences=normalizeInvoiceSequences(office.invoiceSequences,office.records);
 const parsed=parseInvoiceNumber(number);
 if(parsed)sequences[parsed.month]=Math.max(sequences[parsed.month]||0,parsed.sequence);
 return sequences;
}
export function seedInvoiceNumber(office,number){
 if(!parseInvoiceNumber(number))throw new Error('Enter the last invoice number in MYYYYNNN format, such as 122026002.');
 return reserveInvoiceNumber(office,number);
}
export function invoiceNumberAlreadyUsed(office,number){
 if(office.records.some(record=>record.kind==='invoice'&&record.number===number))return true;
 const parsed=parseInvoiceNumber(number);
 return Boolean(parsed&&parsed.sequence<=(normalizeInvoiceSequences(office.invoiceSequences,office.records)[parsed.month]||0));
}
export function updateInvoicePayment(records,id,payment){
 return records.map(record=>record.kind==='invoice'&&record.id===id?{...record,payment:invoicePaymentState(payment)}:record);
}
export function invoiceHistory(records,query='',status='all'){
 const terms=searchKey(query).split(/\s+/).filter(Boolean);
 return records.filter(record=>{
  if(record.kind!=='invoice'||(status!=='all'&&record.payment?.status!==status))return false;
  const date=validDocumentDate(record.draft.serviceDate)?record.draft.serviceDate:record.draft.visitDate;
  const dates=[date,record.draft.visitDate,record.payment?.paidDate].filter(Boolean).flatMap(value=>{const [y,m,d]=value.split('-');return [value,`${m}/${d}/${y}`];});
  const haystack=searchKey([record.draft.client,record.number,record.draft.address,record.payment?.status,...dates].join(' '));
  return terms.every(term=>haystack.includes(term));
 }).sort((a,b)=>(b.draft.serviceDate||b.draft.visitDate).localeCompare(a.draft.serviceDate||a.draft.visitDate)||b.createdAt.localeCompare(a.createdAt));
}
export function invoiceBalance(records){
 return records.reduce((totals,record)=>{
  if(record.kind==='invoice')totals[record.payment?.status||'untracked']+=record.calculation.total;
  return totals;
 },{pending:0,paid:0,untracked:0});
}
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
 return {settings,records,clients:Object.hasOwn(raw,'clients')?normalizeClients(raw.clients):profilesFromRecords(records),estimateDrafts,invoiceSequences:normalizeInvoiceSequences(raw.invoiceSequences,records)};
}
export function clientMatches(clients,query){const term=searchKey(query);return clients.filter(c=>[c.agreement.client,c.agreement.address,c.agreement.phone].some(v=>searchKey(v).includes(term))).sort((a,b)=>a.agreement.client.localeCompare(b.agreement.client));}
export function loadClient(profile){const d=clone(profile.agreement);d.clientId=profile.id;d.visitDate=today();d.serviceDate='';d.dueDate='';d.invoiceNumber='';d.documentId=null;return migrate(d);}
export function saveClient(clients,draft,id){
 const agreement=migrate(draft);if(!agreement.client.trim())throw new Error('Enter a client name before saving a profile.');
 agreement.clientId=id;agreement.pricingMode='manual';agreement.adjustmentCents=0;agreement.estimateDraftId=null;
 const profile={id,agreement,updatedAt:new Date().toISOString()};
 return [profile,...clients.filter(c=>c.id!==id)];
}
