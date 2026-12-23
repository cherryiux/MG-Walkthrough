import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate,calculate,makeDocument,normalizeRecords,normalizeSettings,offeredExtraPresets,roomDescriptions,floorDescription} from '../pricing.mjs';
import {availableFrequencies,captureQuoteRules} from '../quote-rules.mjs';
import {syncAutoPrice} from '../estimator.mjs';
import {normalizeOffice} from '../clients.mjs';
import {customerDocumentModel,customerDocumentText} from '../customer-documents.mjs';

const offeredExtras=(draft,settings)=>offeredExtraPresets(draft,settings).map(preset=>preset.name);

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
 delete invoice.business.invoiceOptions;
 const [legacyInvoice]=normalizeRecords([invoice]);
 assert.match(customerDocumentText(legacyInvoice),/Inside fridge · \$60\.00/);
 assert.equal(customerDocumentModel(legacyInvoice).total,26000);
});

test('mixed floor scope uses a separate saved rate and limits the customer checklist to the full-clean rooms',()=>{
 const settings=normalizeSettings({quoteDefaults:{floorRoomRate:10}});
 const quote=migrate({...fresh(),client:'Floor test',rooms:{bathrooms:2},customRooms:[{id:'room-office',name:'Office',count:0,price:''}],floorRooms:{bedrooms:2,kitchens:1,dining:1,living:1,'room-office':1,unknown:9},floorTasks:['mop','sweep','mop','unknown'],scopeText:settings.checklists.standard,quoteRules:captureQuoteRules(settings)});
 syncAutoPrice(quote,settings);
 assert.equal(quote.basePrice,'190');
 assert.equal(calculate({...quote,frequency:'two'}).discount,1900);
 assert.deepEqual(quote.floorRooms,{bedrooms:2,kitchens:1,living:1,dining:1,'room-office':1});
 assert.match(floorDescription(quote),/Sweep, Mop.*Office: 1/);
 const issued=makeDocument(quote,settings,'estimate','EST-MIXED','mixed');
 const restored=normalizeOffice({settings:{quoteDefaults:{floorRoomRate:30}},records:[issued],estimateDrafts:[{id:'draft',draft:quote}]});
 const reopened=restored.estimateDrafts[0].draft;
 syncAutoPrice(reopened,restored.settings);
 assert.equal(reopened.basePrice,'190');
 const model=customerDocumentModel(restored.records[0]);
 assert.deepEqual(model.rooms,['Full clean · Bathrooms']);
 assert.match(model.floorWork,/Floors only · Sweep, Mop.*Bedrooms/);
 assert.doesNotMatch(model.floorWork,/: \d/);
 assert.deepEqual(model.scope.map(group=>group.title),['All full-clean rooms','Bathrooms']);
 assert.equal(model.total,19000);
 assert.doesNotMatch(customerDocumentText(issued),/Make or straighten bed|Wipe stovetop/);
 quote.floorRate='0';syncAutoPrice(quote,settings);
 assert.equal(quote.basePrice,'130');
 quote.rooms.bathrooms=0;quote.floorRate='7.50';syncAutoPrice(quote,settings);
 assert.equal(quote.basePrice,'95');
 const floorOnly=customerDocumentModel(makeDocument(quote,settings,'invoice','INV-FLOOR','floor'));
 assert.equal(floorOnly.service,'Floors-only cleaning');
 assert.deepEqual(floorOnly.scope,[]);
 quote.floorRate='';quote.quoteRules.floorRoomRate='';syncAutoPrice(quote,settings);
 assert.ok(calculate(quote).missing.includes('Floors-only rate'));
 quote.pricingMode='manual';quote.basePrice='95';
 assert.deepEqual(calculate(quote).missing,[]);
});

test('estimate suggestions default out of pet and bed fees, preserve order, and leave prior estimates intact',()=>{
 const settings=normalizeSettings({documentOptions:{offerExtras:true},extraOrder:['walls','oven'],hiddenExtras:['walls']});
 const quote={...fresh(),client:'Test',basePrice:'200',extras:[{id:'bed',name:'Bed making / linen changes',presetId:'bedMaking',quantity:1,price:'10'}]};
 assert.equal(offeredExtras(quote,settings)[0],'Inside oven');
 assert.ok(!offeredExtras(quote,settings).some(name=>/large pet|bed making|walls/i.test(name)));
 const saved=makeDocument(quote,settings,'estimate','EST-SUGGESTIONS','suggestions');
 saved.optionalExtras=['Large pet fee','Clean blinds'];
 const model=customerDocumentModel(normalizeRecords([saved])[0]);
 assert.deepEqual(model.optionalExtras,['Clean blinds']);
 assert.deepEqual(saved.optionalExtras,['Large pet fee','Clean blinds']);
 assert.ok(model.extras.includes('Bed making / linen changes'));
 const explicit=normalizeSettings({documentOptions:{offerExtras:true,optionalExtraExclusions:['oven']}});
 assert.ok(offeredExtras(quote,explicit).includes('Large pet fee'));
 assert.ok(!offeredExtras(quote,explicit).includes('Inside oven'));
});
