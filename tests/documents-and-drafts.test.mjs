import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate,calculate,normalizeSettings,makeDocument,normalizeRecords} from '../pricing.mjs';
import {automaticBase,normalizeCustomRooms} from '../estimator.mjs';
import {normalizeOffice,saveClient} from '../clients.mjs';
import {saveEstimateDraft,loadEstimateDraft,normalizeEstimateDrafts} from '../estimate-drafts.mjs';
import {customerDocumentText,customerDocumentMarkup,customerDocumentModel} from '../customer-documents.mjs';
import {defaultChecklistText} from '../catalog.mjs';

test('additional rooms participate in main-cleaning pricing, multipliers, and discounts',()=>{
 const s=normalizeSettings(),d={...fresh(),customRooms:[{id:'loft',name:'Loft',count:1,price:'20'},{id:'den',name:'Den',count:0,price:''}]};
 assert.equal(automaticBase(d,s).amount,28000);
 d.cleanType='deep';assert.equal(automaticBase(d,s).amount,43500);
 d.cleanType='standard';d.basePrice='280';d.frequency='two';assert.equal(calculate(d).discount,2800);
 Object.keys(d.rooms).forEach(k=>d.rooms[k]=0);assert.equal(automaticBase(d,s).amount,7000);assert.ok(!calculate(d).missing.includes('Rooms to clean'));
 d.customRooms[0].price='';assert.equal(automaticBase(d,s).amount,null);assert.ok(calculate(d).missing.includes('Loft room rate'));
});
test('custom room definitions survive snapshots and reject malformed IDs and rates',()=>{
 const rooms=normalizeCustomRooms([{id:'__proto__',name:'Bad',count:1,price:1},{id:'loft',name:'Loft',count:2.8,price:'20'},{id:'loft',name:'Duplicate',count:1,price:20}]);assert.equal(rooms.length,1);assert.equal(rooms[0].count,2);
 const d=migrate({...fresh(),client:'Room test',basePrice:'300',customRooms:rooms});assert.deepEqual(normalizeRecords([makeDocument(d,{},'estimate','EST-1','r')])[0].draft.customRooms,rooms);
});
test('one bed includes linen changes; additional beds are full-price extras',()=>{
 assert.deepEqual(normalizeSettings().bedPolicy,{included:1,extraPrice:''});
 const d={...fresh(),client:'Beds',basePrice:'200',frequency:'weekly',bedPolicy:{included:1,extraPrice:'15'},beds:3};
 const r=calculate(d);assert.equal(r.discount,3000);assert.equal(r.extras,3000);assert.equal(r.total,20000);
 d.beds=1;d.bedPolicy.extraPrice='';assert.equal(calculate(d).missing.length,0);
 d.beds=2;assert.ok(calculate(d).missing.some(x=>x.includes('Additional bed')));
 const old=migrate({client:'Old',basePrice:'131.50'});assert.equal(old.beds,0);assert.equal(old.bedPolicy,null);assert.equal(calculate(old).total,13150);
});
test('unfinished estimates can be saved, updated, and restored without issuing documents or client profiles',()=>{
 const d={...fresh(),client:'',basePrice:'',phone:'Later',customRooms:[{id:'den',name:'Den',count:1,price:''}],extras:[{id:'f',name:'Fridge',quantity:1,price:''}]};
 let list=saveEstimateDraft([],d,'draft-1','Missing details');assert.equal(list.length,1);assert.throws(()=>makeDocument(d,{},'estimate','EST-1','doc'),/client name/);
 d.notes='Updated';list=saveEstimateDraft(list,d,'draft-1','Missing details');assert.equal(list.length,1);d.notes='Changed again';assert.equal(loadEstimateDraft(list[0]).notes,'Updated');
 const office=normalizeOffice({estimateDrafts:list});assert.equal(office.records.length,0);assert.equal(office.clients.length,0);assert.equal(office.estimateDrafts[0].draft.customRooms[0].name,'Den');
 assert.throws(()=>normalizeEstimateDrafts([list[0],list[0]]),/duplicated/);
 const complete={...loadEstimateDraft(list[0]),client:'Ready',basePrice:'200',pricingMode:'manual',extras:[]};assert.equal(makeDocument(complete,{},'invoice','INV-1','doc').draft.estimateDraftId,null);assert.equal(saveClient([],complete,'client')[0].agreement.estimateDraftId,null);
});
test('customer documents expose service descriptions and one total without internal prices or private notes',()=>{
 const d={...fresh(),client:'María Muñoz',basePrice:'200',frequency:'two',privateNotes:'PRIVATE DO NOT SHARE',scopeText:'[Kitchen]\n• Clean counters',customRooms:[{id:'den',name:'Den',count:1,price:'29'}],extras:[{id:'f',name:'Inside fridge',quantity:1,price:'61'},{id:'b',name:'Baseboards',quantity:1,price:'37'}],beds:2,bedPolicy:{included:1,extraPrice:'17'}};
 const doc=makeDocument(d,{},'estimate','EST-1','doc'),text=customerDocumentText(doc),html=customerDocumentMarkup(doc,s=>String(s).replaceAll('<','&lt;'));
 assert.equal(doc.calculation.total,29500);assert.ok(doc.calculation.lines.some(x=>x.unit===6100));
 for(const output of [text,html]){for(const hidden of ['$200.00','$61.00','$37.00','$17.00','$29.00','PRIVATE DO NOT SHARE','Subtotal','Rounding adjustment','Den: 1'])assert.ok(!output.includes(hidden),hidden);assert.equal((output.match(/\$295\.00/g)||[]).length,1);assert.ok(output.includes('Inside fridge'));assert.ok(output.includes('Den'));assert.ok(output.includes('duvet'));}
 assert.equal(customerDocumentModel(doc).scope[0].title,'Kitchen');
 const factory=customerDocumentModel({...doc,draft:{...doc.draft,scopeText:defaultChecklistText('standard')}});assert.ok(!factory.scope.some(g=>g.title.startsWith('NOT INCLUDED')));assert.ok(factory.extras.includes('Additional bed making & linen changes'));
 const customized=customerDocumentModel({...doc,draft:{...doc.draft,scopeText:'[Not included]\n• Garage'}});assert.equal(customized.scope[0].items[0],'Garage');
});

