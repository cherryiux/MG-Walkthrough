import {TYPES,money,bedPolicyText} from './pricing.mjs?v=17';
import {parseChecklist} from './catalog.mjs?v=17';
import {customerDocumentModel,OPTIONAL_EXTRAS_NOTE} from './customer-documents.mjs?v=17';

let fonts=null,loading=null;
const pdfUrls=new WeakMap();
function base64(buffer){const bytes=new Uint8Array(buffer);let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(binary);}
export function preparePdf(){
 if(fonts)return Promise.resolve();
 if(!loading)loading=Promise.all(['Regular','Bold'].map(async weight=>{const response=await fetch(new URL(`./vendor/Lato-${weight}.ttf`,import.meta.url));if(!response.ok)throw new Error('PDF fonts could not be loaded. Reconnect and retry.');return base64(await response.arrayBuffer());})).then(values=>{if(!globalThis.jspdf?.jsPDF)throw new Error('The PDF tool did not load. Refresh the app and retry.');fonts=values;}).catch(error=>{loading=null;throw error;});
 return loading;
}
export function readyPdfButtons(root=document){
 const buttons=[...root.querySelectorAll('[data-pdf]')];buttons.forEach(b=>b.disabled=true);
 return preparePdf().then(()=>{buttons.forEach(b=>{b.disabled=false;b.removeAttribute('title');});}).catch(error=>{buttons.forEach(b=>{b.disabled=false;b.title=error.message;});});
}
function writer(business,title,number=''){
 if(!fonts)throw new Error('PDF preparation is still finishing. Try again in a moment.');
 const doc=new globalThis.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 doc.addFileToVFS('Lato-Regular.ttf',fonts[0]);doc.addFont('Lato-Regular.ttf','Lato','normal');doc.addFileToVFS('Lato-Bold.ttf',fonts[1]);doc.addFont('Lato-Bold.ttf','Lato','bold');
 doc.setProperties({title:title+(number?' '+number:''),author:business.businessName||'MG Cleaners',creator:'MG Cleaners'});
 const height=297,left=20,right=190,ink=[16,44,29],muted=[100,114,103];let y=22,activeSection='';
 function style(size=10,bold=false,color=ink){doc.setFont('Lato',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);}
 function header(continued=false){
  style(continued?11:18,true);const name=doc.splitTextToSize(business.businessName||'MG Cleaners',continued?125:105);doc.text(name,left,continued?19:23);let bottom=(continued?19:23)+(name.length-1)*(continued?5:7);
  style(9,true);doc.text(title.toUpperCase(),right,19,{align:'right'});
  if(number){style(8);const lines=doc.splitTextToSize(number,57);doc.text(lines,right,24,{align:'right'});bottom=Math.max(bottom,24+(lines.length-1)*4);}
  if(!continued&&business.contact){style(9,false,muted);const lines=doc.splitTextToSize(business.contact,170);doc.text(lines,left,bottom+7);bottom+=7+(lines.length-1)*4.5;}
  doc.setDrawColor(176,140,81);doc.setLineWidth(.35);doc.line(left,bottom+6,right,bottom+6);y=bottom+15;
 }
 function ensure(space,repeat=true){if(y+space>height-24){doc.addPage();header(true);if(repeat&&activeSection){style(11,true);const lines=doc.splitTextToSize(activeSection+' (continued)',170);doc.text(lines,left,y);y+=lines.length*5.3+3;}}}
 function paragraph(text,{size=10,bold=false,color=ink,indent=0,gap=3}={}){
  if(!text)return;style(size,bold,color);const lines=doc.splitTextToSize(String(text),170-indent),lineHeight=size*.48;
  for(const line of lines){ensure(lineHeight);style(size,bold,color);doc.text(line,left+indent,y);y+=lineHeight;}y+=gap;
 }
 function section(title){ensure(16,false);activeSection=title;y+=3;paragraph(title,{size:11,bold:true,gap:3});}
 function bullet(text){style(10);const lines=doc.splitTextToSize(String(text),165);ensure(Math.min(lines.length*4.6+1,35));for(let i=0;i<lines.length;i++){ensure(4.6);style(10);if(i===0)doc.text('-',left,y);doc.text(lines[i],left+5,y);y+=4.6;}y+=.8;}
 function total(label,amount){ensure(26);y+=3;doc.setFillColor(241,245,238);doc.roundedRect(left,y-3,170,19,2,2,'F');style(11,true);doc.text(label,left+6,y+8);style(16,true);doc.text(money(amount),right-6,y+8,{align:'right'});y+=25;}
 function finish(filename){const count=doc.getNumberOfPages();for(let page=1;page<=count;page++){doc.setPage(page);doc.setDrawColor(225,231,221);doc.line(left,height-18,right,height-18);style(8,false,muted);doc.text('MG Cleaners · '+title,left,height-12);doc.text(`${page} / ${count}`,right,height-12,{align:'right'});}return new File([doc.output('arraybuffer')],filename,{type:'application/pdf'});}
 header();return {paragraph,section,bullet,total,finish};
}
const filename=value=>(String(value).normalize('NFKD').replace(/[^a-z0-9_-]+/gi,'_').replace(/^_+|_+$/g,'').slice(0,100)||'MG_Cleaners');
export function checklistPdf({settings,type,title=TYPES[type]||TYPES.standard,text,bedPolicy}){
 const w=writer(settings,'Service checklist');
 w.paragraph(title,{size:18,bold:true,gap:5});
 if(['standard','deep'].includes(type)&&bedPolicy)w.paragraph(bedPolicyText(bedPolicy),{size:10,gap:5});
 for(const group of parseChecklist(text)){if(group.title.toLowerCase()==='summary'){w.paragraph(group.items.join(' '),{size:11,gap:5});continue;}w.section(group.title);group.items.forEach(w.bullet);}
 return w.finish(filename(settings.businessName||'MG_Cleaners')+'_'+filename(title)+'_Checklist.pdf');
}
export function documentPdf(document){
 const m=customerDocumentModel(document),w=writer({businessName:m.businessName,contact:m.contact},m.title,m.number);
 w.paragraph('PREPARED FOR',{size:8,bold:true});w.paragraph(m.client,{size:13,bold:true});w.paragraph([m.address,m.phone].filter(Boolean).join('\n'),{size:10});
 w.paragraph(['Issued '+m.issued,m.serviceDate?'Cleaning '+m.serviceDate:'',m.dueDate?'Due '+m.dueDate:'',m.frequency].filter(Boolean).join(' · '),{size:9,gap:5});
 w.section(m.service);w.paragraph(m.rooms.join(' · '));w.paragraph(m.floorWork);w.paragraph(m.bedPolicy);
 if(m.extras.length){w.section('Additional requested work');m.extras.forEach(w.bullet);}
 if(m.breakdown.length){w.section('Price breakdown');m.breakdown.forEach(w.bullet);}
 w.total(m.totalLabel,m.total);
 if(m.optionalExtras.length){w.section('Optional extras');w.paragraph(OPTIONAL_EXTRAS_NOTE);m.optionalExtras.forEach(w.bullet);}
 if(m.scope.length){w.section(m.scopeLabel);for(const group of m.scope){if(group.title.toLowerCase()==='summary')w.paragraph(group.items.join(' '));else{w.section(group.title);group.items.forEach(w.bullet);}}}
 if(m.notes){w.section('Client requests & notes');w.paragraph(m.notes);}
 if(m.payment){w.section('Payment instructions');w.paragraph(m.payment);}
 w.paragraph(m.about,{size:9});w.paragraph('Thank you for choosing '+m.businessName+'.',{size:10,gap:0});
 return w.finish(filename(m.number)+'.pdf');
}
function pdfLink(file,status){
 const previous=pdfUrls.get(status);if(previous)URL.revokeObjectURL(previous);const lastUrl=URL.createObjectURL(file);pdfUrls.set(status,lastUrl);
 status.replaceChildren();const text=document.createTextNode('PDF ready. '),open=document.createElement('a');open.href=lastUrl;open.target='_blank';open.rel='noopener';open.textContent='Open PDF';const save=document.createElement('a');save.href=lastUrl;save.download=file.name;save.textContent='Save PDF';status.append(text,open,document.createTextNode(' · '),save);return save;
}
export function savePdf(file,status){pdfLink(file,status).click();}
export async function sharePdf(file,status){
 const data={files:[file]};
 if(navigator.share&&navigator.canShare?.(data)){
  try{await navigator.share(data);status.textContent='PDF handed to the share menu.';}catch(error){if(error.name==='AbortError'){status.textContent='Sharing canceled.';return;}savePdf(file,status);status.prepend(document.createTextNode('Sharing is unavailable here. '));}
 }else{savePdf(file,status);status.prepend(document.createTextNode('Attach the saved PDF from Files or Downloads. '));}
}
export function printDocument(markup,title){
 const popup=window.open('','_blank');if(!popup)return false;
 let css='';try{css=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules].map(rule=>rule.cssText)).join('\n');}catch{}
 popup.document.open();popup.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title></title><style>'+css+'\nbody{background:white}.document-paper{margin:0 auto;max-width:800px} @media print{.document-paper{margin:0;padding:0}}</style></head><body><article class="document-paper">'+markup+'</article></body></html>');popup.document.title=title;popup.document.close();popup.focus();popup.setTimeout(()=>{try{popup.print();}catch{}},250);return true;
}
