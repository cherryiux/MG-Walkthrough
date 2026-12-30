// Pure calculations and migration helpers shared by the app and Node's tests.
import {EXTRA_PRESETS,defaultChecklistText,normalizeExtraOrder,legacyStarterChecklist,checklistText,normalizeCustomExtras,orderedExtras,isDishesName,extraFitsService,isOriginalBusinessChecklist} from './catalog.mjs?v=31';
import {DEFAULT_ROOMS,FLOOR_TASKS,floorRoomCount,hasFullRooms,defaultRoomPricing,normalizeRoomPricing,normalizeCustomRooms} from './estimator.mjs?v=31';
import {ROOM_NAMES,normalizeRoomShortcuts,normalizeRoomPriceChoices,normalizeRoomCounters} from './room-options.mjs?v=31';
import {CLEANING_TYPES,FREQUENCIES,PRICING_METHODS,normalizeQuoteRules,numericField,discountPercent,documentOptions,invoiceOptions,businessPricingSettings,frequencyOptions} from './quote-rules.mjs?v=31';
import {isResidential,SERVICE_CATEGORIES} from './service-categories.mjs?v=31';
export {CLEANING_TYPES as TYPES,FREQUENCIES};
export const STORAGE_KEY = 'mg-cleaners-walkthrough-v1';
const TYPES = CLEANING_TYPES;
export const ROOMS = ROOM_NAMES;
export const CONDITIONS = {light:'Light',average:'Average',heavy:'Heavy'};
export function hasConditionRates(id){return id==='fridge'||id==='oven'||id==='dishes';}
export function extraRate(settings,id,condition='average'){
  if(id==='fridge')return settings.fridge?.[condition]??'';
  if(id==='oven'&&condition!=='average')return settings.ovenConditionPrices?.[condition]??'';
  if(id==='dishes'&&condition!=='average')return settings.dishesConditionPrices?.[condition]??'';
  return settings.extraPrices[id]??'';
}
export const ROUNDING={nearest10:'Nearest $10',none:'Exact amount',down10:'Round down to $10',up10:'Round up to $10'};
export function roundedTotal(value,mode){return mode==='nearest10'?Math.round(value/1000)*1000:mode==='down10'?Math.floor(value/1000)*1000:mode==='up10'?Math.ceil(value/1000)*1000:value;}
export const clone = value => JSON.parse(JSON.stringify(value));
export const money = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
export function cents(value) {
  if (value === '' || value === null || value === undefined || (typeof value==='string'&&!value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 1000000 ? Math.round((n + Number.EPSILON)*100) : null;
}
export function quantity(value) { const n=Number(value); return Number.isFinite(n)?Math.min(10000,Math.max(0,Math.floor(n))):0; }
export function normalizeBedPolicy(raw){return {included:raw&&raw.included!==null&&raw.included!==''&&Number.isFinite(Number(raw.included))?Math.min(100,quantity(raw.included)):1,extraPrice:cents(raw?.extraPrice)===null?'':String(raw.extraPrice)};}
export function bedPolicyText(policy){if(!policy)return '';const {included}=normalizeBedPolicy(policy);return `Up to ${included} bed${included===1?'':'s'} included, with a full change of sheets and duvet if requested. Additional beds are extra.`;}
export function roomDescriptions(d,{includeCounts=true}={}){
  const describe=(name,count)=>includeCounts?`${name}: ${count}`:name;
  return [...Object.entries(ROOMS).filter(([k])=>d.rooms[k]>0).map(([k,name])=>describe(k==='living'&&d.combinedLiving?'Living / dining':name,d.rooms[k])),...(d.customRooms||[]).filter(r=>r.count>0).map(r=>describe(r.name,r.count))];
}
export function floorAreas(draft){
  return [...Object.entries(ROOMS),...(draft.customRooms||[]).map(room=>[room.id,room.name])];
}
export function floorDescription(draft,{includeCounts=true}={}){
  const rooms=floorAreas(draft).filter(([id])=>draft.floorRooms?.[id]>0).map(([id,name])=>{
    const label=id==='living'&&draft.combinedLiving?'Living / dining':name;
    return includeCounts?`${label}: ${draft.floorRooms[id]}`:label;
  });
  if(!rooms.length)return '';
  const tasks=(draft.floorTasks||[]).map(task=>FLOOR_TASKS[task]);
  return `Floors only${tasks.length?' · '+tasks.join(', '):''} · ${rooms.join(' · ')}`;
}
export const cleaningService=draft=>draft.windowsOnly?'Window & additional services':floorRoomCount(draft)&&!hasFullRooms(draft)?'Floors-only cleaning':TYPES[draft.cleanType]||TYPES.standard;
export function today() { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); }
export function validDocumentDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
  const date=new Date(value+'T12:00:00Z');
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function documentIssueDate(value,createdAt){
  if(validDocumentDate(value))return value;
  const created=new Date(createdAt||'');
  return Number.isNaN(created.getTime())?today():[created.getFullYear(),String(created.getMonth()+1).padStart(2,'0'),String(created.getDate()).padStart(2,'0')].join('-');
}
export function invoicePaymentState(raw, fallback='untracked'){
  const status=['pending','paid','untracked'].includes(raw?.status)?raw.status:fallback;
  return {status,paidDate:status==='paid'&&validDocumentDate(raw?.paidDate)?raw.paidDate:''};
}
export function fresh() {
  return {client:'',clientId:null,phone:'',address:'',visitDate:today(),serviceDate:'',dueDate:'',notes:'',privateNotes:'',counts:{windows:0},custom:[],rooms:{...DEFAULT_ROOMS},customRooms:[],floorRooms:{},floorTasks:[],floorRate:'',beds:0,bedPolicy:null,estimateDraftId:null,cleanType:'standard',condition:'average',basePrice:'',pricingMode:'auto',adjustmentCents:0,windowsOnly:false,windowRates:{},frequency:'once',windowPrice:'',extras:[],invoiceNumber:'',paymentNotes:'',scopeText:'',documentId:null};
}
export function migrate(raw) {
  const source=raw && typeof raw==='object' && !Array.isArray(raw)?raw:{};
  const out={...fresh()};
  for (const key of ['client','phone','address','visitDate','serviceDate','dueDate','notes','privateNotes','invoiceNumber','paymentNotes','scopeText']) if(typeof source[key]==='string') out[key]=source[key];
  out.cleanType=Object.hasOwn(TYPES,source.cleanType)?source.cleanType:'standard';
  out.frequency=Object.hasOwn(frequencyOptions(out.cleanType),source.frequency)?source.frequency:'once';
  if(out.cleanType==='turnover')out.frequency='once';
  out.condition=Object.hasOwn(CONDITIONS,source.condition)?source.condition:'average';
  out.basePrice=cents(source.basePrice)===null?'':String(source.basePrice);
  out.windowPrice=cents(source.windowPrice)===null?'':String(source.windowPrice);
  out.pricingMode=source.pricingMode==='auto'?'auto':source.pricingMode==='manual'?'manual':cents(source.basePrice)===null?'auto':'manual';
  out.pricingMethod=Object.hasOwn(PRICING_METHODS,source.pricingMethod)?source.pricingMethod:'room';
  out.quoteRules=source.quoteRules?normalizeQuoteRules(source.quoteRules):null;
  out.hours=numericField(source.hours,10000);
  out.teamSize=source.teamSize===undefined?'1':numericField(source.teamSize,100,0);
  out.squareFeet=numericField(source.squareFeet,10000000,0);
  out.unitRate=numericField(source.unitRate,1000000,4);
  out.adjustmentCents=Number.isSafeInteger(source.adjustmentCents)&&Math.abs(source.adjustmentCents)<=100000000?source.adjustmentCents:0;
  out.windowsOnly=source.windowsOnly===true;
  out.roundingMode=Object.hasOwn(ROUNDING,source.roundingMode)?source.roundingMode:'none';
  for(const key of ['interiorWindows','exteriorWindows','windowSills'])if(source.windowRates&&Object.hasOwn(source.windowRates,key))out.windowRates[key]=cents(source.windowRates[key])===null?'':String(source.windowRates[key]);
  for(const key of Object.keys(ROOMS)) out.rooms[key]=quantity(source.rooms?.[key]);
  out.combinedLiving=source.combinedLiving===true || (source.rooms && !Object.hasOwn(source.rooms,'dining') && out.rooms.living>0) || false;
  out.customRooms=normalizeCustomRooms(source.customRooms);
  out.floorRooms=Object.fromEntries(floorAreas(out).map(([id])=>[id,quantity(source.floorRooms?.[id])]).filter(([,count])=>count));
  out.floorTasks=Object.keys(FLOOR_TASKS).filter(task=>Array.isArray(source.floorTasks)&&source.floorTasks.includes(task));
  out.floorRate=numericField(source.floorRate,1000000);
  out.beds=quantity(source.beds);out.bedPolicy=source.bedPolicy&&typeof source.bedPolicy==='object'?normalizeBedPolicy(source.bedPolicy):out.beds?normalizeBedPolicy():null;
  if(typeof source.estimateDraftId==='string')out.estimateDraftId=source.estimateDraftId;
  if(!source.pricingMode&&isResidential(out.cleanType)&&out.pricingMode==='auto'&&!Object.values(out.rooms).some(Boolean)&&!out.customRooms.some(r=>r.count))out.rooms={...DEFAULT_ROOMS};
  out.counts.windows=quantity(source.counts?.windows);
  const ids=new Set(['windows']);
  for(const item of (Array.isArray(source.custom)?source.custom:[])) {
    if(!item || typeof item.id!=='string' || typeof item.name!=='string' || !item.name.trim() || ids.has(item.id) || ['__proto__','constructor','prototype'].includes(item.id)) continue;
    ids.add(item.id); out.custom.push({id:item.id,name:item.name,price:cents(item.price)===null?'':String(item.price)}); out.counts[item.id]=quantity(source.counts?.[item.id]);
  }
  const extraIds=new Set();
  for(const item of (Array.isArray(source.extras)?source.extras:[])) {
    if(!item || typeof item.id!=='string' || !item.id || extraIds.has(item.id) || typeof item.name!=='string' || !item.name.trim()) continue;
    const customPreset=typeof item.presetId==='string'&&/^extra-[\w-]{1,80}$/.test(item.presetId);
    const knownPreset=customPreset||EXTRA_PRESETS.some(preset=>preset.id===item.presetId);
    const presetId=customPreset&&isDishesName(item.name)?'dishes':knownPreset?item.presetId:'';
    extraIds.add(item.id);out.extras.push({id:item.id,name:item.name,presetId,condition:Object.hasOwn(CONDITIONS,item.condition)?item.condition:'',quantity:quantity(item.quantity),price:cents(item.price)===null?'':String(item.price)});
  }
  if(typeof source.documentId==='string') out.documentId=source.documentId;
  if(typeof source.clientId==='string') out.clientId=source.clientId;
  return out;
}
export function defaultSettings() {return {businessName:'MG Cleaners',contact:'',paymentNotes:'',basePrices:{standard:'',deep:'',move:'',construction:''},roomPricing:defaultRoomPricing(),fridge:{light:'',average:'60',heavy:''},oven:'',window:'',extraPrices:{...Object.fromEntries(EXTRA_PRESETS.filter(p=>p.id!=='fridge').map(p=>[p.id,''])),interiorWindows:'7',exteriorWindows:'7',windowSills:'3'},marketZip:'93612',checklists:{standard:'',deep:'',move:'',construction:''}};}
export function normalizeSettings(raw) {
  const defaults=defaultSettings(), s=raw&&typeof raw==='object'?raw:{};
  for(const k of ['businessName','contact','paymentNotes']) if(typeof s[k]==='string') defaults[k]=s[k];
  for(const k of ['venmoHandle','cashAppHandle']) defaults[k]=typeof s[k]==='string'?s[k].trim().slice(0,100):'';
  for(const k of Object.keys(TYPES)) {
    defaults.basePrices[k]=cents(s.basePrices?.[k])===null?'':String(s.basePrices[k]);
    const value=s.checklists?.[k];
    const saved=typeof value==='string'&&(s.checklistVersion===1||value.trim()&&value!==checklistText(legacyStarterChecklist(k)));
    defaults.checklists[k]=saved&&!isOriginalBusinessChecklist(k,value)?value:defaultChecklistText(k);
  }
  defaults.checklistVersion=1;
  defaults.roundingMode=Object.hasOwn(ROUNDING,s.roundingMode)?s.roundingMode:'nearest10';
  defaults.customExtras=normalizeCustomExtras(s.customExtras);
  const previousDishesIds=defaults.customExtras.filter(preset=>isDishesName(preset.name)).map(preset=>preset.id);
  defaults.customExtras=defaults.customExtras.filter(preset=>!previousDishesIds.includes(preset.id));
  const replaceDishesIds=ids=>Array.isArray(ids)?ids.map(id=>previousDishesIds.includes(id)?'dishes':id):ids;
  defaults.extraOrder=normalizeExtraOrder(replaceDishesIds(s.extraOrder),defaults.customExtras);
  defaults.hiddenExtras=Array.isArray(s.hiddenExtras)?[...new Set(replaceDishesIds(s.hiddenExtras).filter(id=>defaults.extraOrder.includes(id)))]:[];
  defaults.enabledTypes=Object.keys(SERVICE_CATEGORIES.residential.types).filter(type=>!Array.isArray(s.enabledTypes)||s.enabledTypes.includes(type));
  if(!defaults.enabledTypes.length)defaults.enabledTypes=['standard'];
  for(const preset of defaults.customExtras)defaults.extraPrices[preset.id]='';
  defaults.bedPolicy=normalizeBedPolicy(s.bedPolicy);
  defaults.roomShortcuts=normalizeRoomShortcuts(s.roomShortcuts);
  defaults.roomPriceChoices=normalizeRoomPriceChoices(s.roomPriceChoices);
  defaults.roomCounters=normalizeRoomCounters(s.roomCounters);
  defaults.showPriceEditPencils=s.showPriceEditPencils!==false;
  defaults.quoteDefaults=normalizeQuoteRules(s.quoteDefaults);
  defaults.businessPricing=businessPricingSettings(s.businessPricing);
  defaults.professionalMode=s.professionalMode===true;
  defaults.documentOptions=documentOptions(s.documentOptions);
  defaults.invoiceOptions=invoiceOptions(s.invoiceOptions);
  defaults.documentOptions.optionalExtraExclusions=[...new Set(replaceDishesIds(defaults.documentOptions.optionalExtraExclusions))];
  for(const k of Object.keys(CONDITIONS)) if(s.fridge && Object.hasOwn(s.fridge,k)) defaults.fridge[k]=cents(s.fridge[k])===null?'':String(s.fridge[k]);
  for(const key of ['ovenConditionPrices','dishesConditionPrices']){
    defaults[key]=Object.fromEntries(['light','heavy'].map(condition=>{
      const rate=s[key]?.[condition];
      return [condition,cents(rate)===null?'':String(rate)];
    }));
  }
  for(const k of ['oven','window']) defaults[k]=cents(s[k])===null?'':String(s[k]);
  for(const key of Object.keys(defaults.extraPrices))if(s.extraPrices&&Object.hasOwn(s.extraPrices,key))defaults.extraPrices[key]=cents(s.extraPrices[key])===null?'':String(s.extraPrices[key]);
  const previousDishesId=previousDishesIds.find(id=>cents(s.extraPrices?.[id])!==null);
  if(previousDishesId&&!Object.hasOwn(s.extraPrices||{},'dishes'))defaults.extraPrices.dishes=String(s.extraPrices[previousDishesId]);
  if(!s.extraPrices||!Object.hasOwn(s.extraPrices,'bedMaking'))defaults.extraPrices.bedMaking=cents(s.bedPolicy?.extraPrice)===null?'':String(s.bedPolicy.extraPrice);
  if(!s.extraPrices||!Object.hasOwn(s.extraPrices,'oven'))defaults.extraPrices.oven=defaults.oven;
  defaults.oven=defaults.extraPrices.oven;
  if(typeof s.marketZip==='string'&&/^\d{5}$/.test(s.marketZip))defaults.marketZip=s.marketZip;
  defaults.roomPricing=normalizeRoomPricing(s.roomPricing);
  if(!s.roomPricing)for(const [key,value] of Object.entries({interiorWindows:'7',exteriorWindows:'7',windowSills:'3'}))if(cents(defaults.extraPrices[key])===null)defaults.extraPrices[key]=value;
  return defaults;
}
export function hasPricingInputs(draft) {
  if(draft.extras?.length||Object.values(draft.counts||{}).some(count=>count>0)||draft.beds>0)return true;
  if(draft.windowsOnly)return false;
  if(draft.pricingMode==='manual'||draft.adjustmentCents||hasFullRooms(draft)||floorRoomCount(draft))return true;
  if(draft.pricingMethod==='hourly')return Number(draft.hours)>0;
  if(draft.pricingMethod==='area')return Number(draft.squareFeet)>0;
  return false;
}
export function calculate(draft) {
  const lines=[], missing=[];
  const add=(name,qty,price)=>{if(!qty)return; const unit=cents(price); if(unit===null) missing.push(name); lines.push({name,quantity:qty,unit:unit??0,amount:qty*(unit??0)});};
  if(!draft.windowsOnly)add(cleaningService(draft),1,draft.basePrice);
  const base=draft.windowsOnly?0:lines[0].amount;
  const roomPricing=!draft.pricingMethod||draft.pricingMethod==='room';
  if(!draft.windowsOnly&&draft.pricingMode==='auto'&&!roomPricing&&cents(draft.basePrice)===null){
    const hourly=draft.pricingMethod==='hourly';
    if(!(Number(hourly?draft.hours:draft.squareFeet)>0))missing.push(hourly?'Estimated hours':'Square feet');
    const rates=hourly?draft.quoteRules?.hourlyRates:draft.quoteRules?.areaRates;
    if(draft.unitRate===''&&!rates?.[draft.cleanType])missing.push(hourly?'Hourly rate':'Square-foot rate');
  }
  const hasFloors=!draft.windowsOnly&&floorRoomCount(draft)>0;
  if(!draft.windowsOnly&&draft.pricingMode==='auto'&&roomPricing&&!hasFullRooms(draft)&&!hasFloors)missing.push('Rooms to clean');
  if(hasFloors&&!draft.floorTasks?.length)missing.push('Floor tasks');
  if(hasFloors&&draft.pricingMode==='auto'&&roomPricing&&cents(draft.floorRate||draft.quoteRules?.floorRoomRate)===null&&cents(draft.basePrice)===null)missing.push('Floors-only rate');
  if(!draft.windowsOnly&&draft.pricingMode==='auto'&&roomPricing)for(const room of draft.customRooms||[])if(room.count>0&&cents(room.price)===null)missing.push(room.name+' room rate');
  for(const e of draft.extras||[]) {
    if(quantity(e.quantity)<1) missing.push(e.name+' (quantity must be at least 1)');
    add(e.name+(e.condition?` · ${CONDITIONS[e.condition]}`:''),quantity(e.quantity),e.price);
  }
  if(draft.bedPolicy)add('Additional bed making & linen changes',Math.max(0,quantity(draft.beds)-normalizeBedPolicy(draft.bedPolicy).included),draft.bedPolicy.extraPrice);
  if(quantity(draft.counts?.windows)>0) add('Window cleaning',quantity(draft.counts.windows),draft.windowPrice);
  for(const e of draft.custom||[]) add(e.name,quantity(draft.counts?.[e.id]),e.price);
  if(draft.windowsOnly&&!lines.length)missing.push('A window service or extra to count');
  const subtotal=lines.reduce((sum,line)=>sum+line.amount,0), extras=subtotal-base;
  const percent=discountPercent(draft),discount=Math.round(base*percent/100);
  const minimum=draft.windowsOnly?0:cents(draft.quoteRules?.minimums?.[draft.cleanType])??cents(draft.quoteRules?.minimum)??0;
  const discountedTotal=subtotal-discount;
  const minimumAdjustment=missing.length?0:Math.max(0,minimum-discountedTotal);
  const unroundedTotal=discountedTotal+minimumAdjustment;
  const total=Math.max(roundedTotal(unroundedTotal,draft.roundingMode),missing.length?0:minimum);
  const rounding=total-unroundedTotal;
  return {lines,base,extras,subtotal,discount,minimumAdjustment,unroundedTotal,rounding,total,percent,missing};
}
export function priceFromTotal(draft,target,{manual=false}={}) {
  if(!Number.isSafeInteger(target)||target<0)throw new Error('Enter a valid total.');
  if(draft.windowsOnly)throw new Error('Adjust the window or extra prices for this quote.');
  const priceDraft={...draft,basePrice:'0',pricingMode:manual?'manual':draft.pricingMode,roundingMode:'none'};
  const minimum=calculate(priceDraft);
  if(minimum.missing.length)throw new Error('Complete these quote details first: '+minimum.missing.join(', ')+'.');
  if(target<minimum.total)throw new Error(`The lowest total with the current extras and minimum is ${money(minimum.total)}.`);
  const current=calculate(draft);
  if(!current.missing.length&&current.total===target)return null;
  const net=target-minimum.extras;
  const netAt=base=>base-Math.round(base*minimum.percent/100);
  const maximumBase=cents(1000000);
  if(netAt(maximumBase)<net){
    throw new Error(minimum.percent===100?'This frequency has a 100% cleaning discount. Change the frequency or discount to raise the total.':'The total would require a main cleaning price above $1,000,000.');
  }
  // Find the first cent that produces the requested subtotal after discount.
  let lo=0,hi=maximumBase;
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2);
    if(netAt(mid)<net)lo=mid+1;
    else hi=mid;
  }
  const sameBeforeRounding=!current.missing.length&&current.unroundedTotal===target;
  const basePrice=String((sameBeforeRounding?current.base:lo)/100);
  const rounded=calculate({...priceDraft,basePrice,roundingMode:draft.roundingMode});
  return {basePrice,roundingMode:rounded.total===target?draft.roundingMode:'none'};
}
export function makeDocument(draft,settings,kind,number,id,createdAt=new Date().toISOString()) {
  const d=migrate(draft), result=calculate(d);
  if(!d.client.trim()) throw new Error('Enter a client name before creating a document.');
  if(result.missing.length) throw new Error('Set a price for: '+result.missing.join(', ')+'. Enter 0 for an included service.');
  if(!['estimate','invoice'].includes(kind)) throw new Error('Choose estimate or invoice.');
  if(kind==='invoice')d.visitDate=documentIssueDate(d.visitDate,createdAt);
  d.pricingMode='manual';d.adjustmentCents=0;d.estimateDraftId=null;
  return {id,kind,number,createdAt,draft:clone(d),business:clone(normalizeSettings(settings)),calculation:clone(result),...(kind==='invoice'?{payment:invoicePaymentState(null,'pending')}:{})};
}
export function offeredExtraPresets(draft,settings,{includeUnselected=false}={}) {
  const exclusions=documentOptions(settings.documentOptions).optionalExtraExclusions;
  return orderedExtras(settings).filter(preset=>{
    if(!extraFitsService(preset,draft.cleanType))return false;
    if(settings.hiddenExtras?.includes(preset.id))return false;
    if(!includeUnselected&&exclusions.includes(preset.id))return false;
    if(preset.id==='interiorWindows'&&quantity(draft.counts?.windows))return false;
    return !(draft.extras||[]).some(extra=>extra.quantity>0&&(extra.presetId===preset.id||extra.name.trim().toLowerCase()===preset.name.toLowerCase()));
  });
}
export function normalizeRecords(raw) {
  if(!Array.isArray(raw)) throw new Error('The saved document list is invalid.');
  const ids=new Set();
  return raw.map(record=>{
    if(!record || typeof record.id!=='string' || !record.id || ids.has(record.id) || typeof record.number!=='string' || !['estimate','invoice'].includes(record.kind)) throw new Error('A saved document is invalid or duplicated.');
    ids.add(record.id);
    const doc=makeDocument(record.draft,record.business,record.kind,record.number,record.id,typeof record.createdAt==='string'?record.createdAt:undefined);
    if(doc.kind==='invoice')doc.payment=invoicePaymentState(record.payment);
    // Invoices issued before separate invoice settings used the captured estimate options.
    if(doc.kind==='invoice'&&!record.business?.invoiceOptions)delete doc.business.invoiceOptions;
    doc.optionalExtras=doc.kind==='estimate'&&Array.isArray(record.optionalExtras)?record.optionalExtras.filter(name=>typeof name==='string'&&name.trim()).map(name=>name.trim().slice(0,100)):[];
    doc.createdAt=typeof record.createdAt==='string'?record.createdAt:doc.createdAt;
    return doc;
  });
}
