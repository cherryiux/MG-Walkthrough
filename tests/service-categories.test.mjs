import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSettings,migrate,calculate,makeDocument,normalizeRecords,offeredExtraPresets} from '../pricing.mjs';
import {normalizeOffice,loadClient,saveClient} from '../clients.mjs';
import {saveEstimateDraft,loadEstimateDraft} from '../estimate-drafts.mjs';
import {captureQuoteRules,availableFrequencies,commercialMonthlyTotal} from '../quote-rules.mjs';
import {syncAutoPrice} from '../estimator.mjs';
import {documentScope,customerDocumentModel,customerDocumentText} from '../customer-documents.mjs';
import {roomPresetsFor,walkthroughRoomCounters} from '../room-options.mjs';
import {checklistText} from '../catalog.mjs';
import {ORIGINAL_BUSINESS_CHECKLISTS} from '../service-categories.mjs';

function quote(type,settings,details={}) {
 const quoteRules=captureQuoteRules(settings,false,type);
 const draft=migrate({cleanType:type,quoteRules,pricingMethod:quoteRules.method,client:'Test property',pricingMode:'auto',
  scopeText:settings.checklists[type],...details});
 syncAutoPrice(draft,settings);
 return draft;
}

test('office pricing applies condition and keeps office areas and extras separate',()=>{
 const settings=normalizeSettings({customExtras:[
  {id:'extra-legacy',name:'Laundry'},
  {id:'extra-office',name:'Supply inventory',categories:['commercial']}
 ]});
 const draft=quote('office',settings,{squareFeet:'1500',frequency:'weekly',condition:'heavy'});
 assert.equal(calculate(draft).total,15000);
 assert.equal(calculate(draft).percent,0);
 const rooms=walkthroughRoomCounters(draft,roomPresetsFor(draft,settings));
 const restroom=rooms.find(room=>room.name==='Restrooms');
 assert.ok(restroom);
 assert.ok(rooms.some(room=>room.name==='Breakrooms'));
 assert.ok(!rooms.some(room=>room.id==='bedrooms'));
 draft.customRooms=[{...restroom,count:1}];
 const scope=documentScope(draft);
 assert.ok(scope.some(group=>group.title==='Restrooms'));
 assert.ok(!scope.some(group=>group.title==='Breakrooms'));
 assert.ok(!scope.flatMap(group=>group.items).some(task=>/shower|bedroom/i.test(task)));
 const extras=offeredExtraPresets(draft,settings).map(extra=>extra.id);
 assert.ok(extras.includes('extra-office')&&extras.includes('microwave'));
 assert.ok(!['oven','bedMaking','extra-legacy'].some(id=>extras.includes(id)));
});

test('turnover uses its own room rates and includes the linen arrangement on documents',()=>{
 const settings=normalizeSettings({roomPricing:{bedrooms:'125'},quoteDefaults:{minimum:'500'}});
 const draft=quote('turnover',settings,{rooms:{bedrooms:2,bathrooms:1,kitchens:1,living:1},condition:'average',frequency:'weekly'});
 assert.equal(calculate(draft).total,19500);
 assert.deepEqual(availableFrequencies(draft),['once']);
 assert.equal(draft.frequency,'once');
 assert.ok(!offeredExtraPresets(draft,settings).some(extra=>extra.id==='bedMaking'));
 const doc=makeDocument(draft,settings,'estimate','EST-R','rent');
 const model=customerDocumentModel(doc);
 assert.equal(model.service,'Short-term rental turnover');
 assert.equal(model.frequency,'Per turnover');
 assert.match(model.bedPolicy,/host supplies clean sheets/);
 assert.match(model.bedPolicy,/Washing, drying, and off-site laundry/);
 assert.ok(model.scope.find(group=>group.title==='Bedrooms'));
 assert.equal(normalizeRecords([doc])[0].calculation.total,19500);
 const heavy=quote('turnover',settings,{rooms:draft.rooms,condition:'heavy'});
 assert.ok(calculate(heavy).total>19500);
});

test('a saved commercial draft, agreement and invoice retain their service and negotiated price',()=>{
 const settings=normalizeSettings({businessPricing:{office:{areaRate:'0.09'}}});
 const draft=quote('office',settings,{squareFeet:'1000',condition:'average'});
 const office=normalizeOffice({settings:{businessPricing:{office:{areaRate:'0.2'}}},
  clients:saveClient([],draft,'client1'),
  estimateDrafts:saveEstimateDraft([],draft,'draft1','Office walkthrough'),
  records:[makeDocument(draft,settings,'invoice','INV-O','record1')]});
 const resumed=loadEstimateDraft(office.estimateDrafts[0]);
 syncAutoPrice(resumed,office.settings);
 assert.equal(calculate(resumed).total,9000);
 assert.equal(loadClient(office.clients[0]).cleanType,'office');
 assert.equal(office.records[0].calculation.total,9000);
 assert.equal(quote('office',office.settings,{squareFeet:'1000'}).basePrice,'200');
 assert.equal(migrate({basePrice:'150'}).cleanType,'standard');
});

test('office estimates show the recurring plan and monthly cost while invoices use the visit total',()=>{
 const settings=normalizeSettings({quoteDefaults:{recurring:{office:{discounts:{weekly3:5}}}}});
 const draft=quote('office',settings,{squareFeet:'1500',frequency:'weekly2',condition:'average'});
 const visit=calculate(draft).total;
 assert.equal(visit,12000);
 assert.equal(commercialMonthlyTotal(draft,visit),104000);
 assert.equal(commercialMonthlyTotal({...draft,frequency:'weekly3'},visit),156000);
 assert.equal(calculate({...draft,frequency:'weekly3'}).total,11400);
 assert.equal(commercialMonthlyTotal({...draft,frequency:'once'},visit),null);
 assert.deepEqual(availableFrequencies({...draft,quoteRules:{recurring:{office:{enabled:false}}}}),['once']);
 const estimate=makeDocument(draft,settings,'estimate','EST-O','est');
 const restored=normalizeRecords([estimate])[0];
 assert.equal(restored.draft.frequency,'weekly2');
 assert.equal(customerDocumentModel(restored).monthlyTotal,104000);
 assert.match(customerDocumentText(restored),/2 times a week[\s\S]*Price per visit: \$120\.00[\s\S]*Estimated monthly total: \$1,040\.00/);
 const invoice=customerDocumentModel(makeDocument(draft,settings,'invoice','INV-O','inv'));
 assert.equal(invoice.total,12000);
 assert.equal(invoice.monthlyTotal,null);
 assert.equal(migrate({...draft,cleanType:'standard'}).frequency,'once');
});

test('reviewed business templates replace original defaults while preserving custom scopes',()=>{
 const original=ORIGINAL_BUSINESS_CHECKLISTS.office;
 const oldText=checklistText([{title:'Summary',items:[original.summary]},...original.groups]);
 const custom=oldText+'\\n\\n[Special requests]\\n• Check the lobby plant stand.';
 const settings=normalizeSettings({checklistVersion:1,checklists:{office:oldText}});
 assert.match(settings.checklists.office,/Replace bin liners/);
 assert.match(settings.checklists.turnover,/completion photos when agreed/);
 assert.equal(normalizeSettings({checklistVersion:1,checklists:{office:custom}}).checklists.office,custom);
 const saved=makeDocument(quote('office',settings,{squareFeet:'1000',scopeText:oldText}),settings,'estimate','EST-OLD','old');
 assert.equal(normalizeRecords([saved])[0].draft.scopeText,oldText);
});
