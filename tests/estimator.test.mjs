import test from 'node:test';
import assert from 'node:assert/strict';
import {automaticBase,syncAutoPrice} from '../estimator.mjs';
import {fresh,migrate,normalizeSettings,calculate,makeDocument} from '../pricing.mjs';
import {saveClient,loadClient} from '../clients.mjs';
test('local starter immediately prices the reference home and removes skipped rooms',()=>{
 const d=fresh(),s=normalizeSettings();syncAutoPrice(d,s);assert.equal(d.basePrice,'260');assert.equal(calculate(d).total,26000);
 d.rooms.bedrooms=2;syncAutoPrice(d,s);assert.equal(d.basePrice,'235');d.rooms.bathrooms=1;syncAutoPrice(d,s);assert.equal(d.basePrice,'195');
 d.rooms.kitchens=0;d.rooms.living=0;syncAutoPrice(d,s);assert.equal(d.basePrice,'140');
});
test('manual adjustments travel with automatic room changes and repeat discounts leave extras alone',()=>{
 const d=fresh(),s=normalizeSettings();d.adjustmentCents=2000;syncAutoPrice(d,s);assert.equal(d.basePrice,'280');
 d.rooms.bedrooms=2;syncAutoPrice(d,s);assert.equal(d.basePrice,'255');d.frequency='two';d.extras=[{id:'fridge',name:'Fridge',price:'60',quantity:1}];assert.equal(calculate(d).total,28950);
});
test('saved quotes, documents and old explicit prices do not silently reprice',()=>{
 const s=normalizeSettings(),d={...fresh(),client:'Test'};syncAutoPrice(d,s);const doc=makeDocument(d,s,'estimate','EST-1','one');const profiles=saveClient([],d,'a');s.roomPricing.bedrooms='99';
 const loaded=loadClient(profiles[0]);syncAutoPrice(loaded,s);assert.equal(loaded.basePrice,'260');assert.equal(doc.draft.pricingMode,'manual');assert.equal(calculate(doc.draft).total,26000);
 assert.equal(migrate({client:'Old',basePrice:'200'}).pricingMode,'manual');
});
test('windows-only totals separately price inside, sills and outside, with no house charge or discount',()=>{
 const s=normalizeSettings(),d={...fresh(),windowsOnly:true,frequency:'weekly',basePrice:'260',extras:[{id:'i',name:'Interior glass',presetId:'interiorWindows',price:s.extraPrices.interiorWindows,quantity:1}]};
 assert.equal(calculate(d).total,700);d.extras.push({id:'s',name:'Sills / seals',presetId:'windowSills',price:s.extraPrices.windowSills,quantity:1});assert.equal(calculate(d).total,1000);
 d.extras.push({id:'o',name:'Exterior glass',presetId:'exteriorWindows',price:s.extraPrices.exteriorWindows,quantity:1});assert.equal(calculate(d).total,1700);assert.equal(calculate(d).base,0);assert.equal(calculate(d).discount,0);assert.ok(!calculate(d).lines.some(l=>l.name.includes('Standard')));
});
test('missing prices remain flagged while known subtotals stay numeric',()=>{
 const d={...fresh(),basePrice:'260',extras:[{id:'x',name:'Custom extra',quantity:1,price:''}]};const r=calculate(d);assert.equal(r.total,26000);assert.ok(r.missing.includes('Custom extra'));assert.throws(()=>makeDocument({...d,client:'Test'},normalizeSettings(),'invoice','INV-1','one'),/Set a price/);
});
test('custom reference prices and unsupported construction pricing are explicit',()=>{
 const d=fresh(),s=normalizeSettings({basePrices:{standard:'200'}});assert.equal(automaticBase(d,s).amount,20000);d.cleanType='construction';assert.equal(automaticBase(d,s).amount,null);s.basePrices.construction='800';assert.equal(automaticBase(d,s).amount,80000);
});
