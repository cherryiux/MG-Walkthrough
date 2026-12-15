import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate,calculate,cents,normalizeSettings,makeDocument,normalizeRecords,extraRate,priceFromTotal} from '../pricing.mjs';

test('editing the final total backs into main cleaning and keeps the exact amount through saved records',()=>{
  const quote={...fresh(),client:'Total test',basePrice:'260',frequency:'two',roundingMode:'nearest10',extras:[{id:'oven',name:'Inside oven',price:'30',quantity:1}]};
  const edit=priceFromTotal(quote,25000);
  assert.deepEqual(edit,{basePrice:'244.44',roundingMode:'nearest10'});
  assert.equal(calculate({...quote,...edit}).total,25000);
  const exact=priceFromTotal(quote,25137);
  assert.equal(exact.roundingMode,'none');
  assert.equal(calculate({...quote,...exact}).total,25137);
  const doc=makeDocument({...quote,...exact},{},'estimate','EST-TOTAL','total');
  assert.equal(normalizeRecords([doc])[0].calculation.total,25137);
  assert.equal(priceFromTotal(quote,calculate(quote).total),null);
});

test('exact total edits keep full-price extras and respect the service minimum',()=>{
  const quote={...fresh(),basePrice:'150',roundingMode:'nearest10',extras:[{id:'x',name:'Windows',price:'35',quantity:1}],quoteRules:{minimum:'125.50'}};
  assert.throws(()=>priceFromTotal(quote,12549),/\$125\.50/);
  assert.equal(calculate({...quote,...priceFromTotal(quote,12550)}).total,12550);
  assert.throws(()=>priceFromTotal({...quote,extras:[{id:'x',name:'Windows',price:'',quantity:1}]},19000),/Windows/);
  const fullDiscount={...quote,frequency:'weekly',quoteRules:{recurring:{standard:{enabled:true,discounts:{weekly:100}}}}};
  assert.throws(()=>priceFromTotal(fullDiscount,3600),/100%/);
});

test('oven condition rates preserve the earlier average and saved line prices',()=>{
  const old=normalizeSettings({oven:'45'});
  assert.equal(extraRate(old,'oven','average'),'45');
  assert.equal(extraRate(old,'oven','light'),'');
  assert.equal(extraRate(old,'oven','heavy'),'');
  const quote={...fresh(),client:'Oven test',basePrice:'200',frequency:'two',extras:[
    {id:'old-oven',name:'Inside oven',presetId:'oven',quantity:1,price:'45'}
  ]};
  const estimate=makeDocument(quote,old,'estimate','EST-OVEN','oven-estimate');
  const updated=normalizeSettings({...old,extraPrices:{...old.extraPrices,oven:'55'},ovenConditionPrices:{light:'0',heavy:'85'}});
  assert.deepEqual(['light','average','heavy'].map(condition=>extraRate(updated,'oven',condition)),['0','55','85']);
  assert.equal(extraRate(updated,'fridge','average'),'60');
  assert.equal(calculate(migrate(quote)).total,22500);
  assert.equal(normalizeRecords([estimate])[0].calculation.total,22500);
});

test('dishes have their own condition rates and retain a previous custom preset and quoted price',()=>{
  const old=normalizeSettings({
    customExtras:[{id:'extra-dishes',name:'Dishes'}],extraOrder:['extra-dishes','fridge'],extraPrices:{'extra-dishes':'24'},
    hiddenExtras:['extra-dishes'],documentOptions:{offerExtras:true,optionalExtraExclusions:['extra-dishes']}
  });
  assert.equal(old.customExtras.length,0);
  assert.equal(old.extraOrder[0],'dishes');
  assert.deepEqual(old.hiddenExtras,['dishes']);
  assert.deepEqual(old.documentOptions.optionalExtraExclusions,['dishes']);
  assert.deepEqual(['light','average','heavy'].map(condition=>extraRate(old,'dishes',condition)),['','24','']);
  const updated=normalizeSettings({...old,dishesConditionPrices:{light:0,heavy:40}});
  assert.deepEqual(['light','average','heavy'].map(condition=>extraRate(updated,'dishes',condition)),['0','24','40']);
  const quote={...fresh(),client:'Dish test',basePrice:'200',frequency:'two',extras:[{id:'old',presetId:'extra-dishes',name:'Dishes',quantity:1,price:'18'}]};
  const snapshot=normalizeRecords([makeDocument(quote,updated,'estimate','EST-DISH','dish')])[0];
  assert.equal(snapshot.draft.extras[0].presetId,'dishes');
  assert.equal(snapshot.draft.extras[0].condition,'');
  assert.equal(snapshot.calculation.total,19800);
});

