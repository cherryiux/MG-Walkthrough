import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,calculate,makeDocument,normalizeSettings} from '../pricing.mjs';
import {normalizeOffice,saveClient,loadClient,clientMatches,nextInvoiceNumber,reserveInvoiceNumber,seedInvoiceNumber,invoiceNumberAlreadyUsed,previewInvoice,issueInvoice,invoiceSequenceCorrection,updateInvoicePayment,invoiceHistory,invoiceBalance} from '../clients.mjs';
import {customerDocumentText} from '../customer-documents.mjs';
import {EXTRA_PRESETS,starterChecklist,checklistText,parseChecklist} from '../catalog.mjs';
test('client load restores agreed terms while clearing visit-specific invoice details',()=>{
 const d={...fresh(),client:'Megan',address:'Example house',basePrice:'200',frequency:'two',notes:'Skip office',privateNotes:'Private',scopeText:'Agreed scope',serviceDate:'2026-12-18',invoiceNumber:'OLD-1',extras:[{id:'f',presetId:'fridge',name:'Inside fridge',price:'60',quantity:1,condition:'average'}]};
 const profiles=saveClient([],d,'client-1');d.basePrice='999';const loaded=loadClient(profiles[0]);assert.equal(loaded.basePrice,'200');assert.equal(calculate(loaded).total,24000);assert.equal(loaded.clientId,'client-1');assert.equal(loaded.invoiceNumber,'');assert.equal(loaded.serviceDate,'');assert.equal(loaded.privateNotes,'Private');assert.equal(loaded.scopeText,'Agreed scope');
});
test('existing documents seed client profiles once and profiles survive settings and backup round trips',()=>{
 const d={...fresh(),client:'Megan',address:'House A',basePrice:'200'},s=normalizeSettings(),doc=makeDocument(d,s,'estimate','EST-1','one');
 const office=normalizeOffice({records:[doc],settings:s});assert.equal(office.clients.length,1);assert.equal(office.clients[0].agreement.address,'House A');
 const restored=normalizeOffice(JSON.parse(JSON.stringify({...office,settings:{...s,oven:'45',extraPrices:{...s.extraPrices,oven:'45'}}})));assert.equal(restored.clients.length,1);assert.equal(restored.settings.oven,'45');assert.equal(normalizeOffice({...office,clients:[]}).clients.length,0);
});
test('same-name clients at different addresses remain distinct and can be searched by address',()=>{
 let profiles=saveClient([],{...fresh(),client:'Megan',address:'House A'},'a');profiles=saveClient(profiles,{...fresh(),client:'Megan',address:'House B'},'b');assert.equal(profiles.length,2);assert.equal(clientMatches(profiles,'house b')[0].id,'b');
});
test('new preset defaults migrate legacy oven pricing and remain separate from job overrides',()=>{
 const s=normalizeSettings({oven:'45',extraPrices:{interiorWindows:'8',largePet:'25'}});assert.equal(s.extraPrices.oven,'45');assert.equal(s.extraPrices.interiorWindows,'8');assert.equal(s.extraPrices.largePet,'25');assert.equal(s.fridge.average,'60');assert.ok(EXTRA_PRESETS.some(p=>p.id==='smallPet'));assert.ok(EXTRA_PRESETS.some(p=>p.id==='largePet'));
});
test('grouped checklists round-trip and preserve old free-text agreed scope',()=>{
 const groups=starterChecklist('standard');assert.deepEqual(parseChecklist(checklistText(groups)),groups);assert.equal(parseChecklist('Keep the old scope\nSkip the office')[0].items[1],'Skip the office');assert.ok(starterChecklist('move').length>groups.length);
});

test('monthly invoice numbers continue the old register, reset by month, and do not reuse removed numbers',()=>{
 const draft={...fresh(),client:'Example Office',basePrice:'150',visitDate:'2027-01-02',serviceDate:'2026-12-28'};
 let office=normalizeOffice();
 assert.equal(nextInvoiceNumber(office,draft),'122026001');
 office.invoiceSequences=seedInvoiceNumber(office,'122026002');
 assert.equal(nextInvoiceNumber(office,draft),'122026003');
 assert.equal(nextInvoiceNumber(office,{...draft,serviceDate:'2027-01-04'}),'12027001');
 const number=nextInvoiceNumber(office,draft),record=makeDocument(draft,{},'invoice',number,'new');
 office={...office,records:[record],invoiceSequences:reserveInvoiceNumber(office,number)};
 assert.ok(invoiceNumberAlreadyUsed(office,'122026002'));
 assert.ok(invoiceNumberAlreadyUsed(office,number));
 assert.ok(!invoiceNumberAlreadyUsed(office,'122026004'));
 office=normalizeOffice(JSON.parse(JSON.stringify({...office,records:[]})));
 assert.equal(nextInvoiceNumber(office,draft),'122026004');
 assert.throws(()=>seedInvoiceNumber(office,'invalid'),/last invoice number/);
 assert.throws(()=>nextInvoiceNumber({...office,invoiceSequences:{'2026-12':999}},draft),/999 invoices/);
});

