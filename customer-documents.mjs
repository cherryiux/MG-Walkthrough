import {CONDITIONS,money,roomDescriptions,bedPolicyText,quantity,floorDescription,cleaningService,calculate,documentIssueDate,validDocumentDate} from './pricing.mjs?v=32';
import {parseChecklist,SERVICE_CHECKLISTS,isPetFee,isWindowExtra,WINDOW_SERVICES} from './catalog.mjs?v=32';
import {documentOptions,invoiceOptions,frequencyLabel,commercialMonthlyTotal,MONTHLY_ESTIMATE_NOTE} from './quote-rules.mjs?v=32';
import {floorRoomCount,hasFullRooms} from './estimator.mjs?v=32';
import {ORIGINAL_BUSINESS_CHECKLISTS,isResidential,RENTAL_LINEN_POLICY} from './service-categories.mjs?v=32';

const factoryOptional=SERVICE_CHECKLISTS.standard.groups.find(g=>g.title.startsWith('NOT INCLUDED'));
const agreedScope=text=>parseChecklist(text).filter(g=>g.title!==factoryOptional.title||g.items.join('\n')!==factoryOptional.items.join('\n'));

export function documentScope(draft){
 const groups=agreedScope(draft.scopeText);
 if(!isResidential(draft.cleanType)){
  const full=hasFullRooms(draft);
  if(floorRoomCount(draft)&&!full)return [];
  const selected=new Set(draft.customRooms.filter(room=>room.count>0).map(room=>room.name.toLowerCase()));
  if(draft.rooms.bedrooms)selected.add('bedrooms');
  if(draft.rooms.bathrooms||draft.rooms.halfBaths)selected.add('bathrooms');
  if(draft.rooms.kitchens)selected.add('kitchens');
  if(draft.rooms.living||draft.rooms.dining)selected.add('living / dining');
  const areas=new Set(ORIGINAL_BUSINESS_CHECKLISTS[draft.cleanType].groups.slice(1).map(group=>group.title.toLowerCase()));
  return groups.filter(group=>{
   const title=group.title.toLowerCase();
   return !areas.has(title)||selected.has(title);
  });
 }
 if(!floorRoomCount(draft))return groups;
 if(!hasFullRooms(draft))return [];
 const fullCustomRooms=draft.customRooms.filter(room=>room.count>0).map(room=>room.name.toLowerCase());
 const areas=[
  [/^kitchen\b/i,draft.rooms.kitchens,'Kitchen'],
  [/^bathrooms?\b/i,draft.rooms.bathrooms||draft.rooms.halfBaths,'Bathrooms'],
  [/^bedrooms?\b/i,draft.rooms.bedrooms,'Bedrooms'],
  [/^living\b/i,draft.rooms.living||draft.rooms.dining,'Living / dining areas'],
  [/^laundry\b/i,fullCustomRooms.some(name=>/^laundry\b/.test(name)),'Laundry room'],
  [/^entry\b/i,fullCustomRooms.some(name=>/^(foyer|entryway|entry)\b/.test(name)),'Entryway']
 ];
 return groups.flatMap(group=>{
  if(/^(all rooms|whole home)(\s*\/.*)?$/i.test(group.title))return [{...group,title:'All full-clean rooms'}];
  const area=areas.find(([pattern,count])=>count&&pattern.test(group.title));
  if(area)return [{...group,title:area[2]}];
  if(fullCustomRooms.includes(group.title.toLowerCase()))return [group];
  if(draft.cleanType==='construction'&&group.title==="WHAT'S INCLUDED")return [{...group,title:'Full-clean rooms'}];
  return [];
 });
}

export function formatDocumentDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return value||'Not set';return new Date(value+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}

export function withoutPetFees(draft){
 return {...draft,extras:draft.extras.filter(extra=>!isPetFee(extra)),custom:draft.custom.filter(item=>!isPetFee(item))};
}

function estimateServiceName(item){
 if(isWindowExtra(item)||/\bwindows?\b/i.test(item.name)||WINDOW_SERVICES.some(service=>service.name.toLowerCase()===item.name.toLowerCase()))return 'Windows';
 if(item.presetId==='walls'||/^(?:walls?|wall (?:cleaning|washing)|(?:clean|wash) walls?)$/i.test(item.name.trim()))return 'Walls';
 return item.name;
}

