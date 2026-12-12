// MG Tally's editable model, calibrated to saved 93612 provider examples.
// Standard reference: midpoint of New Star's $234–239 and Scrubhub's $280,
// rounded to $260. Per-room weights and condition factors are our assumptions,
// not published competitor per-room rates. A reference home is 3 bed / 2 bath,
// with one kitchen and one living/dining area.
export const DEFAULT_ROOMS={bedrooms:3,bathrooms:2,halfBaths:0,kitchens:1,living:1};
export function defaultRoomPricing(){return {setup:'50',bedrooms:'25',bathrooms:'40',halfBaths:'20',kitchens:'35',living:'20',multipliers:{standard:'1',deep:'1.55',move:'1.7',construction:''},condition:{light:'0.9',average:'1',heavy:'1.25'},roundTo:'5'};}
export function normalizeRoomPricing(raw){
 const out=defaultRoomPricing(),s=raw&&typeof raw==='object'?raw:{};
 for(const key of ['setup',...Object.keys(DEFAULT_ROOMS)])if(s[key]!==undefined&&Number.isFinite(Number(s[key]))&&Number(s[key])>=0&&Number(s[key])<=1000000&&String(s[key]).trim())out[key]=String(s[key]);
 for(const group of ['multipliers','condition'])for(const key of Object.keys(out[group]))if(s[group]&&Object.hasOwn(s[group],key)){const value=s[group][key];out[group][key]=value===''?'':Number.isFinite(Number(value))&&Number(value)>0&&Number(value)<=10?String(value):out[group][key];}
 if(['1','5','10'].includes(String(s.roundTo)))out.roundTo=String(s.roundTo);
 return out;
}
export function automaticBase(draft,settings){
 const model=normalizeRoomPricing(settings.roomPricing),rooms=draft.rooms||{};
 let units=0,roomCount=0;const breakdown=[];
 for(const key of Object.keys(DEFAULT_ROOMS)){const count=Math.max(0,Number(rooms[key])||0);roomCount+=count;const amount=Math.round(Number(model[key])*100)*count;units+=amount;if(count)breakdown.push({key,count,amount});}
 if(!roomCount)return {amount:0,roomCount:0,breakdown,setup:0,factor:1,condition:1,reference:0};
 const setup=Math.round(Number(model.setup)*100);units+=setup;
 const reference=setup+Object.entries(DEFAULT_ROOMS).reduce((sum,[key,count])=>sum+Math.round(Number(model[key])*100)*count,0);
 const custom=settings.basePrices?.[draft.cleanType],hasCustom=custom!==''&&custom!==undefined&&custom!==null&&Number.isFinite(Number(custom))&&Number(custom)>=0;
 let factor=hasCustom?(reference?Number(custom)*100/reference:0):model.multipliers[draft.cleanType]===''?null:Number(model.multipliers[draft.cleanType]);
 const condition=Number(model.condition[draft.condition]||1);
 if(factor===null||!Number.isFinite(factor))return {amount:null,roomCount,breakdown,setup,factor:null,condition,reference};
 const step=Number(model.roundTo)*100,amount=Math.round(units*factor*condition/step)*step;
 return {amount,roomCount,breakdown,setup,factor,condition,reference};
}
export function syncAutoPrice(draft,settings){
 if(draft.pricingMode!=='auto')return;
 const result=automaticBase(draft,settings);
 draft.basePrice=result.amount===null?'':String(Math.max(0,result.amount+(draft.adjustmentCents||0))/100);
}
