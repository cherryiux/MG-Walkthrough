import {TYPES,money,bedPolicyText} from './pricing.mjs?v=32';
import {parseChecklist} from './catalog.mjs?v=32';
import {customerDocumentModel,OPTIONAL_EXTRAS_NOTE,invoiceFileTitle} from './customer-documents.mjs?v=32';

let fonts=null,logoImage=null,wordmark=null,loading=null;
const pdfUrls=new WeakMap();
const logoURL=new URL('./assets/hummingbird.svg',import.meta.url);
function base64(buffer){const bytes=new Uint8Array(buffer);let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(binary);}
export async function documentLogoData(){
 const response=await fetch(logoURL);
 if(!response.ok)throw new Error('The hummingbird logo could not be loaded.');
 return 'data:image/svg+xml;base64,'+base64(await response.arrayBuffer());
}
async function prepareLogo(){
 const image=new Image();image.src=await documentLogoData();await image.decode();
 const canvas=document.createElement('canvas');canvas.width=360;canvas.height=278;
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/png');
}
function prepareWordmark(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const font='600 80px Georgia, serif',label='MG CLEANERS';
 ctx.font=font;
 canvas.width=Math.ceil(ctx.measureText(label).width)+8;
 canvas.height=98;
 ctx.font=font;ctx.fillStyle='#102c1d';ctx.fillText(label,4,78);
 return {data:canvas.toDataURL('image/png'),ratio:canvas.width/canvas.height};
}
export function preparePdf(){
 if(fonts&&logoImage)return Promise.resolve();
 if(!loading)loading=Promise.all([...['Regular','Bold'].map(async weight=>{const response=await fetch(new URL(`./vendor/Lato-${weight}.ttf`,import.meta.url));if(!response.ok)throw new Error('PDF fonts could not be loaded. Reconnect and retry.');return base64(await response.arrayBuffer());}),prepareLogo()]).then(([regular,bold,logo])=>{if(!globalThis.jspdf?.jsPDF)throw new Error('The PDF tool did not load. Refresh the app and retry.');wordmark=prepareWordmark();fonts=[regular,bold];logoImage=logo;}).catch(error=>{loading=null;throw error;});
 return loading;
}
export function readyPdfButtons(root=document){
 const buttons=[...root.querySelectorAll('[data-pdf]')];buttons.forEach(b=>b.disabled=true);
 return preparePdf().then(()=>{buttons.forEach(b=>{b.disabled=false;b.removeAttribute('title');});}).catch(error=>{buttons.forEach(b=>{b.disabled=false;b.title=error.message;});});
}
const PHONE_PAGE_HEIGHT=200;
const MIN_INVOICE_HEIGHT=135;
function writer(business,title,number='',{compact=false,format='a4',phoneClosing='',roomy=false,phoneHeight=PHONE_PAGE_HEIGHT}={}){
 if(!fonts)throw new Error('PDF preparation is still finishing. Try again in a moment.');
 const phone=format==='phone';
 const dense=compact||Boolean(phoneClosing&&!roomy);
 const doc=new globalThis.jspdf.jsPDF({unit:'mm',format:phone?[100,phoneHeight]:format,compress:true,putOnlyUsedFonts:true});
 doc.addFileToVFS('Lato-Regular.ttf',fonts[0]);doc.addFont('Lato-Regular.ttf','Lato','normal');doc.addFileToVFS('Lato-Bold.ttf',fonts[1]);doc.addFont('Lato-Bold.ttf','Lato','bold');
 doc.setProperties({title:title+(number?' '+number:''),author:business.businessName||'MG Cleaners',creator:'MG Cleaners'});
 const height=doc.internal.pageSize.getHeight(),left=phone?8:compact?15:20,right=doc.internal.pageSize.getWidth()-left,width=right-left;
 const ink=[16,44,29],muted=[100,114,103];
 let y=22,activeSection='';
 function style(size=10,bold=false,color=ink){doc.setFont('Lato',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);}
 style(10,true);doc.setFont('times','bold');
 const closing=phoneClosing?doc.splitTextToSize(phoneClosing,width):[];
 const footerReserve=closing.length?20+closing.length*4.5:compact?18:24;
 const limit=height-footerReserve;
 function header(continued=false){
  const nameLeft=continued?left:left+17;
  const size=continued?11:18;
  style(size,true);
  doc.setFont('times','bold');
  if(!continued)doc.addImage(logoImage,'PNG',left,phoneClosing?9:12,14,10.8,'hummingbird');
  const businessName=business.businessName||'MG Cleaners';
  const name=doc.splitTextToSize(businessName.toUpperCase(),width-(nameLeft-left)-(phone?0:60));
  const baseline=continued?17:phoneClosing?18:21;
  if(!continued&&businessName.toUpperCase()==='MG CLEANERS'){
   const markHeight=8;
   doc.addImage(wordmark.data,'PNG',nameLeft,baseline-markHeight*.8,markHeight*wordmark.ratio,markHeight,'wordmark');
   doc.text(name,nameLeft,baseline,{renderingMode:'invisible'});
  }else doc.text(name,nameLeft,baseline);
  let bottom=baseline+(name.length-1)*(continued?5:7);
  const titleY=phone?bottom+(roomy?7:6):19,metaX=phone?left:right,align=phone?'left':'right';
  style(9,true);
  const heading=phoneClosing&&number?title.toUpperCase()+' · '+number:title.toUpperCase();
  const headingLines=doc.splitTextToSize(heading,phone?width:57);
  doc.text(headingLines,metaX,titleY,{align});
  bottom=Math.max(bottom,titleY+(headingLines.length-1)*4);
  if(number&&!phoneClosing){style(8);const lines=doc.splitTextToSize(number,phone?width:57);doc.text(lines,metaX,titleY+5,{align});bottom=Math.max(bottom,titleY+5+(lines.length-1)*4);}
  if(!continued&&business.contact){style(9,false,muted);const lines=doc.splitTextToSize(business.contact,width);doc.text(lines,left,bottom+6);bottom+=6+(lines.length-1)*4;}
  doc.setDrawColor(176,140,81);doc.setLineWidth(.35);doc.line(left,bottom+4,right,bottom+4);y=bottom+(dense?10:roomy?11:14);
 }
 function ensure(space,repeat=true){if(y+space>limit){doc.addPage();header(true);if(repeat&&activeSection){style(11,true);const lines=doc.splitTextToSize(activeSection+' (continued)',width);doc.text(lines,left,y);y+=lines.length*5.3+3;}}}
 function space(mm){y+=mm;}
 function paragraph(text,{size=phone?11:compact?9.5:10,bold=false,color=ink,indent=0,gap=dense?2:3,align='left',serif=false}={}){
  if(!text)return;
  const setStyle=()=>{style(size,bold,color);if(serif)doc.setFont('times',bold?'bold':'normal');};
  setStyle();const lines=doc.splitTextToSize(String(text),width-indent),lineHeight=size*(dense ? .40 : .48);
  for(const line of lines){ensure(lineHeight,align!=='right');setStyle();doc.text(line,align==='right'?right:left+indent,y,{align});y+=lineHeight;}
  y+=gap;
 }
 function section(title){ensure(dense?12:16,false);activeSection=title;y+=roomy?3:phoneClosing?0:compact?1.5:3;paragraph(title,{size:11,bold:true});}
 function bullet(text){style(10);const lines=doc.splitTextToSize(String(text),width-5);ensure(Math.min(lines.length*4.6+1,35));for(let i=0;i<lines.length;i++){ensure(4.6);style(10);if(i===0)doc.text('-',left,y);doc.text(lines[i],left+5,y);y+=4.6;}y+=.8;}
 function total(label,amount){
  style(20,true);
  const across=phoneClosing&&doc.getTextWidth(money(amount))<width-45;
  const box=roomy?18:across?14:phoneClosing?19:phone?22:compact?13:19;
  ensure(box+7,false);y+=2;
  doc.setFillColor(241,245,238);doc.roundedRect(left,y-3,width,box,2,2,'F');
  const baseline=roomy?8:across?6:compact||phone?5:8;
  style(11,true);doc.text(label,left+5,y+baseline);
  style(phone?20:16,true);doc.text(money(amount),right-5,y+(roomy?(across?8:13):across?6:phoneClosing?12:phone?14:compact?5:8),{align:'right'});
  y+=box+5;
 }
 function checklist(groups,reserve=0){
  const columnGap=7,columnWidth=(width-columnGap)/2;
  const summary=groups.filter(group=>group.title.toLowerCase()==='summary');
  for(const group of summary)paragraph(group.items.join(' '),{size:9,gap:2});
  const body=groups.filter(group=>!summary.includes(group));
  const layout=scale=>{
   const titleSize=9*scale,itemSize=8.6*scale,titleLine=3.8*scale,itemLine=3.45*scale,itemGap=.35*scale,groupGap=2.4*scale;
   const blocks=body.map(group=>{
    style(titleSize,true);const title=doc.splitTextToSize(group.title,columnWidth);
    style(itemSize);const items=group.items.map(item=>doc.splitTextToSize(item,columnWidth-3.5));
    const height=title.length*titleLine+items.reduce((sum,lines)=>sum+lines.length*itemLine+itemGap,0)+groupGap;
    return {title,items,height,group};
   });
   let columns=[blocks,[]],height=Infinity;
   function consider(first,second){
    const sum=items=>items.reduce((total,block)=>total+block.height,0);
    const tallest=Math.max(sum(first),sum(second));
    if(tallest<height){columns=[first,second];height=tallest;}
   }
   for(let n=1;n<=blocks.length;n++)consider(blocks.slice(0,n),blocks.slice(n));
   if(y+height+reserve>limit&&blocks.length>1){
    const balanced=[[],[]],heights=[0,0];
    for(const block of [...blocks].sort((a,b)=>b.height-a.height)){
     const column=heights[0]<=heights[1]?0:1;
     balanced[column].push(block);heights[column]+=block.height;
    }
    const inOrder=(a,b)=>blocks.indexOf(a)-blocks.indexOf(b);
    const [first,second]=balanced.map(column=>column.sort(inOrder));
    consider(first.includes(blocks[0])?first:second,first.includes(blocks[0])?second:first);
   }
   if(y+height+reserve>limit){
    // Balance the columns by allowing one long category to continue at the right.
    for(let n=0;n<blocks.length;n++){
     const block=blocks[n];
     style(titleSize,true);
     const continuation=doc.splitTextToSize(block.group.title+' (continued)',columnWidth);
     const portion=(items,title)=>({...block,title,items,height:title.length*titleLine+items.reduce((sum,lines)=>sum+lines.length*itemLine+itemGap,0)+groupGap});
     for(let split=1;split<block.items.length;split++){
      consider([...blocks.slice(0,n),portion(block.items.slice(0,split),block.title)],
        [portion(block.items.slice(split),continuation),...blocks.slice(n+1)]);
     }
    }
   }
   return {blocks,columns,height,titleSize,itemSize,titleLine,itemLine,itemGap,groupGap};
  };
  if(!body.length)return;
  const standard=layout(1);
  const layouts=[standard];
  if(y+standard.height+reserve>limit)layouts.push(layout(.94));
  if(y+layouts.at(-1).height+reserve>limit)layouts.push(layout(.9));
  const {blocks,columns,height,titleSize,itemSize,titleLine,itemLine,itemGap,groupGap}=layouts.at(-1);
  if(y+height>limit){
   for(const {group} of blocks){section(group.title);for(const item of group.items)paragraph('• '+item,{size:9,gap:.5});}
   return;
  }
  for(const [column,items] of columns.entries()){
   let row=y;const x=left+column*(columnWidth+columnGap);
   for(const block of items){
    style(titleSize,true);for(const line of block.title){doc.text(line,x,row);row+=titleLine;}
    style(itemSize);for(const lines of block.items){doc.text('•',x,row);for(const line of lines){doc.text(line,x+3.5,row);row+=itemLine;}row+=itemGap;}
    row+=groupGap;
   }
  }
  y+=height;
 }
 function finish(filename){
  const count=doc.getNumberOfPages(),footer=height-(phoneClosing?12:18);
  if(phoneClosing&&count===1)doc.setDisplayMode('fullpage','single');
  for(let page=1;page<=count;page++){
   doc.setPage(page);doc.setDrawColor(225,231,221);doc.line(left,footer,right,footer);
   style(8,false,muted);doc.text('MG Cleaners · '+title,left,footer+6);
   if(title!=='Invoice')doc.text(`${page} / ${count}`,right,footer+6,{align:'right'});
  }
  // Draw the closing on the last content page, with space reserved outside the body.
  if(closing.length){style(10,true,[37,76,53]);doc.setFont('times','bold');
   closing.forEach((line,index)=>doc.text(line,right,footer-5-(closing.length-1-index)*4.5,{align:'right'}));
  }
  return new File([doc.output('arraybuffer')],filename,{type:'application/pdf'});
 }
 header();return {paragraph,section,bullet,total,checklist,finish,space,pageCount:()=>doc.getNumberOfPages(),contentHeight:()=>Math.ceil(y+footerReserve)};
}
const filename=value=>(String(value).normalize('NFKD').replace(/[^a-z0-9_-]+/gi,'_').replace(/^_+|_+$/g,'').slice(0,100)||'MG_Cleaners');
export function checklistPdf({settings,type,title=TYPES[type]||TYPES.standard,text,bedPolicy}){
 const w=writer(settings,'Service checklist');
 w.paragraph(title,{size:18,bold:true,gap:5});
 if(['standard','deep'].includes(type)&&bedPolicy)w.paragraph(bedPolicyText(bedPolicy),{size:10,gap:5});
 for(const group of parseChecklist(text)){if(group.title.toLowerCase()==='summary'){w.paragraph(group.items.join(' '),{size:11,gap:5});continue;}w.section(group.title);group.items.forEach(w.bullet);}
 return w.finish(filename(settings.businessName||'MG_Cleaners')+'_'+filename(title)+'_Checklist.pdf');
}
export function documentPdf(document,format='letter'){
 const model=customerDocumentModel(document);
 const phoneInvoice=format==='phone'&&document.kind==='invoice';
 const summary=phoneInvoice&&!model.rooms.length&&!model.extras.length&&!model.floorWork&&!model.scope.length&&!model.notes&&!model.breakdown.length;
 let page=drawDocument(model,format,summary);
 if(summary&&page.pageCount()>1)page=drawDocument(model,format,false);
 else if(summary){
  const height=Math.max(MIN_INVOICE_HEIGHT,page.contentHeight());
  if(height<PHONE_PAGE_HEIGHT){
   const fitted=drawDocument(model,format,true,height);
   if(fitted.pageCount()===1)page=fitted;
  }
 }
 const name=document.kind==='invoice'?invoiceFileTitle(document):filename(model.number);
 return page.finish(name+(format==='phone'?'_Phone':'')+'.pdf');
}