const namedPayments=[
 {name:'Venmo',pattern:/^venmo\b/i,field:'venmoHandle',prefix:'@'},
 {name:'Cash App',pattern:/^cash\s*app\b/i,field:'cashAppHandle',prefix:'$'}
];
const paymentMethod=/^(?:venmo|cash\s*app|cash|checks?|zelle|paypal|apple pay|apple cash|credit cards?|debit cards?|cards?|ach|bank transfer)\b/i;

function paymentInstructions(draft,business){
 const custom=draft.paymentNotes?.trim(), defaults=business.paymentNotes?.trim();
 const methods=[],instructions=[];
 for(const line of (custom||defaults||'').split(/\r?\n/)){
  const entry=line.trim().replace(/^(?:[-*•]\s+|(?:accepted )?payment methods\s*:\s*)/i,'');
  const last=methods.at(-1);
  if(/^[@$]\S+$/.test(entry)&&last&&namedPayments.some(({pattern})=>pattern.test(last)&&!last.replace(pattern,'').replace(/[:\s]+/g,''))){
   methods[methods.length-1]=last.replace(/[:\s]+$/,'')+' '+entry;
  }else{
   const parts=entry.split(/\s+\/\s+/);
   if(parts.every(part=>paymentMethod.test(part)))methods.push(...parts);
   else instructions.push(line);
  }
 }
 for(const {name,pattern,field,prefix} of namedPayments){
  const handle=business[field]?.trim().replace(/^[@$]+/,'');
  if(!handle)continue;
  const index=methods.findIndex(method=>pattern.test(method));
  if(index>=0){
   if(!methods[index].replace(pattern,'').replace(/[:\s]+/g,''))methods[index]=`${name} ${prefix}${handle}`;
  }else if((!custom||custom===defaults)&&!instructions.some(line=>pattern.test(line.trim()))){
   methods.push(`${name} ${prefix}${handle}`);
  }
 }
 return [methods.join(' / '),instructions.join('\n').trim()].filter(Boolean).join('\n');
}

