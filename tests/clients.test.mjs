import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,calculate,makeDocument,normalizeSettings} from '../pricing.mjs';
import {normalizeOffice,saveClient,loadClient,clientMatches} from '../clients.mjs';
import {EXTRA_PRESETS,starterChecklist,checklistText,parseChecklist} from '../catalog.mjs';
test('client load restores agreed terms while clearing visit-specific invoice details',()=>{
 const d={...fresh(),client:'Megan',address:'Example house',basePrice:'200',frequency:'two',notes:'Skip office',privateNotes:'Private',scopeText:'Agreed scope',serviceDate:'2026-12-18',invoiceNumber:'OLD-1',extras:[{id:'f',presetId:'fridge',name:'Inside fridge',price:'60',quantity:1,condition:'average'}]};
 const profiles=saveClient([],d,'client-1');d.basePrice='999';const loaded=loadClient(profiles[0]);assert.equal(loaded.basePrice,'200');assert.equal(calculate(loaded).total,24000);assert.equal(loaded.clientId,'client-1');assert.equal(loaded.invoiceNumber,'');assert.equal(loaded.serviceDate,'');assert.equal(loaded.privateNotes,'Private');assert.equal(loaded.scopeText,'Agreed scope');
});
test('existing documents seed client profiles once and profiles survive settings and backup round trips',()=>{
 const d={...fresh(),client:'Megan',address:'House A',basePrice:'200'},s=normalizeSettings(),doc=makeDocument(d,s,'estimate','EST-1','one');
 const office=normalizeOffice({records:[doc],settings:s});assert.equal(office.clients.length,1);assert.equal(office.clients[0].agreement.address,'House A');
 const restored=normalizeOffice(JSON.parse(JSON.stringify({...office,settings:{...s,oven:'45',extraPrices:{...s.extraPrices,oven:'45'}}})));assert.equal(restored.clients.length,1);assert.equal(restored.settings.oven,'45');assert.equal(normalizeOffice({...office,clients:[]}).clients.length,0);
});
test('same-name clients at different addresses remain distinct and can be searched by address',()=>{
 let profiles=saveClient([],{...fresh(),client:'Megan',address:'House A'},'a');profiles=saveClient(profiles,{...fresh(),client:'Megan',address:'House B'},'b');assert.equal(profiles.length,2);assert.equal(clientMatches(profiles,'house b')[0].id,'b');
});
test('new preset defaults migrate legacy oven pricing and remain separate from job overrides',()=>{
 const s=normalizeSettings({oven:'45',extraPrices:{interiorWindows:'8',largePet:'25'}});assert.equal(s.extraPrices.oven,'45');assert.equal(s.extraPrices.interiorWindows,'8');assert.equal(s.extraPrices.largePet,'25');assert.equal(s.fridge.average,'60');assert.ok(EXTRA_PRESETS.some(p=>p.id==='smallPet'));assert.ok(EXTRA_PRESETS.some(p=>p.id==='largePet'));
});
test('grouped checklists round-trip and preserve old free-text agreed scope',()=>{
 const groups=starterChecklist('standard');assert.deepEqual(parseChecklist(checklistText(groups)),groups);assert.equal(parseChecklist('Keep the old scope\nSkip the office')[0].items[1],'Skip the office');assert.ok(starterChecklist('move').length>groups.length);
});
