import {SERVICE_CHECKLISTS} from './service-checklists.mjs?v=18';
export {SERVICE_CHECKLISTS};
export const EXTRA_PRESETS=[
 {id:'fridge',name:'Inside fridge',unit:'per fridge',icon:'▤'},
 {id:'oven',name:'Inside oven',unit:'per oven',icon:'▣'},
 {id:'dishes',name:'Dishes',unit:'per job',icon:'◉'},
 {id:'interiorWindows',name:'Interior windows',unit:'per window',icon:'▥'},
 {id:'exteriorWindows',name:'Exterior windows',unit:'per window',icon:'▦'},
 {id:'windowSills',name:'Window sills / seals',unit:'per window',icon:'▱'},
 {id:'smallPet',name:'Small pet fee',unit:'per job',icon:'♧'},
 {id:'largePet',name:'Large pet fee',unit:'per job',icon:'♧'},
 {id:'cabinets',name:'Inside cabinets',unit:'per job',icon:'▧'},
 {id:'baseboards',name:'Baseboards',unit:'per job',icon:'⌑'},
 {id:'walls',name:'Walls',unit:'per job',icon:'▨'},
 {id:'declutter',name:'Decluttering',unit:'per job',icon:'◇'},
 {id:'bedMaking',name:'Bed making / linen changes',unit:'per bed',icon:'▰'}
];
export const WINDOW_SERVICES=[
 {id:'interiorWindows',name:'Interior glass'},
 {id:'exteriorWindows',name:'Exterior glass'},
 {id:'windowSills',name:'Sills / seals / tracks'}
];
export const isWindowExtra=extra=>WINDOW_SERVICES.some(service=>service.id===extra.presetId);
export const isDishesName=name=>/^dishes$/i.test(name.trim());
const shared={
 'All rooms':['Dust accessible surfaces','Remove reachable cobwebs','Vacuum and mop suitable floors','Empty small waste bins'],
 'Kitchen':['Clean counters and backsplash','Clean sink and faucet','Wipe appliance exteriors','Clean stovetop'],
 'Bathrooms':['Clean toilet, sink and fixtures','Clean shower and bathtub surfaces','Clean mirrors','Clean bathroom floors'],
 'Bedrooms':['Dust reachable furniture','Tidy exposed surfaces as agreed','Vacuum or mop floors'],
 'Living / dining':['Dust tables and accessible shelves','Clean reachable high-touch surfaces','Vacuum or mop floors'],
 'Entry / hallways':['Dust accessible surfaces','Clean floors and reachable railings']
};
export function legacyStarterChecklist(type){
 const groups=JSON.parse(JSON.stringify(shared));
 if(['deep','move','construction'].includes(type)){
  groups['All rooms'].push('Detail reachable trim, doors and switches');
  groups.Kitchen.push('Detail accessible grease and buildup');
  groups.Bathrooms.push('Detail accessible buildup on fixtures and tile');
 }
 if(type==='move')groups['Empty-home details']=['Clean accessible empty closets and shelves','Detail edges and corners in cleared rooms'];
 if(type==='construction')groups['After-construction details']=['Remove accessible settled construction dust','Repeat suitable floor cleaning for residual dust','Confirm surface protection and special cleanup before work'];
 groups['Not included unless added']=['Appliance and cabinet interiors','Interior and exterior window cleaning','Full wall washing, baseboard washing and decluttering','Pet-related additional work','Hazardous waste, mold, pest waste or high-access work'];
 return Object.entries(groups).map(([title,items])=>({title,items}));
}
export function checklistText(groups){return groups.map(g=>'['+g.title+']\n'+g.items.map(item=>'• '+item).join('\n')).join('\n\n');}
export function starterChecklist(type){return JSON.parse(JSON.stringify((SERVICE_CHECKLISTS[type]||SERVICE_CHECKLISTS.standard).groups));}
export function defaultChecklistText(type){const data=SERVICE_CHECKLISTS[type]||SERVICE_CHECKLISTS.standard;return checklistText([{title:'Summary',items:[data.summary]},...data.groups]);}
export function normalizeCustomExtras(raw){
 const seen=new Set(),presets=[];
 for(const item of Array.isArray(raw)?raw:[]){
  if(!item||typeof item.id!=='string'||!/^extra-[\w-]{1,80}$/.test(item.id)||seen.has(item.id)||typeof item.name!=='string'||!item.name.trim())continue;
  seen.add(item.id);
  presets.push({id:item.id,name:item.name.trim().slice(0,100),unit:'per item',icon:'+'});
 }
 return presets;
}
export function extraCatalog(settings){return [...EXTRA_PRESETS,...normalizeCustomExtras(settings?.customExtras)];}
export function normalizeExtraOrder(value,customExtras=[]){
 const known=extraCatalog({customExtras}).map(p=>p.id);
 return [...new Set([...(Array.isArray(value)?value.filter(id=>known.includes(id)):[]),...known])];
}
export function orderedExtras(settings){
 const catalog=extraCatalog(settings);
 return normalizeExtraOrder(settings.extraOrder,settings.customExtras).map(id=>catalog.find(p=>p.id===id));
}
export function parseChecklist(text){
 const groups=[];let current=null;
 for(const raw of String(text||'').split(/\r?\n/)){const line=raw.trim();if(!line)continue;const heading=line.match(/^\[([^\]]+)\]$/);if(heading){current={title:heading[1],items:[]};groups.push(current);}else{if(!current){current={title:'Agreed services',items:[]};groups.push(current);}current.items.push(line.replace(/^[•*-]\s*/,''));}}
 return groups.filter(g=>g.items.length);
}

// Published provider examples, not a statistical average or a live ZIP pricing feed.
// Reviewed 2026-12-12. Keep provider scopes and home sizes attached to each price.
export const MARKET={zip:'93612',area:'Clovis / Fresno, CA',checked:'2026-12-12',bands:[
 {id:'small',label:'1–2 bedrooms · under 1,200 sq ft',standard:[175,207],deep:[235,330],move:[325,370]},
 {id:'medium',label:'3 bed / 2 bath · 1,200–1,799 sq ft',standard:[234,239],deep:[365,395],move:[420,450]},
 {id:'large',label:'4 bed / 2.5 bath · 1,800–2,399 sq ft',standard:[284,300],deep:[450,485],move:[525,555]},
 {id:'xl',label:'4–5 bedrooms · 2,400–3,200+ sq ft',standard:[324,380],deep:[530,600],move:[600,690]}
],sources:[
 {name:'New Star Cleaning',url:'https://newstarcleaning.com/pricing',detail:'Published one-time ranges for standard-condition homes; extras and recurring discounts excluded.'},
 {name:'Scrubhub Cleaning',url:'https://scrubhubcleaning.co/blog/house-cleaning-cost-fresno/',detail:'Published guide: standard $175 for 1 bed / 1 bath up to about $415 for 4 bed / 3 bath; deep about $420 for 3 bed / 2 bath.'}
]};
