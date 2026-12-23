import {OFFICE_ROOMS} from './service-categories.mjs?v=25';

export const DEFAULT_ROOM_SHORTCUTS=['Office','Loft','Den','Extra living'];
export const DEFAULT_ROOM_PRICE_CHOICES=['20','30'];
export const ROOM_NAMES={bedrooms:'Bedrooms',bathrooms:'Bathrooms',halfBaths:'Half baths',kitchens:'Kitchens',living:'Living rooms',dining:'Dining rooms'};
const suggestedRooms=[
 {id:'room-preset-laundry',name:'Laundry room',price:'',visible:true},
 {id:'room-preset-foyer',name:'Foyer / entryway',price:'',visible:true},
 {id:'room-preset-office',name:'Office',price:'',visible:true}
];

export const roomNameKey=name=>name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export const roomPresetsFor = (draft,settings) => draft.cleanType==='office'?OFFICE_ROOMS:settings.roomCounters;

export function roomChoicePrice(value){
 if(!['string','number'].includes(typeof value)||!String(value).trim())return null;
 const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=1000000?String(Math.round((n+Number.EPSILON)*100)/100):null;
}
export function normalizeRoomShortcuts(raw){
 const values=Array.isArray(raw)?raw:DEFAULT_ROOM_SHORTCUTS,out=[],seen=new Set();
 for(const value of values){if(typeof value!=='string')continue;const name=value.normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,100),key=roomNameKey(name);if(!name||seen.has(key))continue;seen.add(key);out.push(name);}
 return out;
}
export function normalizeRoomPriceChoices(raw){
 return [...new Set((Array.isArray(raw)?raw:DEFAULT_ROOM_PRICE_CHOICES).map(roomChoicePrice).filter(value=>value!==null))].sort((a,b)=>Number(a)-Number(b));
}

export function normalizeRoomCounters(raw){
 const counters=[],ids=new Set(),names=new Set(Object.values(ROOM_NAMES).map(roomNameKey));
 const builtIns=Object.keys(ROOM_NAMES).map(id=>({id,visible:true}));
 const input=Array.isArray(raw)?raw:[...builtIns,...suggestedRooms];
 for(const item of [...input,...builtIns]){
  const id=item?.id;
  if(typeof id!=='string'||ids.has(id))continue;
  const visible=item.visible!==false;
  if(Object.hasOwn(ROOM_NAMES,id))counters.push({id,visible});
  else{
   if(!/^room-preset-[\w-]{1,80}$/.test(id)||typeof item.name!=='string')continue;
   const name=item.name.trim().slice(0,100),key=roomNameKey(name);
   if(!key||names.has(key))continue;
   names.add(key);
   counters.push({id,name,price:roomChoicePrice(item.price)??'',visible});
  }
  ids.add(id);
 }
 return counters;
}

// Update rooms still using an old default in the active walkthrough.
export function updateRoomDefaultPrices(rooms,previous,next){
 const previousPrices=new Map(previous.filter(preset=>preset.name).map(preset=>[preset.id,preset.price]));
 const changes=new Map();
 for(const preset of next){
  if(previousPrices.has(preset.id)&&previousPrices.get(preset.id)!==preset.price){
   changes.set(preset.id,preset.price);
  }
 }
 if(!changes.size)return rooms;
 let changed=false;
 const updated=rooms.map(room=>{
  if(room.usesDefault===false||!changes.has(room.id))return room;
  if(roomChoicePrice(room.price)!==roomChoicePrice(previousPrices.get(room.id)))return room;
  changed=true;
  return {...room,price:changes.get(room.id)};
 });
 return changed?updated:rooms;
}

// Use the existing room and rate when a walkthrough already contains a matching room.
export function walkthroughRoomCounters(draft,counters){
 const custom=draft.customRooms||[],matched=new Set(),result=[];
 const savedPresetIds=new Set(counters.filter(preset=>!Object.hasOwn(ROOM_NAMES,preset.id)).map(preset=>preset.id));
 for(const preset of counters){
  const id=preset.id;
  if(Object.hasOwn(ROOM_NAMES,id)){
   const count=draft.rooms[id];
   if(preset.visible||count||draft.floorRooms?.[id])result.push({id,name:id==='living'&&draft.combinedLiving?'Living / dining':ROOM_NAMES[id],count});
  }else{
   const saved=custom.find(room=>room.id===id)||custom.find(room=>!savedPresetIds.has(room.id)&&!matched.has(room.id)&&roomNameKey(room.name)===roomNameKey(preset.name));
   if(saved&&matched.has(saved.id))continue;
   if(saved)matched.add(saved.id);
   const room=saved||{id,name:preset.name,price:preset.price,count:0,usesDefault:true};
   if(preset.visible||room.count||draft.floorRooms?.[room.id])result.push(room);
  }
 }
 return [...result,...custom.filter(room=>!matched.has(room.id))];
}