test('saved estimates remove pet charges from the price and simplify service labels across exports',()=>{
 const draft={...fresh(),client:'Sample Client',basePrice:'200',frequency:'two',roundingMode:'nearest10',windowPrice:'3',
  counts:{windows:2,legacyPet:1},custom:[{id:'legacyPet',name:'Pet surcharge',price:'10'}],extras:[
   {id:'pet',presetId:'largePet',name:'Dog fee',quantity:1,price:'17'},
   {id:'fridge',presetId:'fridge',name:'Inside fridge',condition:'heavy',quantity:2,price:'25'},
   {id:'glass',presetId:'interiorWindows',name:'Interior glass',quantity:4,price:'4'},
   {id:'walls',presetId:'walls',name:'Walls',quantity:3,price:'5'}]};
 const settings={documentOptions:{visibility:'itemized',offerExtras:true}};
 const saved=makeDocument(draft,settings,'estimate','EST-1','estimate');
 saved.optionalExtras=['Small pet fee','Exterior windows','Baseboards'];
 const [estimate]=normalizeRecords([saved]);
 const model=customerDocumentModel(estimate);
 assert.equal(estimate.calculation.total,29000);
 assert.equal(model.total,27000);
 assert.deepEqual(model.extras,['Inside fridge','Windows','Walls']);
 assert.deepEqual(model.optionalExtras,['Baseboards']);
 assert.ok(model.breakdown.includes('Windows · $22.00'));
 for(const output of [customerDocumentText(estimate),customerDocumentMarkup(estimate,String)]){
  assert.match(output,/\$270\.00/);
  assert.doesNotMatch(output,/Dog fee|Pet surcharge|Small pet fee|Heavy|Interior glass|× [234]|Walls · 3/);
 }
 const invoice=customerDocumentModel(makeDocument(draft,settings,'invoice','INV-1','invoice'));
 assert.equal(invoice.total,29000);
 assert.ok(invoice.extras.includes('Inside fridge · Heavy · 2'));
});
