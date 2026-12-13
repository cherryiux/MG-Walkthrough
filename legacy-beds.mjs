import {quantity,normalizeBedPolicy} from './pricing.mjs?v=13';

// Convert working copies only. Historical documents and saved agreements retain
// their original bed counters, terms, and calculations.
export function moveBedChargeToExtras(draft,uid){
 if(!quantity(draft.beds))return false;
 if(draft.bedPolicy){const policy=normalizeBedPolicy(draft.bedPolicy),count=Math.max(0,quantity(draft.beds)-policy.included);
  if(count)draft.extras.push({id:uid(),name:'Additional bed making & linen changes',presetId:'bedMaking',condition:'',quantity:count,price:policy.extraPrice});
 }
 draft.beds=0;return true;
}
