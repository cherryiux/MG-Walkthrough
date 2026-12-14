import {WINDOW_SERVICES} from './catalog.mjs?v=18';
import {quantity} from './pricing.mjs?v=18';

export function windowCountForService(draft,id){
 return quantity(draft.extras.reduce((total,item)=>total+(item.presetId===id?quantity(item.quantity):0),0));
}

export function suggestedWindowCount(draft){
 return windowCountForService(draft,'interiorWindows')||Math.max(...WINDOW_SERVICES.map(service=>windowCountForService(draft,service.id)));
}

export function validateWindowCountTargets(draft,ids){
 for(const service of WINDOW_SERVICES){
  if(ids.includes(service.id)&&draft.extras.filter(item=>item.presetId===service.id).length>1){
   throw new Error(service.name+' has multiple saved rates. Adjust those rows separately to preserve their prices.');
  }
 }
}

// Set a count, rather than adding it, so tapping Apply twice cannot double-charge.
export function setWindowCounts(draft,ids,count,defaultRates,uid){
 const services=WINDOW_SERVICES.filter(s=>ids.includes(s.id)),next=quantity(count);
 validateWindowCountTargets(draft,ids);
 for(const service of services){let extra=draft.extras.find(x=>x.presetId===service.id);
  if(extra&&next===0){draft.windowRates[service.id]=extra.price;draft.extras=draft.extras.filter(x=>x.id!==extra.id);}
  else if(extra)extra.quantity=next;
  else if(next)draft.extras.push({id:uid(),name:service.name,presetId:service.id,condition:'',quantity:next,price:Object.hasOwn(draft.windowRates,service.id)?draft.windowRates[service.id]:defaultRates[service.id]});
 }
}
