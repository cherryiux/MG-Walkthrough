import {TYPES,FREQUENCIES,CONDITIONS,money,roomDescriptions,bedPolicyText,quantity} from './pricing.mjs?v=11';
import {parseChecklist,SERVICE_CHECKLISTS} from './catalog.mjs?v=11';

const factoryOptional=SERVICE_CHECKLISTS.standard.groups.find(g=>g.title.startsWith('NOT INCLUDED'));
const agreedScope=text=>parseChecklist(text).filter(g=>g.title!==factoryOptional.title||g.items.join('\n')!==factoryOptional.items.join('\n'));

export function formatDocumentDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return value||'Not set';return new Date(value+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
export function customerDocumentModel(doc){
 const d=doc.draft,b=doc.business,isInvoice=doc.kind==='invoice';
 const extras=(d.extras||[]).filter(x=>x.quantity>0).map(x=>`${x.name}${x.condition?' · '+CONDITIONS[x.condition]:''}${x.quantity>1?' · '+x.quantity:''}`);
 if(quantity(d.counts?.windows))extras.push('Window cleaning · '+d.counts.windows);
 for(const item of d.custom||[])if(quantity(d.counts?.[item.id]))extras.push(item.name+' · '+d.counts[item.id]);
 const additionalBeds=d.bedPolicy?Math.max(0,quantity(d.beds)-quantity(d.bedPolicy.included)):0;
 if(additionalBeds)extras.push('Additional bed making & linen changes · '+additionalBeds+' bed'+(additionalBeds===1?'':'s'));
 return {title:isInvoice?'Invoice':'Estimate',number:doc.number,businessName:b.businessName||'MG Cleaners',contact:b.contact||'',client:d.client,address:d.address,phone:d.phone,issued:formatDocumentDate(d.visitDate),serviceDate:d.serviceDate?formatDocumentDate(d.serviceDate):'',dueDate:isInvoice&&d.dueDate?formatDocumentDate(d.dueDate):'',frequency:FREQUENCIES[d.frequency].label,service:d.windowsOnly?'Window & additional services':TYPES[d.cleanType],rooms:d.windowsOnly?[]:roomDescriptions(d),extras,bedPolicy:!d.windowsOnly&&(['standard','deep'].includes(d.cleanType)||d.beds)?bedPolicyText(d.bedPolicy):'',scope:d.windowsOnly?[]:agreedScope(d.scopeText),notes:d.notes||'',payment:isInvoice?(d.paymentNotes||b.paymentNotes||''):'',total:doc.calculation.total,totalLabel:isInvoice?'Total due':'Estimated total',about:isInvoice?'':'Per cleaning visit. The total covers the services listed and any agreed repeat-cleaning discount.'};
}
export function customerDocumentText(doc){
 const m=customerDocumentModel(doc);
 return [m.businessName,m.title.toUpperCase()+' '+m.number,m.contact,'','Prepared for: '+m.client,m.address,m.phone,'Issued: '+m.issued,m.serviceDate?'Cleaning date: '+m.serviceDate:'',m.dueDate?'Due: '+m.dueDate:'',m.frequency,'','SERVICE',m.service,m.rooms.join(' · '),m.bedPolicy,m.extras.length?'ADDITIONAL REQUESTED WORK\n'+m.extras.map(x=>'• '+x).join('\n'):'','',m.totalLabel+': '+money(m.total),'',...m.scope.map(g=>g.title+'\n'+g.items.map(x=>'• '+x).join('\n')),m.notes?'CLIENT REQUESTS & NOTES\n'+m.notes:'',m.payment?'PAYMENT INSTRUCTIONS\n'+m.payment:'',m.about].filter(x=>x!==undefined&&x!==null).join('\n');
}
export function customerDocumentMarkup(doc,escape){
 const m=customerDocumentModel(doc),e=escape;
 const section=(title,content)=>content?`<section class="document-section"><h3>${e(title)}</h3><p>${e(content)}</p></section>`:'';
 return `<div class="invoice-header"><div><h1 class="invoice-brand">${e(m.businessName)}</h1><div class="invoice-meta">${e(m.contact)}</div></div><div><strong class="invoice-kind">${m.title}</strong><p class="invoice-number">${e(m.number)}</p><div class="invoice-meta">Issued ${e(m.issued)}${m.dueDate?'\nDue '+e(m.dueDate):''}</div></div></div><div class="bill-to"><div><h3>Prepared for</h3><p><strong>${e(m.client)}</strong></p><p>${e(m.address)}</p><p>${e(m.phone)}</p></div><div><h3>The service</h3><p>${e(m.frequency)}</p>${m.serviceDate?`<p>${e(m.serviceDate)}</p>`:''}</div></div><section class="customer-service"><h2>${e(m.service)}</h2>${m.rooms.length?`<p>${e(m.rooms.join(' · '))}</p>`:''}${m.bedPolicy?`<p>${e(m.bedPolicy)}</p>`:''}${m.extras.length?`<h3>Additional requested work</h3><ul>${m.extras.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`:''}</section><div class="invoice-totals"><p class="grand-total"><strong>${m.totalLabel}</strong><strong>${money(m.total)}</strong></p></div>${m.scope.length?`<section class="document-section customer-scope"><h3>Included cleaning services</h3>${m.scope.map(g=>`<div class="document-scope-group"><h4>${e(g.title)}</h4><ul>${g.items.map(x=>`<li>${e(x)}</li>`).join('')}</ul></div>`).join('')}</section>`:''}${section('Client requests & notes',m.notes)}${section('Payment instructions',m.payment)}${section('About this estimate',m.about)}<p class="document-thanks">Thank you for choosing ${e(m.businessName)}.</p>`;
}