test('payment tracking survives backups, keeps old invoices untracked and searches amounts by invoice date and client',()=>{
 const draft={...fresh(),client:'Example Office',basePrice:'150',serviceDate:'2026-12-28',visitDate:'2026-12-29'};
 const freshInvoice=makeDocument(draft,{},'invoice','122026002','new');
 const old=makeDocument({...draft,client:'Other Office',basePrice:'200'}, {},'invoice','122026001','old');delete old.payment;
 const estimate=makeDocument(draft,{},'estimate','EST-1','estimate');
 let office=normalizeOffice({records:[freshInvoice,old,estimate]});
 assert.deepEqual(invoiceBalance(office.records),{pending:15000,paid:0,untracked:20000});
 assert.equal(invoiceHistory(office.records,'Example 12/28/2026','pending')[0].id,'new');
 assert.equal(invoiceHistory(office.records,'122026001','untracked')[0].id,'old');
 const original=customerDocumentText(office.records[0]);
 office.records=updateInvoicePayment(office.records,'new',{status:'paid',paidDate:'2027-01-05'});
 office=normalizeOffice(JSON.parse(JSON.stringify(office)));
 assert.deepEqual(office.records[0].payment,{status:'paid',paidDate:'2027-01-05'});
 assert.deepEqual(invoiceBalance(office.records),{pending:0,paid:15000,untracked:20000});
 assert.equal(customerDocumentText(office.records[0]),original);
 office.records=updateInvoicePayment(office.records,'new',{status:'pending',paidDate:'2027-01-05'});
 assert.deepEqual(office.records[0].payment,{status:'pending',paidDate:''});
 assert.equal(invoiceHistory(office.records,'','paid').length,0);
});

test('repeated invoice previews leave records, numbering and payment totals untouched until issued',()=>{
 let office=normalizeOffice({invoiceSequences:{'2026-12':2}});
 const draft={...fresh(),client:'Sample',basePrice:'150',visitDate:'2026-12-28'};
 const first=previewInvoice(office,draft,'preview1'),last=previewInvoice(office,draft,'preview2');
 assert.equal(first.number,'122026003');assert.equal(last.number,first.number);
 assert.equal(office.records.length,0);assert.equal(office.invoiceSequences['2026-12'],2);assert.equal(invoiceBalance(office.records).pending,0);
 const result=issueInvoice(office,last);office=result.office;
 assert.equal(result.document.number,'122026003');assert.equal(office.records.length,1);
 assert.equal(invoiceBalance(office.records).pending,15000);
 assert.equal(nextInvoiceNumber(office,draft),'122026004');
 assert.equal(issueInvoice(office,last).office.records.length,1);
 const stale=issueInvoice(office,first);assert.equal(stale.document.number,'122026004');
});

test('sequence correction removes only confirmed trailing pending invoices for the selected month',()=>{
 const draft={...fresh(),client:'Sample',basePrice:'150',visitDate:'2026-12-28'};
 let office=normalizeOffice({invoiceSequences:{'2026-12':9,'2026-11':4},records:[
  makeDocument(draft,{},'invoice','122026002','actual'),makeDocument(draft,{},'invoice','122026008','test'),makeDocument(draft,{},'invoice','122026009','test2'),
  makeDocument(draft,{},'invoice','112026004','other')]});
 const {removed,office:corrected}=invoiceSequenceCorrection(office,'2026-12',2);
 assert.deepEqual(removed.map(x=>x.number),['122026008','122026009']);
 assert.equal(office.records.length,4);assert.equal(corrected.records.length,2);
 assert.equal(nextInvoiceNumber(normalizeOffice(corrected),draft),'122026003');
 assert.equal(corrected.invoiceSequences['2026-11'],4);
 const paid={...office,records:updateInvoicePayment(office.records,'test',{status:'paid'})};
 assert.throws(()=>invoiceSequenceCorrection(paid,'2026-12',2),/paid or untracked/);
 assert.throws(()=>invoiceSequenceCorrection(office,'2026-12',10),/Continue numbering/);
});