export function customerDocumentModel(doc){
 const b=doc.business,isInvoice=doc.kind==='invoice';
 let d=doc.draft,calculation=doc.calculation;
 if(!isInvoice){
  d=withoutPetFees(d);
  d.extras=d.extras.map(extra=>({...extra,name:estimateServiceName(extra),condition:''}));
  d.custom=d.custom.map(item=>({...item,name:estimateServiceName(item)}));
  calculation=calculate(d);
 }
 const invoiceDisplay=isInvoice?b.invoiceOptions:null;
 const summaryInvoice=invoiceDisplay&&!invoiceDisplay.showDetails;
 const options=invoiceDisplay
  ? {visibility:summaryInvoice?'total':'scope',includeChecklist:!summaryInvoice}
  : documentOptions(b.documentOptions);
 const showDetails=options.visibility!=='total';
 const breakdown=options.visibility==='itemized'?itemizedPrices(calculation,isInvoice):[];
 let extras=(d.extras||[]).filter(x=>x.quantity>0).map(x=>`${x.name}${x.condition?' · '+CONDITIONS[x.condition]:''}${isInvoice&&x.quantity>1?' · '+x.quantity:''}`);
 if(quantity(d.counts?.windows))extras.push(isInvoice?'Window cleaning · '+d.counts.windows:'Windows');
 for(const item of d.custom||[])if(quantity(d.counts?.[item.id]))extras.push(isInvoice?item.name+' · '+d.counts[item.id]:item.name);
 const additionalBeds=d.bedPolicy?Math.max(0,quantity(d.beds)-quantity(d.bedPolicy.included)):0;
 if(additionalBeds)extras.push('Additional bed making & linen changes'+(isInvoice?' · '+additionalBeds+' bed'+(additionalBeds===1?'':'s'):''));
 if(!isInvoice)extras=[...new Set(extras)];
 const floors=!d.windowsOnly&&floorRoomCount(d)>0;
 const fullScope=floors&&hasFullRooms(d);
 const floorWork=floors?floorDescription(d,{includeCounts:isInvoice}):'';
 const rooms=d.windowsOnly||!showDetails?[]:roomDescriptions(d,{includeCounts:isInvoice});
 if(fullScope&&rooms.length)rooms[0]='Full clean · '+rooms[0];
 const scope=d.windowsOnly||!options.includeChecklist?[]:documentScope(d);
 if(!showDetails&&options.includeChecklist&&floorWork)scope.unshift({title:'Agreed floor work',items:[floorWork]});
 const serviceTerms=!summaryInvoice&&d.cleanType==='turnover'&&!d.windowsOnly&&(!floors||fullScope)?RENTAL_LINEN_POLICY:
  showDetails&&!d.windowsOnly&&(!floors||fullScope)&&(['standard','deep'].includes(d.cleanType)||d.beds)?bedPolicyText(d.bedPolicy):'';
 const total=calculation.total;
 const monthlyTotal=isInvoice?null:commercialMonthlyTotal(d,total);
 const optionalExtras=isInvoice||!options.offerExtras?[]:[...new Set((doc.optionalExtras||[]).filter(name=>!isPetFee({name})).map(name=>estimateServiceName({name})))].filter(name=>!extras.includes(name));
 return {title:isInvoice?'Invoice':'Estimate',number:doc.number,businessName:b.businessName||'MG Cleaners',contact:b.contact||'',client:d.client,address:d.address,phone:d.phone,issued:formatDocumentDate(isInvoice?documentIssueDate(d.visitDate,doc.createdAt):d.visitDate),serviceDate:d.serviceDate?formatDocumentDate(d.serviceDate):'',dueDate:isInvoice&&d.dueDate?formatDocumentDate(d.dueDate):'',frequency:summaryInvoice?'':frequencyLabel(d),service:cleaningService(d),rooms,floorWork:showDetails?floorWork:'',scopeLabel:fullScope?'Checklist for full-clean rooms':'Included cleaning services',extras:showDetails?extras:[],bedPolicy:serviceTerms,scope,breakdown,optionalExtras,notes:summaryInvoice?'':d.notes||'',payment:(isInvoice?invoiceOptions(b.invoiceOptions).showPaymentInstructions:options.showPaymentInstructions)?paymentInstructions(d,b):'',total,totalLabel:isInvoice?'Total due':d.cleanType==='office'&&!d.windowsOnly?'Price per visit':'Estimated total',monthlyTotal,monthlyNote:monthlyTotal===null?'':MONTHLY_ESTIMATE_NOTE};
}
function itemizedPrices(calculation,includeCounts) {
 const {lines,discount,minimumAdjustment,rounding}=calculation;
 const grouped=new Map();
 if(!includeCounts)for(const line of lines){
  const name=estimateServiceName(line);
  grouped.set(name,(grouped.get(name)||0)+line.amount);
 }
 const prices=includeCounts?lines.map(line=>`${line.name}${line.quantity>1?' × '+line.quantity:''} · ${money(line.amount)}`):[...grouped].map(([name,amount])=>`${name} · ${money(amount)}`);
 if(discount)prices.push('Repeat-visit discount · '+money(-discount));
 if(minimumAdjustment)prices.push('Minimum charge increase · '+money(minimumAdjustment));
 if(rounding)prices.push('Rounding · '+money(rounding));
 return prices;
}
export function invoiceFileTitle(doc){
 const date=validDocumentDate(doc.draft.serviceDate)?doc.draft.serviceDate:documentIssueDate(doc.draft.visitDate,doc.createdAt);
 const [year,month,day]=date.split('-');
 return 'MG Cleaners Invoice '+month+'_'+day+'_'+year+' - '+String(doc.number).replace(/[^a-z0-9_-]+/gi,'_');
}
export function invoiceShareTitle(doc){
 return invoiceFileTitle(doc).split(' - ')[0];
}
export const OPTIONAL_EXTRAS_NOTE='Reply with any of these extras for an updated estimate.';
export function customerDocumentText(doc){
 const m=customerDocumentModel(doc);
 const monthly=m.monthlyTotal===null?[]:['Estimated monthly total: '+money(m.monthlyTotal),m.monthlyNote];
 return [m.businessName.toUpperCase(),m.title.toUpperCase()+' '+m.number,m.contact,'','Prepared for: '+m.client,m.address,m.phone,'Issued: '+m.issued,m.serviceDate?'Cleaning date: '+m.serviceDate:'',m.dueDate?'Due: '+m.dueDate:'',m.frequency,'','SERVICE',m.service,m.rooms.join(' · '),m.floorWork,m.bedPolicy,m.extras.length?'ADDITIONAL REQUESTED WORK\n'+m.extras.map(x=>'• '+x).join('\n'):'','',...m.breakdown,m.totalLabel+': '+money(m.total),...monthly,'',...m.scope.map(g=>g.title+'\n'+g.items.map(x=>'• '+x).join('\n')),m.optionalExtras.length?'OPTIONAL EXTRAS\n'+OPTIONAL_EXTRAS_NOTE+'\n'+m.optionalExtras.map(x=>'• '+x).join('\n'):'',m.notes?'CLIENT REQUESTS & NOTES\n'+m.notes:'',m.payment?'PAYMENT INSTRUCTIONS\n'+m.payment:'','Thank you for choosing '+m.businessName+'.'].filter(x=>x!==undefined&&x!==null).join('\n');
}
export function customerDocumentMarkup(doc,escape,logo='assets/hummingbird.svg'){
 const m=customerDocumentModel(doc),e=escape;
 const section=(title,content)=>content?`<section class="document-section"><h3>${e(title)}</h3><p>${e(content)}</p></section>`:'';
 const header=`<div class="invoice-header"><div><div class="document-brand"><img src="${e(logo)}" width="54" height="42" alt=""><h1 class="invoice-brand">${e(m.businessName.toUpperCase())}</h1></div><div class="invoice-meta">${e(m.contact)}</div></div><div><strong class="invoice-kind">${m.title}</strong><p class="invoice-number">${e(m.number)}</p><div class="invoice-meta">Issued ${e(m.issued)}${m.dueDate?'\nDue '+e(m.dueDate):''}</div></div></div>`;
 const serviceInfo=m.frequency||m.serviceDate?`<div><h3>The service</h3>${m.frequency?`<p>${e(m.frequency)}</p>`:''}${m.serviceDate?`<p>${e(m.serviceDate)}</p>`:''}</div>`:'';
 const client=`<div class="bill-to"><div><h3>Prepared for</h3><p><strong>${e(m.client)}</strong></p><p>${e(m.address)}</p><p>${e(m.phone)}</p></div>${serviceInfo}</div>`;
 const service=`<section class="customer-service"><h2>${e(m.service)}</h2>${m.rooms.length?`<p>${e(m.rooms.join(' · '))}</p>`:''}${m.floorWork?`<p>${e(m.floorWork)}</p>`:''}${m.bedPolicy?`<p>${e(m.bedPolicy)}</p>`:''}${m.extras.length?`<h3>Additional requested work</h3><ul>${m.extras.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`:''}</section>`;
 const checklist=m.scope.length?`<section class="document-section customer-scope"><h3>${e(m.scopeLabel)}</h3><div class="document-scope-groups">${m.scope.map(g=>`<div class="document-scope-group"><h4>${e(g.title)}</h4><ul>${g.items.map(x=>`<li>${e(x)}</li>`).join('')}</ul></div>`).join('')}</div></section>`:'';
 const optional=m.optionalExtras.length?section('Optional extras',OPTIONAL_EXTRAS_NOTE+'\n'+m.optionalExtras.join(' · ')):'';
 const monthly=m.monthlyTotal===null?'':`<p class="grand-total"><strong>Estimated monthly total</strong><strong>${money(m.monthlyTotal)}</strong></p><p class="monthly-total-note">${e(m.monthlyNote)}</p>`;
 return `${header}${client}${service}${m.breakdown.length?section('Price breakdown',m.breakdown.join('\n')):''}<div class="invoice-totals"><p class="grand-total"><strong>${m.totalLabel}</strong><strong>${money(m.total)}</strong></p>${monthly}</div>${checklist}${optional}${section('Client requests & notes',m.notes)}${section('Payment instructions',m.payment)}<p class="document-thanks">Thank you for choosing ${e(m.businessName)}.</p>`;
}
