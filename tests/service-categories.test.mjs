import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSettings,migrate,calculate,makeDocument,normalizeRecords,offeredExtraPresets} from '../pricing.mjs';
import {normalizeOffice,loadClient,saveClient} from '../clients.mjs';
import {saveEstimateDraft,loadEstimateDraft} from '../estimate-drafts.mjs';
import {captureQuoteRules,availableFrequencies} from '../quote-rules.mjs';
import {syncAutoPrice} from '../estimator.mjs';
import {documentScope,customerDocumentModel} from '../customer-documents.mjs';
import {roomPresetsFor,walkthroughRoomCounters} from '../room-options.mjs';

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
