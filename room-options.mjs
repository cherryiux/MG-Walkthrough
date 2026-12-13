export const DEFAULT_ROOM_SHORTCUTS=['Office','Loft','Den','Extra living'];
export const DEFAULT_ROOM_PRICE_CHOICES=['20','30'];

export function roomChoicePrice(value){
 if(!['string','number'].includes(typeof value)||!String(value).trim())return null;
 const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=1000000?String(Math.round((n+Number.EPSILON)*100)/100):null;
}
export function normalizeRoomShortcuts(raw){
 const values=Array.isArray(raw)?raw:DEFAULT_ROOM_SHORTCUTS,out=[],seen=new Set();
 for(const value of values){if(typeof value!=='string')continue;const name=value.normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,100),key=name.toLocaleLowerCase();if(!name||seen.has(key))continue;seen.add(key);out.push(name);}
 return out;
}
export function normalizeRoomPriceChoices(raw){
 return [...new Set((Array.isArray(raw)?raw:DEFAULT_ROOM_PRICE_CHOICES).map(roomChoicePrice).filter(value=>value!==null))];
}
