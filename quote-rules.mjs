import {normalizeRoomPricing} from './estimator.mjs?v=30';
import {BUSINESS_PRICING,CLEANING_TYPES,isResidential} from './service-categories.mjs?v=30';
export {CLEANING_TYPES};

export const PRICING_METHODS = {room:'By room', hourly:'Hourly', area:'By square foot'};
export const FREQUENCIES = {once:{label:'One time',percent:0},four:{label:'Every 4 weeks',percent:5},two:{label:'Every 2 weeks',percent:10},weekly:{label:'Every week',percent:15}};
const OFFICE_VISITS = {four:0.25,two:0.5,weekly:1,weekly2:2,weekly3:3,weekly4:4,weekly5:5,weekly6:6,weekly7:7};
const OFFICE_FREQUENCIES = {
  ...FREQUENCIES,
  weekly:{label:'Once a week',percent:0},
  ...Object.fromEntries([2,3,4,5,6,7].map(visits=>['weekly'+visits,{label:visits+' times a week',percent:0}]))
};
export const frequencyOptions = type => type==='office'?OFFICE_FREQUENCIES:FREQUENCIES;
export const MONTHLY_ESTIMATE_NOTE = 'Average month based on 52 weeks per year at the same price per visit.';

export function commercialMonthlyTotal(draft, visitTotal) {
  if(draft.cleanType!=='office'||draft.windowsOnly||!Object.hasOwn(OFFICE_VISITS,draft.frequency))return null;
  return Math.round(visitTotal*OFFICE_VISITS[draft.frequency]*52/12);
}
export const VISIBILITY = {scope:'Services and total',total:'Total only',itemized:'Itemized prices'};

export function numericField(value,max,decimals=2) {
  if (!['string','number'].includes(typeof value) || !String(value).trim()) return '';
  const amount = Number(value), scale = 10 ** decimals;
  return Number.isFinite(amount) && amount >= 0 && amount <= max ? String(Math.round((amount + Number.EPSILON) * scale) / scale) : '';
}

export function normalizeQuoteRules(raw) {
  const types = Object.keys(CLEANING_TYPES);
  const perType = read => Object.fromEntries(types.map(type => [type,read(type)]));
  return {
    method: Object.hasOwn(PRICING_METHODS,raw?.method) ? raw.method : 'room',
    roomPricing: normalizeRoomPricing(raw?.roomPricing),
    floorRoomRate: numericField(raw?.floorRoomRate,1000000),
    basePrices: perType(type => numericField(raw?.basePrices?.[type],1000000)),
    hourlyRates: perType(type => numericField(raw?.hourlyRates?.[type],1000000)),
    areaRates: perType(type => numericField(raw?.areaRates?.[type],1000000,4)),
    minimum: numericField(raw?.minimum,1000000),
    minimums: perType(type => numericField(raw?.minimums?.[type],1000000)),
    recurring: perType(type => {
      const rule = raw?.recurring?.[type];
      const discounts = Object.fromEntries(Object.entries(frequencyOptions(type)).slice(1).map(([key,frequency]) => {
        const value = numericField(rule?.discounts?.[key],100);
        return [key,value === '' ? (isResidential(type)?frequency.percent:0) : Number(value)];
      }));
      return {enabled:type!=='turnover'&&rule?.enabled !== false,discounts};
    })
  };
}

export function businessPricingSettings(raw) {
  return Object.fromEntries(Object.entries(BUSINESS_PRICING).map(([type,defaults])=>{
    const source=raw?.[type]||{};
    const read=(key,decimals)=>numericField(source[key]??defaults[key],1000000,decimals);
    const method=Object.hasOwn(PRICING_METHODS,source.method)&&!(type==='office'&&source.method==='room')?source.method:defaults.method;
    const rates=defaults.roomPricing&&normalizeRoomPricing({...defaults.roomPricing,...source.roomPricing});
    return [type,{method,hourlyRate:read('hourlyRate'),areaRate:read('areaRate',4),minimum:read('minimum'),...(rates?{roomPricing:rates}:{})}];
  }));
}

export function documentOptions(raw) {
  return {
    visibility:Object.hasOwn(VISIBILITY,raw?.visibility) ? raw.visibility : 'scope',
    includeChecklist:raw?.includeChecklist !== false,
    showPaymentInstructions:raw?.showPaymentInstructions === true,
    offerExtras:raw?.offerExtras === true,
    optionalExtraExclusions:Array.isArray(raw?.optionalExtraExclusions)
      ? [...new Set(raw.optionalExtraExclusions.filter(id=>typeof id==='string'&&/^[\w-]{1,86}$/.test(id)))]
      : ['largePet','bedMaking']
  };
}

export function invoiceOptions(raw) {
  return {showDetails:raw?.showDetails === true,showPaymentInstructions:raw?.showPaymentInstructions !== false};
}

export function discountPercent(draft, frequency = draft.frequency) {
  const options=frequencyOptions(draft.cleanType);
  if (draft.windowsOnly || draft.cleanType==='turnover' || frequency === 'once' || !Object.hasOwn(options,frequency)) return 0;
  const rule = draft.quoteRules?.recurring?.[draft.cleanType];
  if (rule?.enabled === false) return 0;
  return rule?.discounts?.[frequency] ?? (isResidential(draft.cleanType)?options[frequency].percent:0);
}

export function availableFrequencies(draft) {
  return draft.windowsOnly || draft.cleanType==='turnover' || draft.quoteRules?.recurring?.[draft.cleanType]?.enabled === false ? ['once'] : Object.keys(frequencyOptions(draft.cleanType));
}

export const frequencyLabel = draft => draft.cleanType==='turnover'?'Per turnover':
  frequencyOptions(draft.cleanType)[draft.frequency]?.label||FREQUENCIES.once.label;

// Existing drafts adopt their previous room formula on first load. New
// walkthroughs get their own copy of the current settings.
export function captureQuoteRules(settings, legacy = false, type = 'standard') {
  const defaults=legacy?{}:settings.quoteDefaults;
  if(isResidential(type))return normalizeQuoteRules({
    ...defaults,
    roomPricing:settings.roomPricing,
    basePrices:settings.basePrices
  });
  const service=businessPricingSettings(settings.businessPricing)[type];
  return normalizeQuoteRules({
    method:service.method,
    roomPricing:{...service.roomPricing,condition:settings.roomPricing.condition},
    hourlyRates:{[type]:service.hourlyRate},
    areaRates:{[type]:service.areaRate},
    minimum:service.minimum,
    recurring:defaults?.recurring,
    floorRoomRate:settings.quoteDefaults?.floorRoomRate
  });
}
