import {normalizeRoomPricing} from './estimator.mjs?v=18';

export const PRICING_METHODS = {room:'By room', hourly:'Hourly', area:'By square foot'};
export const CLEANING_TYPES = {standard:'Standard cleaning',deep:'Deep cleaning',move:'Move-in / move-out',construction:'Post-construction'};
export const FREQUENCIES = {once:{label:'One time',percent:0},four:{label:'Every 4 weeks',percent:5},two:{label:'Every 2 weeks',percent:10},weekly:{label:'Every week',percent:15}};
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
      const discounts = Object.fromEntries(Object.entries(FREQUENCIES).slice(1).map(([key,frequency]) => {
        const value = numericField(rule?.discounts?.[key],100);
        return [key,value === '' ? frequency.percent : Number(value)];
      }));
      return {enabled:rule?.enabled !== false,discounts};
    })
  };
}

export function documentOptions(raw) {
  return {
    visibility:Object.hasOwn(VISIBILITY,raw?.visibility) ? raw.visibility : 'scope',
    includeChecklist:raw?.includeChecklist !== false,
    offerExtras:raw?.offerExtras === true,
    optionalExtraExclusions:Array.isArray(raw?.optionalExtraExclusions)
      ? [...new Set(raw.optionalExtraExclusions.filter(id=>typeof id==='string'&&/^[\w-]{1,86}$/.test(id)))]
      : ['largePet','bedMaking']
  };
}

export function discountPercent(draft, frequency = draft.frequency) {
  if (draft.windowsOnly || frequency === 'once' || !Object.hasOwn(FREQUENCIES,frequency)) return 0;
  const rule = draft.quoteRules?.recurring?.[draft.cleanType];
  if (rule?.enabled === false) return 0;
  return rule?.discounts[frequency] ?? FREQUENCIES[frequency].percent;
}

export function availableFrequencies(draft) {
  return draft.windowsOnly || draft.quoteRules?.recurring?.[draft.cleanType]?.enabled === false ? ['once'] : Object.keys(FREQUENCIES);
}

// Existing drafts adopt their previous room formula on first load. New
// walkthroughs get their own copy of the current settings.
export function captureQuoteRules(settings, legacy = false) {
  return normalizeQuoteRules({
    ...(legacy ? {} : settings.quoteDefaults),
    roomPricing:settings.roomPricing,
    basePrices:settings.basePrices
  });
}
