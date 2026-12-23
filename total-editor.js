import {calculate,cents,money,priceFromTotal} from './pricing.mjs?v=25';
import {automaticBase} from './estimator.mjs?v=25';

export function setMainCleaningPrice(draft,value,automaticAmount){
 draft.basePrice=value;
 const entered=cents(value);
 if(draft.pricingMode!=='auto'||entered===null)return;
 const adjustment=automaticAmount===null?null:entered-automaticAmount;
 if(adjustment===null||Math.abs(adjustment)>cents(1000000)){
  draft.pricingMode='manual';
  draft.adjustmentCents=0;
 }else draft.adjustmentCents=adjustment;
}

export function initTotalEditor({draft,settings,priceInput,mutate}){
 const $=id=>document.getElementById(id);
 $('dialogs').insertAdjacentHTML('beforeend',`<dialog id="totalEditor" class="wide-dialog" aria-labelledby="totalEditorTitle">
  <div class="dialog-heading"><h2 id="totalEditorTitle">Edit visit total</h2><button type="button" class="close" data-close aria-label="Cancel total edit">×</button></div>
  <form id="totalEditorForm"><div class="dialog-body">
   <label for="targetTotal">Total per visit</label>${priceInput('id="targetTotal" required aria-describedby="totalEditStatus"','','Enter total','0.01','90071992547409')}
   <p class="hint">The app adjusts Main cleaning using the current discount, extras, and minimum.</p>
   <p id="totalEditStatus" role="status"></p>
  </div><div class="dialog-footer"><button type="submit" class="btn">Apply total</button></div></form>
 </dialog>`);
 const dialog=$('totalEditor'),input=$('targetTotal'),status=$('totalEditStatus'),form=$('totalEditorForm');
 const parseTarget=()=>{
  const value=Number(input.value);
  return input.value!==''&&input.validity.valid&&Number.isSafeInteger(Math.round(value*100))?Math.round(value*100):null;
 };
 function resolve(){
  const d=draft(),target=parseTarget();
  if(target===null)throw new Error('Enter a valid total.');
  const automatic=automaticBase(d,settings()).amount;
  return {price:priceFromTotal(d,target,{manual:automatic===null}),automatic};
 }
 function preview(){
  try{
   const {price}=resolve();
   const base=money(cents(price?.basePrice??draft().basePrice)??0);
   status.textContent=`Main cleaning ${base}.`+(price&&price.roundingMode!==draft().roundingMode?' This visit will use exact rounding.':'');
   return true;
  }catch(error){status.textContent=error.message;return false;}
 }
 input.addEventListener('input',preview);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!preview())return;
  const {price,automatic}=resolve();
  if(price)mutate(()=>{
   setMainCleaningPrice(draft(),price.basePrice,automatic);
   draft().roundingMode=price.roundingMode;
  });
  dialog.close();
 });
 return {open(){
  input.value=(calculate(draft()).total/100).toFixed(2);
  preview();dialog.showModal();input.select();
 }};
}