test('frequency discounts apply only to cleaning, leaving fridge, windows and custom items at full price',()=>{
  const d={...fresh(),basePrice:'200',counts:{windows:2,blinds:3},windowPrice:'10',custom:[{id:'blinds',name:'Blinds',price:'5'}],extras:[{id:'fridge',name:'Inside fridge',quantity:1,price:'60',condition:'average'}]};
  for(const [frequency,total,discount] of [['once',29500,0],['four',28500,1000],['two',27500,2000],['weekly',26500,3000]]){
    const r=calculate({...d,frequency});assert.equal(r.total,total);assert.equal(r.discount,discount);assert.equal(r.extras,9500);
  }
});
test('decimal currency rounds to cents before discounts',()=>{
  assert.equal(cents('19.99'),1999);assert.equal(cents('1.005'),101);
  assert.equal(calculate({...fresh(),basePrice:'19.99',frequency:'four'}).total,1899);
});
test('blank and invalid prices cannot silently become free invoice items; explicit zero is allowed',()=>{
  const d={...fresh(),client:'Test',basePrice:'100',extras:[{id:'f',name:'Fridge',quantity:1,price:''}]};
  assert.throws(()=>makeDocument(d,{},'invoice','INV-1','one'),/Set a price/);
  d.extras[0].price='0';assert.equal(makeDocument(d,{},'invoice','INV-1','one').calculation.total,10000);
  assert.equal(cents('-1'),null);assert.equal(cents('not-a-price'),null);assert.equal(cents(Infinity),null);
  d.extras[0].quantity=0;assert.throws(()=>makeDocument(d,{},'invoice','INV-1','one'),/quantity/);
});
test('legacy migration preserves client, notes, windows and custom counts without retired counters',()=>{
  const d=migrate({client:'Megan',visitDate:'2026-11-07',notes:'Keep these',counts:{windows:8,screens:10,tracks:4,doors:2,c123:3},custom:[{id:'c123',name:'Blinds'}]});
  assert.equal(d.client,'Megan');assert.equal(d.notes,'Keep these');assert.equal(d.counts.windows,8);assert.equal(d.counts.c123,3);assert.equal(d.custom[0].name,'Blinds');assert.equal(d.counts.screens,undefined);assert.equal(d.basePrice,'');
});
test('average fridge starts at the user-confirmed $60; lighter and heavier prices need a quote',()=>{
  assert.deepEqual(normalizeSettings().fridge,{light:'',average:'60',heavy:''});
  assert.equal(normalizeSettings({fridge:{light:'35',average:'65',heavy:'90'}}).fridge.light,'35');
});
test('document snapshots do not change when the current draft or rates change',()=>{
  const d={...fresh(),client:'Megan',basePrice:'200',frequency:'two'},s=normalizeSettings();
  const doc=makeDocument(d,s,'estimate','EST-1','one');d.basePrice='500';s.businessName='Changed';
  assert.equal(doc.calculation.total,18000);assert.equal(doc.business.businessName,'MG Cleaners');
  assert.equal(normalizeRecords([doc])[0].calculation.total,18000);
  assert.throws(()=>normalizeRecords([doc,doc]),/duplicated/);
});
test('malformed old data cannot create negative counts, prototype keys or duplicate items',()=>{
  const d=migrate({counts:{windows:-4},custom:[{id:'__proto__',name:'Bad'},{id:'c',name:'Blinds'},{id:'c',name:'Duplicate'}],rooms:{bedrooms:2.9}});
  assert.equal(d.counts.windows,0);assert.equal(d.rooms.bedrooms,2);assert.equal(d.custom.length,1);assert.equal(d.custom[0].name,'Blinds');
});
