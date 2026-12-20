export const SERVICE_CATEGORIES = {
  residential: {label:'Residential', types:{standard:'Standard cleaning',deep:'Deep cleaning',move:'Move-in / move-out',construction:'Post-construction'}},
  commercial: {label:'Commercial', types:{office:'Commercial office cleaning'}},
  rental: {label:'Rental turnover', types:{turnover:'Short-term rental turnover'}}
};

export const CLEANING_TYPES = Object.assign({}, ...Object.values(SERVICE_CATEGORIES).map(category=>category.types));
export const categoryFor = type => type==='office'?'commercial':type==='turnover'?'rental':'residential';
export const isResidential = type => categoryFor(type)==='residential';

const officeAreas = ['Office suites','Open office areas','Restrooms','Breakrooms','Reception / lobby','Conference rooms','Hallways'];
export const OFFICE_ROOMS = officeAreas.map((name,index)=>({
  id:'room-preset-commercial-'+index,name,price:'',visible:true
}));

export const RENTAL_LINEN_POLICY = 'The host supplies clean sheets and towels at the property. We change the linens and set used items aside in the agreed spot. Washing, drying, and off-site laundry are outside the turnover scope.';

const checklist = (summary, groups) => ({
  summary,groups:Object.entries(groups).map(([title,items])=>({title,items}))
});
export const ORIGINAL_BUSINESS_CHECKLISTS = {
  office:checklist('Routine cleaning for offices, banks, and similar workplaces during the agreed access window.',{
    'All areas':['Empty trash and recycling into the designated collection point.','Dust accessible surfaces, vacuum carpet, and damp mop hard floors.','Clean agreed high-touch surfaces such as handles and switches.'],
    'Office suites':['Wipe clear desks and shared surfaces. Leave paperwork and equipment in place.'],
    'Open office areas':['Wipe clear shared surfaces and clean floors around workstations.'],
    'Restrooms':['Clean toilets, sinks, fixtures, mirrors, and floors. Refill dispensers from client-provided stock as agreed.'],
    'Breakrooms':['Wipe counters, sinks, tables, and appliance exteriors.'],
    'Reception / lobby':['Clean entry mats and remove fingerprints from the inside of entry doors.'],
    'Conference rooms':['Wipe clear tables and straighten chairs.'],
    'Hallways':['Clean floors and accessible handrails.']
  }),
  turnover:checklist('Clean and reset the agreed areas between stays using clean linens and restock supplies provided by the host.',{
    'All areas':['Remove trash, dust reachable surfaces, and vacuum or mop floors.','Report damage, items left behind, and low supplies to the host.','Do a final guest-ready walkthrough and lock up as agreed.'],
    'Bedrooms':['Remake used beds with clean sheets provided by the host and set used linens aside.'],
    'Bathrooms':['Clean the toilet, sink, shower or tub, mirror, and floor. Set out clean host-provided towels and refill agreed supplies.'],
    'Kitchens':['Clean the counters, sink, stovetop, and appliance exteriors. Check the fridge for leftover food and follow the host’s disposal instructions.','Put clean dishes away and refill agreed supplies from the host’s stock.'],
    'Living / dining':['Wipe tables, reset seating and cushions, and put guest amenities back in place.']
  })
};

const reviewedTasks = {
 office:{
  'All areas':['Replace bin liners from client-provided stock as agreed.'],
  'Separately quoted work':['Full window washing, appliance interiors, carpet extraction, and floor stripping or waxing are outside routine service.']
 },
 turnover:{
  'All areas':['Wipe high-touch surfaces such as handles, light switches, and remotes.','Take condition or completion photos when agreed with the host.'],
  'Separately quoted work':['Dishwashing, heavy post-stay cleanup, appliance interiors, and purchasing supplies can be quoted separately.']
 }
};

export const BUSINESS_CHECKLISTS = Object.fromEntries(Object.entries(ORIGINAL_BUSINESS_CHECKLISTS).map(([type,original])=>{
 const groups=Object.fromEntries(original.groups.map(({title,items})=>[title,items]));
 if(type==='office'){
  groups.Breakrooms=['Clean counters, sinks, tables, and appliance exteriors, including the microwave.'];
  groups['Reception / lobby']=['Clean entry mats and spot-clean agreed interior entry glass and doors.'];
 }
 for(const [title,items] of Object.entries(reviewedTasks[type]))groups[title]=[...(groups[title]||[]),...items];
 return [type,checklist(original.summary,groups)];
}));

export const BUSINESS_PRICING = {
  office:{method:'area',hourlyRate:'',areaRate:'0.08',minimum:''},
  turnover:{method:'room',hourlyRate:'',areaRate:'',minimum:'',
    roomPricing:{setup:'60',bedrooms:'25',bathrooms:'30',halfBaths:'15',kitchens:'35',living:'20',dining:'15'}}
};

export const BUSINESS_MARKET = {
  office:{
    examples:[
      {price:'$0.07–$0.09 / sq ft per visit',name:'Scrubhub Cleaning',url:'https://scrubhubcleaning.co/blog/office-cleaning-cost-fresno/',detail:'Their published range works out to $105–$135 per visit for 1,500 cleanable sq ft, or $910–$1,170 in an average month at twice a week.'},
      {price:'$0.14–$0.22 / sq ft per month',name:'Sage Commercial Cleaning',url:'https://sagecommercialcleaning.com/service-areas/fresno/',detail:'Monthly benchmark for a five-night program. Compare it with quotes for the same scope and schedule.'}
    ],
    guidance:'Start with cleanable square footage. Walk the restrooms, breakroom, entrances, and floors, then estimate labor, supplies, travel, and access time. The average month uses price per visit × visits per week × 52 ÷ 12.'
  },
  turnover:{
    examples:[
      {price:'From $85 / studio turnover',name:'Scrubhub Cleaning',url:'https://scrubhubcleaning.co/services/airbnb-cleaning/',detail:'Studio starting price. Larger homes, linen handling, and restocking affect the rate.'},
      {price:'From $180 / turnover',name:'Modern Maids Cleaning',url:'https://modernmaidscleaning.com/cleaning/airbnb-vacation-rental-cleaning',detail:'Advertised package includes a linen change, restocking, staging, and completion photos.'},
      {price:'$250 / turnover',name:'Femme Fresh Cleaners',url:'https://book.fieldvibe.com/femme-fresh-cleaners',detail:'Listed package includes linen changes, restocking, and a digital inspection report.'}
    ],
    guidance:'Count bedrooms and baths, confirm how many beds need fresh linens, check the checkout-to-check-in window, and confirm what to restock. Ask the host to keep a spare clean set for each bed. Quote extra time for a heavy reset.'
  }
};
