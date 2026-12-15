import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSettings,fresh,migrate,hasPricingInputs,calculate,makeDocument,normalizeRecords,clone} from '../pricing.mjs';
import {normalizeRoomShortcuts,normalizeRoomPriceChoices,roomChoicePrice,walkthroughRoomCounters,updateRoomDefaultPrices} from '../room-options.mjs';
import {syncAutoPrice} from '../estimator.mjs';
import {moveBedChargeToExtras} from '../legacy-beds.mjs';
import {normalizeOffice,saveClient,loadClient} from '../clients.mjs';

test('room shortcuts and reusable price choices migrate with useful defaults',()=>{
 const s=normalizeSettings();assert.deepEqual(s.roomShortcuts,['Office','Loft','Den','Extra living']);assert.deepEqual(s.roomPriceChoices,['20','30']);
 assert.deepEqual(normalizeRoomShortcuts([' Office ','office','Playroom','']),['Office','Playroom']);
 assert.deepEqual(normalizeRoomPriceChoices(['30','20.00',20,'100','10','45.50',-1,'bad','',null]),['10','20','30','45.5','100']);
 assert.equal(roomChoicePrice('0'),'0');assert.equal(roomChoicePrice(' '),null);assert.equal(roomChoicePrice(Infinity),null);
 const custom=normalizeSettings({roomShortcuts:['Library'],roomPriceChoices:['30','40']});assert.deepEqual(normalizeOffice({settings:custom}).settings.roomPriceChoices,['30','40']);
 assert.equal(normalizeSettings({bedPolicy:{included:1,extraPrice:'17.50'}}).extraPrices.bedMaking,'17.50');assert.equal(normalizeSettings({bedPolicy:{extraPrice:'17.50'},extraPrices:{bedMaking:''}}).extraPrices.bedMaking,'');
 assert.deepEqual(normalizeSettings({roomShortcuts:[],roomPriceChoices:[]}).roomShortcuts,[]);assert.deepEqual(normalizeSettings({roomShortcuts:[],roomPriceChoices:[]}).roomPriceChoices,[]);
});
test('room counter settings organize reusable rooms while keeping counted rooms and their rates visible',()=>{
 const defaults=normalizeSettings();
 const d=fresh();
 assert.deepEqual(walkthroughRoomCounters(d,defaults.roomCounters).slice(-3).map(room=>[room.name,room.count]),[['Laundry room',0],['Foyer / entryway',0],['Office',0]]);
 const office=normalizeOffice({settings:{roomCounters:[
  {id:'room-preset-office',name:'Office',price:'35'},
  {id:'room-preset-other',name:' office ',price:'50'},
  {id:'halfBaths',visible:false},
  {id:'dining',visible:false}
 ]}});
 const counters=office.settings.roomCounters;
 d.customRooms=[{id:'old-office',name:'Office',price:'20',count:1}];
 let rooms=walkthroughRoomCounters(d,counters);
 assert.deepEqual(rooms[0],d.customRooms[0]);
 assert.equal(rooms.filter(room=>room.name==='Office').length,1);
 assert.ok(!rooms.some(room=>room.id==='halfBaths'||room.id==='dining'));
 d.floorRooms={dining:1};
 assert.ok(walkthroughRoomCounters(d,counters).some(room=>room.id==='dining'));
 assert.deepEqual(normalizeOffice(office).settings.roomCounters,counters);
 const removed=normalizeSettings({roomCounters:[]});
 rooms=walkthroughRoomCounters(d,removed.roomCounters);
 assert.ok(rooms.some(room=>room.id==='old-office'&&room.price==='20'));
});
test('removing reusable choices does not reprice stored rooms or saved agreements',()=>{
 const d={...fresh(),client:'Office test',basePrice:'280',customRooms:[{id:'office',name:'Office',count:1,price:'20'}]};
 const profile=saveClient([],d,'client')[0],doc=makeDocument(d,{},'estimate','EST-1','one');
 const office=normalizeOffice({settings:{roomPriceChoices:['30']},clients:[profile],records:[doc]});
 assert.equal(loadClient(office.clients[0]).customRooms[0].price,'20');assert.equal(office.records[0].draft.customRooms[0].price,'20');assert.equal(office.records[0].calculation.total,28000);
});
test('empty walkthroughs still require pricing to issue a quote and can hide edit pencils',()=>{
 const d=migrate({...fresh(),rooms:{},basePrice:'0'});
 assert.equal(hasPricingInputs(d),false);
 assert.ok(calculate(d).missing.includes('Rooms to clean'));
 d.customRooms=[{id:'room-preset-office',name:'Office',price:'',count:1}];
 assert.equal(hasPricingInputs(d),true);
 assert.ok(calculate(d).missing.includes('Office room rate'));
 assert.equal(normalizeSettings().showPriceEditPencils,true);
 assert.equal(normalizeOffice({settings:{showPriceEditPencils:false}}).settings.showPriceEditPencils,false);
});
test('updated room defaults reprice the open quote and preserve job overrides',()=>{
 const previous=[{id:'room-preset-foyer',name:'Foyer / entryway',price:'20'}];
 const next=[{...previous[0],price:'30'}];
 const settings=normalizeSettings();
 const d={...fresh(),rooms:{bedrooms:2,bathrooms:1},roundingMode:'nearest10',frequency:'weekly',
  customRooms:[{...previous[0],count:1}]};
 syncAutoPrice(d,settings);
 assert.equal(calculate(d).total,14000);
 assert.equal(calculate(d).unroundedTotal,13600);
 const updated=updateRoomDefaultPrices(d.customRooms,previous,next);
 assert.notEqual(d.customRooms,updated);
 assert.equal(d.customRooms[0].price,'20');
 d.customRooms=updated;
 syncAutoPrice(d,settings);
 assert.equal(d.basePrice,'170');
 assert.equal(calculate(d).total,14000);
 assert.equal(calculate(d).unroundedTotal,14450);
 d.roundingMode='none';
 assert.equal(calculate(d).total,14450);
 const override=migrate({...d,customRooms:[{...previous[0],count:1,usesDefault:false}]}).customRooms;
 assert.equal(updateRoomDefaultPrices(override,previous,next),override);
});
test('legacy paid bed counters move to visible extras once and keep the exact total',()=>{
 const d=migrate({...fresh(),client:'Legacy beds',basePrice:'200',frequency:'two',beds:3,bedPolicy:{included:1,extraPrice:'17.50'},extras:[{id:'fridge',name:'Inside fridge',quantity:1,price:'60'}]});
 const before=calculate(d),saved=clone(d);assert.equal(moveBedChargeToExtras(d,()=> 'bed-extra'),true);const after=calculate(d);
 assert.equal(after.total,before.total);assert.equal(after.discount,before.discount);assert.equal(d.beds,0);assert.equal(d.extras.at(-1).quantity,2);assert.equal(d.extras.at(-1).price,'17.50');assert.equal(d.extras.at(-1).presetId,'bedMaking');assert.equal(moveBedChargeToExtras(d,()=> 'duplicate'),false);assert.equal(migrate(d).extras.length,2);
 const record=normalizeRecords([makeDocument(saved,{},'invoice','INV-1','one')])[0];assert.equal(record.draft.beds,3);assert.equal(record.draft.extras.length,1);assert.equal(record.calculation.total,before.total);
});
test('an unquoted legacy bed charge stays unquoted as an ordinary extra',()=>{
 const d=migrate({...fresh(),basePrice:'200',beds:2,bedPolicy:{included:1,extraPrice:''}});moveBedChargeToExtras(d,()=> 'beds');assert.equal(d.extras[0].price,'');assert.ok(calculate(d).missing.some(x=>x.includes('bed making')));
 const s=normalizeSettings();assert.equal(s.extraPrices.bedMaking,'');assert.equal(fresh().bedPolicy,null);
});
