// MG Cleaners's editable model, calibrated to saved 93612 provider examples.
// Standard reference: midpoint of New Star's $234–239 and Scrubhub's $280,
// rounded to $260. Per-room weights and condition factors are our assumptions,
// not published competitor per-room rates. A reference home is 3 bed / 2 bath,
// with one kitchen and one living/dining area.
import {isResidential} from './service-categories.mjs?v=21';

export const DEFAULT_ROOMS={bedrooms:3,bathrooms:2,halfBaths:0,kitchens:1,living:1,dining:0};
export const FLOOR_TASKS={sweep:'Sweep',mop:'Mop',vacuum:'Vacuum'};
export const floorRoomCount=draft=>Object.values(draft.floorRooms||{}).reduce((sum,count)=>sum+count,0);
export const hasFullRooms=draft=>Object.values(draft.rooms||{}).some(count=>count>0)||(draft.customRooms||[]).some(room=>room.count>0);
export function normalizeCustomRooms(raw){
 const out=[],ids=new Set();
 for(const room of Array.isArray(raw)?raw:[]){
  if(!room||typeof room.id!=='string'||!room.id||ids.has(room.id)||['__proto__','constructor','prototype',...Object.keys(DEFAULT_ROOMS)].includes(room.id)||typeof room.name!=='string'||!room.name.trim())continue;
  ids.add(room.id);const value=room.price,valid=value!==''&&value!==null&&value!==undefined&&String(value).trim()&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=1000000;
  const normalized={id:room.id,name:room.name.trim().slice(0,100),count:Number.isFinite(Number(room.count))?Math.min(10000,Math.max(0,Math.floor(Number(room.count)))):0,price:valid?String(value):''};
  if(typeof room.usesDefault==='boolean')normalized.usesDefault=room.usesDefault;
  out.push(normalized);
 }
 return out;
}
export function defaultRoomPricing(){return {setup:'50',bedrooms:'25',bathrooms:'40',halfBaths:'20',kitchens:'35',living:'20',dining:'20',multipliers:{standard:'1',deep:'1.55',move:'1.7',construction:''},condition:{light:'0.9',average:'1',heavy:'1.25'},roundTo:'5'};}
export function normalizeRoomPricing(raw){
 const out=defaultRoomPricing(),s=raw&&typeof raw==='object'?raw:{};
 for(const key of ['setup',...Object.keys(DEFAULT_ROOMS)])if(s[key]!==undefined&&Number.isFinite(Number(s[key]))&&Number(s[key])>=0&&Number(s[key])<=1000000&&String(s[key]).trim())out[key]=String(s[key]);
 for(const group of ['multipliers','condition'])for(const key of Object.keys(out[group]))if(s[group]&&Object.hasOwn(s[group],key)){const value=s[group][key];out[group][key]=value===''?'':Number.isFinite(Number(value))&&Number(value)>0&&Number(value)<=10?String(value):out[group][key];}
 if(['1','5','10'].includes(String(s.roundTo)))out.roundTo=String(s.roundTo);
 return out;
}
export function automaticBase(draft,settings){
 settings=draft.quoteRules||settings;
 const method=draft.pricingMethod||'room';
 if(method==='hourly'||method==='area'){
  const hourly=method==='hourly';
  const rate=draft.unitRate||settings[hourly?'hourlyRates':'areaRates']?.[draft.cleanType]||'';
  const units=Number(hourly?draft.hours:draft.squareFeet);
  const team=hourly?Number(draft.teamSize):1;
  const missing=[];
  if(rate===''||!Number.isFinite(Number(rate))||Number(rate)<0||Number(rate)>1000000)missing.push(hourly?'Hourly rate':'Square-foot rate');
  if(!Number.isFinite(units)||units<=0||units>(hourly?10000:10000000)||(!hourly&&!Number.isInteger(units)))missing.push(hourly?'Estimated hours':'Square feet');
  if(!Number.isInteger(team)||team<1||team>100)missing.push('Team size');
  const condition=isResidential(draft.cleanType)?1:Number(settings.roomPricing?.condition?.[draft.condition]||1);
  return {amount:missing.length?null:Math.round(units*team*Number(rate)*condition*100),missing,rate};
 }
 const model=normalizeRoomPricing(settings.roomPricing),rooms=draft.rooms||{};
 let units=0,roomCount=0;const breakdown=[];
 for(const key of Object.keys(DEFAULT_ROOMS)){const count=Math.max(0,Number(rooms[key])||0);roomCount+=count;const amount=Math.round(Number(model[key])*100)*count;units+=amount;if(count)breakdown.push({key,count,amount});}
 const missingRooms=[];
 for(const room of normalizeCustomRooms(draft.customRooms)){roomCount+=room.count;if(!room.count)continue;if(room.price==='')missingRooms.push(room.name);const amount=Math.round(Number(room.price)*100)*room.count;units+=amount;breakdown.push({key:room.id,count:room.count,amount});}
 const floorCount=floorRoomCount(draft),floorRate=draft.floorRate||settings.floorRoomRate||'';
 const missingFloorRate=floorCount>0&&floorRate==='';
 if(missingRooms.length||missingFloorRate)return {amount:null,roomCount,breakdown,setup:0,factor:null,condition:1,reference:0,missingRooms,missingFloorRate};
 if(!roomCount&&!floorCount)return {amount:0,roomCount:0,breakdown,setup:0,factor:1,condition:1,reference:0};
 const setup=Math.round(Number(model.setup)*100);units+=setup;
 const reference=setup+Object.entries(DEFAULT_ROOMS).reduce((sum,[key,count])=>sum+Math.round(Number(model[key])*100)*count,0);
 const custom=settings.basePrices?.[draft.cleanType],hasCustom=custom!==''&&custom!==undefined&&custom!==null&&Number.isFinite(Number(custom))&&Number(custom)>=0;
 const factor=!roomCount||!isResidential(draft.cleanType)?1:hasCustom?(reference?Number(custom)*100/reference:0):model.multipliers[draft.cleanType]===''?null:Number(model.multipliers[draft.cleanType]);
 const condition=roomCount?Number(model.condition[draft.condition]||1):1;
 if(factor===null||!Number.isFinite(factor))return {amount:null,roomCount,breakdown,setup,factor:null,condition,reference};
 const step=Number(model.roundTo)*100;
 const floorAmount=Math.round(Number(floorRate)*100)*floorCount;
 const fullAmount=roomCount?Math.round(units*factor*condition/step)*step:setup;
 const amount=fullAmount+floorAmount;
 return {amount,roomCount,breakdown,setup,factor,condition,reference};
}
export function syncAutoPrice(draft,settings){
 if(draft.pricingMode!=='auto')return;
 const result=automaticBase(draft,settings);
 draft.basePrice=result.amount===null?'':String(Math.max(0,result.amount+(draft.adjustmentCents||0))/100);
}
