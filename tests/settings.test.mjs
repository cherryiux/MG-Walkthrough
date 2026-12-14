import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate,calculate,roundedTotal,normalizeSettings,normalizeRecords,makeDocument} from '../pricing.mjs';
import {SERVICE_CHECKLISTS,defaultChecklistText,parseChecklist,normalizeExtraOrder,EXTRA_PRESETS} from '../catalog.mjs';
import {setWindowCounts,suggestedWindowCount,windowCountForService} from '../window-services.mjs';
import {saveClient,loadClient} from '../clients.mjs';

test('rounding uses the final discounted visit total with the requested midpoint rule',()=>{
 for(const [amount,expected] of [[13150,13000],[13500,14000],[13550,14000],[0,0],[13499,13000]])assert.equal(roundedTotal(amount,'nearest10'),expected);
 const d={...fresh(),basePrice:'135',frequency:'two',roundingMode:'nearest10',extras:[{id:'f',name:'Fridge',quantity:1,price:'60'}]},r=calculate(d);
 assert.equal(r.discount,1350);assert.equal(r.extras,6000);assert.equal(r.unroundedTotal,18150);assert.equal(r.rounding,-150);assert.equal(r.total,18000);
 assert.equal(calculate({...d,roundingMode:'none'}).total,18150);assert.equal(roundedTotal(18150,'up10'),19000);assert.equal(roundedTotal(18150,'down10'),18000);
});
test('old documents and client agreements preserve exact cents; new rounded snapshots keep their mode',()=>{
 const old=migrate({client:'Old',basePrice:'131.50'});assert.equal(old.roundingMode,'none');
 const doc=makeDocument(old,{},'invoice','INV-OLD','old');delete doc.draft.roundingMode;
 assert.equal(normalizeRecords([doc])[0].calculation.total,13150);
 const rounded=makeDocument({...fresh(),client:'New',basePrice:'135',roundingMode:'nearest10'},normalizeSettings(),'estimate','EST-NEW','new');
 assert.equal(normalizeRecords([rounded])[0].calculation.total,14000);
 assert.equal(calculate(loadClient(saveClient([],old,'old-client')[0])).total,13150);
});
test('one window count applies once to selected services and preserves rate overrides',()=>{
 const d=fresh(),rates={interiorWindows:'7',windowSills:'3',exteriorWindows:'7'};let id=0;
 setWindowCounts(d,['interiorWindows','windowSills'],20,rates,()=>String(++id));
 assert.equal(d.extras.length,2);assert.equal(calculate({...d,basePrice:'0',roundingMode:'none'}).extras,20000);
 assert.equal(suggestedWindowCount(d),20);
 d.extras[0].price='8';setWindowCounts(d,['interiorWindows','windowSills','exteriorWindows'],20,rates,()=>String(++id));
 assert.equal(d.extras.length,3);assert.equal(d.extras[0].price,'8');assert.equal(calculate({...d,basePrice:'0'}).extras,36000);
 setWindowCounts(d,['windowSills'],0,rates,()=>String(++id));assert.equal(d.extras.length,2);assert.equal(d.windowRates.windowSills,'3');
 d.extras.push({...d.extras[0],id:'different-rate',price:'9'});const snapshot=JSON.stringify(d);
 assert.equal(windowCountForService(d,'interiorWindows'),40);
 assert.throws(()=>setWindowCounts(d,['exteriorWindows','interiorWindows'],5,rates,()=>String(++id)),/multiple saved rates/);assert.equal(JSON.stringify(d),snapshot);
 const outside=fresh();setWindowCounts(outside,['exteriorWindows'],8,rates,()=>String(++id));
 assert.equal(suggestedWindowCount(outside),8);
});
test('PDF checklist defaults retain all supplied groups and tasks, including exclusions and preparation',()=>{
 for(const [type,count] of Object.entries({standard:43,deep:38,move:57,construction:10})){
  const groups=parseChecklist(defaultChecklistText(type));assert.equal(groups.slice(1).reduce((sum,g)=>sum+g.items.length,0),count);assert.deepEqual(groups.slice(1),SERVICE_CHECKLISTS[type].groups);
 }
 assert.match(defaultChecklistText('standard'),/NOT INCLUDED — Available on request/);
 assert.match(defaultChecklistText('move'),/BEFORE YOU START/);
 assert.equal(SERVICE_CHECKLISTS.construction.groups[1].title,"WHAT'S INCLUDED");
 const settings=normalizeSettings({checklists:{standard:'My existing scope'}});assert.equal(settings.checklists.standard,'My existing scope');
 assert.equal(normalizeSettings({checklistVersion:1,checklists:{standard:''}}).checklists.standard,'');
});
test('reordered extras retain each preset once and recover missing presets',()=>{
 const order=normalizeExtraOrder(['oven','fridge','oven','unknown']);assert.deepEqual(order.slice(0,2),['oven','fridge']);assert.equal(order.length,EXTRA_PRESETS.length);
 const settings=normalizeSettings({extraOrder:order,extraPrices:{oven:'75',interiorWindows:'8'}});assert.deepEqual(settings.extraOrder,order);assert.equal(settings.extraPrices.oven,'75');assert.equal(settings.extraPrices.interiorWindows,'8');assert.equal(settings.roundingMode,'nearest10');
});