function drawDocument(m,format,roomy,phoneHeight){
 const compact=format==='letter'&&m.title==='Estimate';
 const compactPhone=format==='phone'&&m.title==='Invoice';
 const closing='Thank you for choosing '+m.businessName+'.';
 const w=writer({businessName:m.businessName,contact:m.contact},m.title,m.number,{compact,format,phoneClosing:compactPhone?closing:'',roomy,phoneHeight});
 const contact=[m.address,m.phone].filter(Boolean).join(compact||compactPhone?' · ':'\n');
 w.paragraph('PREPARED FOR',{size:8,bold:true,gap:roomy?2:1});w.paragraph(m.client,{size:13,bold:true,gap:roomy?2:1});w.paragraph(contact,{size:9,gap:roomy?4:1.5});
 const dates=['Issued '+m.issued,m.serviceDate?'Cleaning '+m.serviceDate:'',m.dueDate?'Due '+m.dueDate:'',m.frequency].filter(Boolean);
 w.paragraph(dates.join(' · '),{size:9,gap:roomy?5:compact||compactPhone?2:5});
 w.section(m.service);w.paragraph(m.rooms.join(' · '));w.paragraph(m.floorWork);w.paragraph(m.bedPolicy);
 if(m.extras.length){w.section('Additional requested work');if(compact)w.paragraph(m.extras.join(' · '));else m.extras.forEach(w.bullet);}
 if(m.breakdown.length){w.section('Price breakdown');m.breakdown.forEach(w.bullet);}
 w.total(m.totalLabel,m.total);
 if(m.monthlyTotal!==null){
  w.total('Estimated monthly total',m.monthlyTotal);
  w.paragraph(m.monthlyNote,{size:8});
 }
 if(m.scope.length){
  w.section(m.scopeLabel);
  if(compact)w.checklist(m.scope,m.optionalExtras.length?32:10);
  else for(const group of m.scope){if(group.title.toLowerCase()==='summary')w.paragraph(group.items.join(' '));else{w.section(group.title);group.items.forEach(w.bullet);}}
 }
 if(m.optionalExtras.length){w.section('Optional extras');w.paragraph(m.optionalExtras.join(' · '));w.paragraph(OPTIONAL_EXTRAS_NOTE,{size:8.5});}
 if(m.notes){w.section('Client requests & notes');w.paragraph(m.notes);}
 if(m.payment){
  if(roomy)w.space(6);
  w.section('Payment instructions');
  const payment=m.payment.replace(/\b(Venmo|Cash\s?App)\s+([@$]\S+)/gi,(_,name,handle)=>name.replace(' ','\u00a0')+'\u00a0'+handle);
  w.paragraph(payment,compactPhone?{size:10}:{});
 }
 if(!compactPhone)w.paragraph(closing,{size:13,bold:true,serif:true,align:'right',gap:0,color:[37,76,53]});
 return w;
}
function pdfLink(file,status){
 const previous=pdfUrls.get(status);if(previous)URL.revokeObjectURL(previous);const lastUrl=URL.createObjectURL(file);pdfUrls.set(status,lastUrl);
 status.replaceChildren();const text=document.createTextNode('PDF ready. '),open=document.createElement('a');open.href=lastUrl;open.target='_blank';open.rel='noopener';open.textContent='Open PDF';const save=document.createElement('a');save.href=lastUrl;save.download=file.name;save.textContent='Save PDF';status.append(text,open,document.createTextNode(' · '),save);return save;
}
export function savePdf(file,status){pdfLink(file,status).click();}
export async function sharePdf(file,status,title=''){
 const data={files:[file],...(title?{title}:{})};
 if(navigator.share&&navigator.canShare?.(data)){
  try{await navigator.share(data);status.textContent='PDF handed to the share menu.';}catch(error){if(error.name==='AbortError'){status.textContent='Sharing canceled.';return;}savePdf(file,status);status.prepend(document.createTextNode('Sharing is unavailable here. '));}
 }else{savePdf(file,status);status.prepend(document.createTextNode('Attach the saved PDF from Files or Downloads. '));}
}
export function printDocument(preview){
 if(document.getElementById('printDocument'))return false;
 const originalTitle=document.title;
 const previewDialog=preview.closest('dialog');
 const sheet=document.createElement('article');
 sheet.id='printDocument';sheet.className=preview.className;sheet.append(...Array.from(preview.childNodes,node=>node.cloneNode(true)));
 sheet.classList.remove('document-phone');
 document.body.append(sheet);
 document.body.classList.add('printing-document');
 document.title=previewDialog?.querySelector('h2')?.textContent||originalTitle;
 const reset=()=>{
  sheet.remove();document.body.classList.remove('printing-document');document.title=originalTitle;
  window.removeEventListener('afterprint',reset);
  previewDialog?.removeEventListener('close',reset);
 };
 window.addEventListener('afterprint',reset,{once:true});
 previewDialog?.addEventListener('close',reset,{once:true});
 try{window.print();return true;}
 catch{reset();return false;}
}
