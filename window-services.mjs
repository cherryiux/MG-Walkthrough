import {WINDOW_SERVICES} from './catalog.mjs?v=13';
import {quantity} from './pricing.mjs?v=13';

// Set a count, rather than adding it, so tapping Apply twice cannot double-charge.
export function setWindowCounts(draft,ids,count,defaultRates,uid){
 const services=WINDOW_SERVICES.filter(s=>ids.includes(s.id)),next=quantity(count);
 for(const service of services)if(draft.extras.filter(x=>x.presetId===service.id).length>1)throw new Error(service.name+' has multiple saved rates. Adjust those rows separately to preserve their prices.');
 for(const service of services){let extra=draft.extras.find(x=>x.presetId===service.id);
  if(extra&&next===0){draft.windowRates[service.id]=extra.price;draft.extras=draft.extras.filter(x=>x.id!==extra.id);}
  else if(extra)extra.quantity=next;
  else if(next)draft.extras.push({id:uid(),name:service.name,presetId:service.id,condition:'',quantity:next,price:Object.hasOwn(draft.windowRates,service.id)?draft.windowRates[service.id]:defaultRates[service.id]});
 }
}
