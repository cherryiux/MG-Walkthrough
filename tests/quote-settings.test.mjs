import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate,calculate,makeDocument,normalizeRecords,normalizeSettings,offeredExtras,roomDescriptions} from '../pricing.mjs';
import {availableFrequencies,captureQuoteRules} from '../quote-rules.mjs';
import {syncAutoPrice} from '../estimator.mjs';
import {normalizeOffice} from '../clients.mjs';
import {customerDocumentModel,customerDocumentText} from '../customer-documents.mjs';

test('living and dining price separately without duplicating an older combined count',()=>{
 const settings=normalizeSettings();
 const old=migrate({rooms:{living:1},pricingMode:'auto'});
 syncAutoPrice(old,settings);
 assert.equal(old.basePrice,'70');
 assert.deepEqual(roomDescriptions(old),['Living / dining: 1']);
 const current=fresh();
 current.rooms.dining=1;
 syncAutoPrice(current,settings);
 assert.equal(current.basePrice,'280');
 assert.ok(roomDescriptions(current).includes('Dining rooms: 1'));
});

test('hourly and area methods retain their rates, recurring terms and minimum in issued and draft quotes',()=>{
 const settings=normalizeSettings({quoteDefaults:{method:'hourly',hourlyRates:{standard:40},areaRates:{standard:0.125},minimum:'125.50',recurring:{standard:{discounts:{weekly:20}},deep:{enabled:false}}}});
 const quote={...fresh(),client:'Test',pricingMethod:'hourly',hours:'1.5',teamSize:'2',frequency:'weekly',roundingMode:'down10',quoteRules:captureQuoteRules(settings)};
 syncAutoPrice(quote,settings);
 assert.equal(quote.basePrice,'120');
 assert.equal(calculate(quote).discount,2400);
 assert.equal(calculate(quote).total,12550);
 quote.extras=[{id:'x',name:'Blinds',quantity:1,price:'50'}];
 assert.equal(calculate(quote).extras,5000);
 assert.equal(calculate(quote).total,14000);
 const saved=makeDocument(quote,settings,'estimate','EST-1','one');
 const changed=normalizeSettings({quoteDefaults:{method:'area',hourlyRates:{standard:100},minimum:'300'}});
 const reopened=normalizeOffice({settings:changed,records:[saved],estimateDrafts:[{id:'draft',draft:quote}]}).estimateDrafts[0].draft;
 syncAutoPrice(reopened,changed);
 assert.equal(reopened.pricingMethod,'hourly');
 assert.equal(calculate(reopened).total,14000);
 assert.equal(normalizeRecords([saved])[0].calculation.total,14000);
 const area={...quote,pricingMethod:'area',squareFeet:'1000',cleanType:'deep',unitRate:'0.125'};
 syncAutoPrice(area,settings);
 assert.equal(area.basePrice,'125');
 assert.deepEqual(availableFrequencies(area),['once']);
 assert.equal(calculate(area).discount,0);
});

test('document options preserve the exact total and scope chosen at issue time',()=>{
 const defaults=normalizeSettings();
 const settings=normalizeSettings({documentOptions:{visibility:'total',includeChecklist:false,offerExtras:true},hiddenExtras:['oven'],customExtras:[{id:'extra-blinds',name:'Clean blinds'}]});
 const quote={...fresh(),client:'Test',basePrice:'200',scopeText:'Dust furniture',extras:[{id:'f',presetId:'fridge',name:'Inside fridge',quantity:1,price:'60'}]};
 const estimate=makeDocument(quote,settings,'estimate','EST-1','one');
 estimate.optionalExtras=offeredExtras(quote,settings);
 const model=customerDocumentModel(normalizeRecords([estimate])[0]);
 assert.equal(model.total,26000);
 assert.deepEqual(model.rooms,[]);
 assert.deepEqual(model.breakdown,[]);
 assert.deepEqual(model.scope,[]);
 assert.ok(model.optionalExtras.includes('Clean blinds'));
 assert.ok(!model.optionalExtras.includes('Inside oven'));
 assert.ok(!model.optionalExtras.includes('Inside fridge'));
 const invoice=makeDocument(quote,{...defaults,documentOptions:{visibility:'itemized'}},'invoice','INV-1','two');
 assert.match(customerDocumentText(invoice),/Inside fridge · \$60\.00/);
 assert.equal(customerDocumentModel(invoice).total,26000);
});
