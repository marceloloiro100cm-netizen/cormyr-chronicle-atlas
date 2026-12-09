/**
 * PDF das missivas no estilo de uma carta da Chancelaria: pergaminho, moldura
 * dourada, brasões das Casas, capitular, assinatura com selo de cera e as
 * imagens das cartas impressas no corpo do texto. Áudio e vídeo não cabem no
 * papel: aparecem como um quadro "Consulte o vídeo ou áudio no site".
 *
 * Módulo puro: recebe o construtor do jsPDF, as fontes e os carregadores de
 * imagem, então funciona no navegador e nos testes (Node) sem rede.
 */
import type {jsPDF as JsPDFType} from 'jspdf';
import type {ArchiveBody,ArchiveMessage,MailArchive} from './mail-archive';
import {formatDate,parseDate} from '@/lib/calendar/harptos';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

export type PdfImage={data:string;format:'PNG'|'JPEG';width:number;height:number};
export type PdfFonts={regular:string;italic:string;smallCaps:string;display:string;displayBold:string};
export type MailPdfAssets={
 /** Fontes TTF em base64 (IM Fell English e Cinzel Decorative). Sem elas, usa Times. */
 fonts?:PdfFonts|null;
 /** Imagem privada de uma missiva, já reduzida para impressão. */
 loadImage:(path:string)=>Promise<PdfImage|null>;
 /** Brasão da Casa (null = brasão de Cormyr). */
 crest:(houseId:string|null)=>Promise<PdfImage|null>;
 onProgress?:(done:number,total:number)=>void;
};

type RGB=[number,number,number];
const INK:RGB=[43,29,14],SOFT:RGB=[92,70,45],GOLD:RGB=[156,122,60],WAX:RGB=[122,31,31],
 WAX_DARK:RGB=[88,18,18],PAPER:RGB=[244,235,213],PAPER_EDGE:RGB=[214,193,150],BOX:RGB=[236,224,196];
const W=210,H=297,LEFT=25,RIGHT=185,TOP=28,BOTTOM=272,WIDTH=RIGHT-LEFT;
const BODY_PT=11.6,LINE=5.7;

/** Texto seguro para a fonte em uso (remove emoji e símbolos sem glifo). */
function cleanText(text:string,unicode:boolean):string{
 let out=text.normalize('NFC').replace(/\r\n?/g,'\n').replace(/\t/g,'    ')
  .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200B}-\u{200D}\u{2060}]/gu,'');
 if(!unicode){
  // Times do PDF (WinAnsi): troca o que não existe nessa tabela.
  out=out.replace(/[‘’‚′]/g,"'").replace(/[“”„″]/g,'"')
   .replace(/[–—―]/g,'-').replace(/…/g,'...').replace(/[^\u0000-ÿ€]/g,'');
 }
 return out;
}

export async function buildMailArchivePdf(JsPDF:typeof JsPDFType,archive:MailArchive,assets:MailPdfAssets):Promise<ArrayBuffer>{
 const doc=new JsPDF({unit:'mm',format:'a4',compress:true});
 const unicode=Boolean(assets.fonts);
 if(assets.fonts){
  const f=assets.fonts;
  doc.addFileToVFS('Fell-Regular.ttf',f.regular);doc.addFont('Fell-Regular.ttf','Fell','normal');
  doc.addFileToVFS('Fell-Italic.ttf',f.italic);doc.addFont('Fell-Italic.ttf','Fell','italic');
  doc.addFileToVFS('FellSC.ttf',f.smallCaps);doc.addFont('FellSC.ttf','FellSC','normal');
  doc.addFileToVFS('Cinzel-Regular.ttf',f.display);doc.addFont('Cinzel-Regular.ttf','Cinzel','normal');
  doc.addFileToVFS('Cinzel-Bold.ttf',f.displayBold);doc.addFont('Cinzel-Bold.ttf','Cinzel','bold');
 }
 type Face='body'|'italic'|'caps'|'display'|'displayBold';
 const font=(face:Face,size:number,color:RGB=INK)=>{
  if(unicode){
   const map:Record<Face,[string,string]>={body:['Fell','normal'],italic:['Fell','italic'],caps:['FellSC','normal'],
    display:['Cinzel','normal'],displayBold:['Cinzel','bold']};
   doc.setFont(...map[face]);
  }else{
   const map:Record<Face,[string,string]>={body:['times','normal'],italic:['times','italic'],caps:['times','normal'],
    display:['times','bold'],displayBold:['times','bold']};
   doc.setFont(...map[face]);
  }
  doc.setFontSize(size);doc.setTextColor(...color);
 };
 const t=(text:string)=>cleanText(text,unicode);
 const caps=(text:string)=>unicode?t(text):t(text).toUpperCase();
 const opacity=(value:number)=>{
  const anyDoc=doc as unknown as {GState:new(o:{opacity:number})=>unknown;setGState:(g:unknown)=>void};
  anyDoc.setGState(new anyDoc.GState({opacity:value}));
 };

 doc.setProperties({title:`Chancelaria de Missivas · ${archive.viewer.label}`,
  subject:'Missivas do Atlas Cormyr',author:'Atlas Cormyr',creator:'Atlas Cormyr · Chancelaria de Missivas'});

 /* ---------- Página: pergaminho e moldura ---------- */
 const paint=()=>{
  doc.setFillColor(...PAPER);doc.rect(0,0,W,H,'F');
  // Bordas levemente escurecidas, como papel antigo.
  doc.setFillColor(...PAPER_EDGE);
  for(let i=0;i<6;i++){
   opacity(0.07);const d=i*2.2;
   doc.rect(0,0,W,6-d/3+i,'F');doc.rect(0,H-(6-d/3+i),W,6-d/3+i,'F');
   doc.rect(0,0,6-d/3+i,H,'F');doc.rect(W-(6-d/3+i),0,6-d/3+i,H,'F');
  }
  opacity(1);
  doc.setDrawColor(...GOLD);doc.setLineWidth(0.9);doc.rect(9,9,W-18,H-18,'S');
  doc.setLineWidth(0.25);doc.rect(11.2,11.2,W-22.4,H-22.4,'S');
  for(const [x,y] of [[11.2,11.2],[W-11.2,11.2],[11.2,H-11.2],[W-11.2,H-11.2]] as const){
   diamond(x,y,2.1,GOLD);diamond(x,y,0.9,PAPER);
  }
 };
 const diamond=(x:number,y:number,r:number,color:RGB)=>{
  doc.setFillColor(...color);
  doc.triangle(x-r,y,x,y-r,x+r,y,'F');doc.triangle(x-r,y,x,y+r,x+r,y,'F');
 };
 const ornament=(y:number,width=60)=>{
  const cx=W/2;
  doc.setDrawColor(...GOLD);doc.setLineWidth(0.35);
  doc.line(cx-width/2,y,cx-4,y);doc.line(cx+4,y,cx+width/2,y);
  diamond(cx,y,1.8,GOLD);diamond(cx-width/2-1.6,y,0.8,GOLD);diamond(cx+width/2+1.6,y,0.8,GOLD);
 };
 const seal=(x:number,y:number,r:number,letter:string)=>{
  doc.setFillColor(...WAX_DARK);doc.circle(x+0.5,y+0.6,r,'F');
  doc.setFillColor(...WAX);doc.circle(x,y,r,'F');
  doc.setDrawColor(166,64,64);doc.setLineWidth(0.4);doc.circle(x,y,r*0.78,'S');
  font('displayBold',r*2.6,[226,190,120]);
  doc.text(caps(letter||'C'),x,y+r*0.36,{align:'center'});
 };
 let y=TOP;
 /** Espaço extra mantido junto do último trecho (a assinatura não fica sozinha numa página). */
 let keepWith=0;
 const newPage=()=>{doc.addPage();paint();y=TOP;};
 const ensure=(height:number)=>{if(y+height+keepWith>BOTTOM)newPage();};

 /* ---------- Texto corrido com justificação ---------- */
 const justifyLine=(line:string,x:number,yy:number,width:number,last:boolean)=>{
  const words=line.split(' ').filter(Boolean);
  if(last||words.length<2){doc.text(line,x,yy);return;}
  const total=words.reduce((n,w)=>n+doc.getTextWidth(w),0);
  const gap=(width-total)/(words.length-1);
  // Linhas muito curtas não esticam (evita buracos grandes).
  if(gap>doc.getTextWidth(' ')*3.2){doc.text(line,x,yy);return;}
  let cursor=x;
  for(const w of words){doc.text(w,cursor,yy);cursor+=doc.getTextWidth(w)+gap;}
 };
 const paragraph=(text:string,dropCap:boolean)=>{
  font('body',BODY_PT);
  if(!text.trim()){y+=LINE*0.55;return;}
  const indent=text.match(/^ +/)?.[0].length??0;
  const body=text.trimStart();
  if(dropCap&&/^[\p{L}\p{N}]/u.test(body)){
   const first=body[0]!,rest=body.slice(1);
   font('displayBold',30,WAX);
   const capW=doc.getTextWidth(caps(first))+2.2;
   ensure(LINE*3);
   doc.text(caps(first),LEFT,y+LINE*1.55);
   font('body',BODY_PT);
   const narrow=doc.splitTextToSize(t(rest),WIDTH-capW) as string[];
   const head=narrow.slice(0,2);
   const tail=narrow.slice(2).join(' ');
   const wide=tail?doc.splitTextToSize(tail,WIDTH) as string[]:[];
   const lines=[...head.map(l=>({l,x:LEFT+capW,w:WIDTH-capW})),...wide.map(l=>({l,x:LEFT,w:WIDTH}))];
   lines.forEach((ln,i)=>{
    if(i>=2)ensure(LINE);
    justifyLine(ln.l,ln.x,y+LINE*0.8,ln.w,i===lines.length-1);
    y+=LINE;
   });
   if(lines.length<2)y+=LINE*(2-lines.length);
   y+=LINE*0.35;
   return;
  }
  const x=LEFT+Math.min(indent,8)*1.6;
  const lines=doc.splitTextToSize(t(body),RIGHT-x) as string[];
  lines.forEach((l,i)=>{ensure(LINE);justifyLine(l,x,y+LINE*0.8,RIGHT-x,i===lines.length-1);y+=LINE;});
  y+=LINE*0.35;
 };

 /* ---------- Anexos ---------- */
 const drawImage=async(part:Extract<ArchiveBody,{type:'image'}>)=>{
  let img:PdfImage|null=null;
  try{img=await assets.loadImage(part.path);}catch{img=null;}
  if(!img){mediaBox('Imagem indisponível para impressão',part.caption||'Imagem da missiva','Consulte a imagem no site.');return;}
  const maxW=WIDTH-24,maxH=118;
  const ratio=Math.min(maxW/img.width,maxH/img.height);
  const w=img.width*ratio,h=img.height*ratio;
  const captionH=part.caption?7:0;
  ensure(h+10+captionH);
  const x=(W-w)/2,top=y+3;
  doc.setFillColor(...PAPER_EDGE);opacity(0.5);doc.rect(x-2.6,top-2.6,w+5.2,h+5.2,'F');opacity(1);
  doc.addImage(img.data,img.format,x,top,w,h,undefined,'FAST');
  doc.setDrawColor(...GOLD);doc.setLineWidth(0.6);doc.rect(x-1.6,top-1.6,w+3.2,h+3.2,'S');
  doc.setLineWidth(0.2);doc.rect(x-2.6,top-2.6,w+5.2,h+5.2,'S');
  y=top+h+5;
  if(part.caption){font('italic',10,SOFT);doc.text(t(part.caption),W/2,y+1.5,{align:'center',maxWidth:WIDTH});y+=captionH;}
  y+=2;
 };
 const mediaBox=(kind:string,title:string,note:string)=>{
  ensure(24);
  const top=y+2,h=19;
  doc.setFillColor(...BOX);doc.setDrawColor(...GOLD);doc.setLineWidth(0.4);
  doc.roundedRect(LEFT+8,top,WIDTH-16,h,2.2,2.2,'FD');
  // Ícone: botão de reprodução.
  doc.setFillColor(...WAX);doc.circle(LEFT+17,top+h/2,5,'F');
  doc.setFillColor(...PAPER);doc.triangle(LEFT+15.4,top+h/2-2.6,LEFT+15.4,top+h/2+2.6,LEFT+19.6,top+h/2,'F');
  font('caps',9,GOLD);doc.text(caps(kind),LEFT+26,top+6);
  font('body',11.5,INK);doc.text(t(title).slice(0,90),LEFT+26,top+11.4);
  font('italic',10.5,WAX);doc.text(t(note),LEFT+26,top+16.4);
  y=top+h+4;
 };

 /* ---------- Carta ---------- */
 const crestCache=new Map<string,Promise<PdfImage|null>>();
 const crestOf=(id:string|null)=>{
  const key=id??'';
  if(!crestCache.has(key))crestCache.set(key,assets.crest(id).catch(()=>null));
  return crestCache.get(key)!;
 };
 const drawCrest=(img:PdfImage|null,x:number,yy:number,size:number)=>{
  if(!img)return false;
  const r=Math.min(size/img.width,size/img.height);
  doc.addImage(img.data,img.format,x+(size-img.width*r)/2,yy+(size-img.height*r)/2,img.width*r,img.height*r,undefined,'FAST');
  return true;
 };
 const houseName=(id:string|null)=>id?archive.houses.find(h=>h.houseId===id)?.name??null:null;

 const message=async(m:ArchiveMessage)=>{
  ensure(48);
  if(!m.original){
   ornament(y+2,44);y+=8;
   font('caps',9.5,GOLD);doc.text(caps(`Resposta ${m.number-1} · ${m.code}`),W/2,y,{align:'center'});y+=5;
  }else{font('caps',9.5,GOLD);doc.text(caps('Missiva original · '+m.code),W/2,y,{align:'center'});y+=5;}
  const top=y;
  const crest=await crestOf(m.authorHouseId);
  const hasCrest=drawCrest(crest,LEFT,top,17);
  const x=LEFT+(hasCrest?21:0);
  font('caps',8.5,GOLD);doc.text(caps('De'),x,top+4.4);
  font('body',12.5,INK);doc.text(t(m.author),x+9,top+4.4,{maxWidth:RIGHT-x-52});
  font('caps',8.5,GOLD);doc.text(caps('Para'),x,top+11.4);
  font('body',12.5,INK);doc.text(t(m.recipient),x+9,top+11.4,{maxWidth:RIGHT-x-52});
  font('italic',11,SOFT);doc.text(t(m.campaignDateLabel),RIGHT,top+4.4,{align:'right'});
  if(m.deliveryWeek!==null){font('caps',8.5,GOLD);doc.text(caps('Semana '+m.deliveryWeek),RIGHT,top+10.4,{align:'right'});}
  y=top+20;
  if(m.state!=='delivered'){
   const label=m.state==='draft'?'Rascunho: ainda não enviado'
    :m.state==='scheduled'?`Programada${m.deliveryWeek!==null?' para a Semana '+m.deliveryWeek:''}: ainda não entregue`:m.stateLabel;
   y+=3.5;font('italic',10.5,WAX);doc.text(t(label),LEFT,y);y+=3;
  }
  doc.setDrawColor(...GOLD);doc.setLineWidth(0.2);doc.line(LEFT,y,RIGHT,y);y+=5;
  // Capitular na primeira frase de verdade (não numa saudação de uma linha).
  font('body',BODY_PT);
  const texts=m.body.flatMap(part=>part.type==='text'?part.text.split('\n'):[]);
  const capTarget=m.original?texts.find(p=>doc.getTextWidth(t(p.trim()))>WIDTH*1.2):undefined;
  let capped=false;
  const SIG_H=24;
  const lastIndex=m.body.length-1;
  for(const [index,part] of m.body.entries()){
   if(index===lastIndex)keepWith=SIG_H;
   if(part.type==='text'){
    const paragraphs=part.text.replace(/^\n+|\n+$/g,'').split('\n');
    for(const p of paragraphs){
     const cap=!capped&&p===capTarget;
     if(cap)capped=true;
     paragraph(p,cap);
    }
   }else if(part.type==='image')await drawImage(part);
   else if(part.type==='audio')mediaBox('Áudio da missiva',part.title||'Áudio','Consulte o vídeo ou áudio no site.');
   else if(part.type==='video')mediaBox('Vídeo da missiva',part.title||'Vídeo','Consulte o vídeo ou áudio no site.');
   else mediaBox(part.kind==='youtube'?'Vídeo do YouTube':'Mídia do Google Drive',part.title,'Consulte o vídeo ou áudio no site.');
  }
  // Assinatura com selo de cera.
  keepWith=0;
  ensure(SIG_H);
  y+=3;
  const name=t(m.author.replace(/\s*\(Casa [^)]+\)\s*$/,''));
  const house=houseName(m.authorHouseId);
  font('italic',10,SOFT);doc.text(t('Assinado,'),RIGHT,y+2,{align:'right'});
  font('italic',14,INK);doc.text(name,RIGHT,y+9,{align:'right',maxWidth:WIDTH-30});
  const nameW=Math.min(doc.getTextWidth(name),WIDTH-30);
  if(house){font('caps',9.5,GOLD);doc.text(caps('Casa '+house),RIGHT,y+14.5,{align:'right'});}
  seal(RIGHT-nameW-11,y+8,6.2,(house??name).replace(/^casa\s+/i,'').trim()[0]??'C');
  y+=house?21:17;
 };

 /* ---------- Capa ---------- */
 paint();
 const coverCrest=await crestOf(archive.viewer.role==='jogador'&&archive.viewer.houseIds?.length===1?archive.viewer.houseIds[0]!:null);
 if(!drawCrest(coverCrest,W/2-30,34,60))seal(W/2,64,22,'C');
 font('displayBold',25,INK);doc.text(t('Chancelaria de Missivas'),W/2,116,{align:'center'});
 ornament(123,90);
 font('italic',15,SOFT);doc.text(t('Correspondência do Reino de Cormyr'),W/2,133,{align:'center'});
 font('caps',19,WAX);doc.text(caps(archive.viewer.label),W/2,149,{align:'center'});
 const when=(()=>{const d=new Date(archive.extractedAt);return Number.isFinite(d.getTime())?d.toLocaleString(CAMPAIGN_LOCALE_TAG,{dateStyle:'long',timeStyle:'short'}):archive.extractedAt;})();
 const facts=[
  ['Data em Cormyr',archive.campaignDate&&parseDate(archive.campaignDate)?formatDate(archive.campaignDate):'Não informada'],
  ['Extraído em',when],
  ['Conversas',String(archive.totals.conversations)],
  ['Mensagens',`${archive.totals.messages} (${archive.totals.replies} respostas)`],
 ];
 doc.setFillColor(...BOX);doc.setDrawColor(...GOLD);doc.setLineWidth(0.4);
 doc.roundedRect(W/2-58,162,116,46,2.5,2.5,'FD');
 facts.forEach(([k,v],i)=>{
  font('caps',9,GOLD);doc.text(caps(k!),W/2-50,173+i*9.5);
  font('body',12,INK);doc.text(t(v!),W/2+50,173+i*9.5,{align:'right'});
 });
 font('italic',10.5,SOFT);
 doc.text(t(archive.viewer.role==='narrador'
  ?'Acervo integral do Narrador, de todas as Casas e semanas.'
  :'Somente as missivas que esta conta pode ler no Atlas.'),W/2,222,{align:'center',maxWidth:140});
 doc.text(t('As imagens estão impressas nas cartas. Áudios e vídeos: consulte o vídeo ou áudio no site.'),W/2,229,{align:'center',maxWidth:140});
 seal(W/2,252,9,'C');
 font('caps',9,GOLD);doc.text(caps('Atlas Cormyr'),W/2,270,{align:'center'});

 /* ---------- Sumário (páginas reservadas, preenchidas no fim) ---------- */
 const ROW=10.5;
 const perPage=Math.floor((BOTTOM-(TOP+16))/ROW);
 const tocPages=Math.max(1,Math.ceil(archive.conversations.length/perPage));
 const tocStart=doc.getNumberOfPages()+1;
 for(let i=0;i<tocPages;i++)newPage();

 /* ---------- Índice por Casa ---------- */
 if(archive.houses.length){
  newPage();
  font('displayBold',18,INK);doc.text(t('Índice por Casa'),W/2,y+4,{align:'center'});
  ornament(y+10,70);y+=18;
  for(const h of archive.houses){
   ensure(24);
   const crest=await crestOf(h.houseId);
   const has=drawCrest(crest,LEFT,y,14);
   const x=LEFT+(has?18:0);
   font('caps',13,h.mine?WAX:INK);doc.text(caps('Casa '+h.name+(h.mine?' (sua Casa)':'')),x,y+5);
   font('body',10.5,SOFT);
   doc.text(t(`Escreveu ${h.written.length} ${h.written.length===1?'mensagem':'mensagens'} · recebeu ${h.received.length}`),x,y+10.5);
   const lines=doc.splitTextToSize(t(`Conversas: ${h.conversations.join(', ')||'nenhuma'}`),RIGHT-x) as string[];
   font('italic',10,SOFT);
   lines.forEach((l,i)=>doc.text(l,x,y+15.4+i*4.4));
   y+=Math.max(19,15.4+lines.length*4.4+2);
   doc.setDrawColor(...PAPER_EDGE);doc.setLineWidth(0.2);doc.line(LEFT,y-2,RIGHT,y-2);
  }
 }

 /* ---------- Conversas ---------- */
 const pageOf=new Map<string,number>();
 let done=0;const total=archive.totals.messages;
 for(const c of archive.conversations){
  newPage();
  pageOf.set(c.code,doc.getNumberOfPages());
  font('caps',10,GOLD);
  doc.text(caps([c.code,c.kindLabel,'Semana '+c.week,...c.groups].join(' · ')),W/2,y,{align:'center',maxWidth:WIDTH});
  y+=8;
  font('displayBold',17,INK);
  const title=doc.splitTextToSize(t(c.subject),WIDTH-10) as string[];
  title.forEach(l=>{doc.text(l,W/2,y,{align:'center'});y+=7.4;});
  ornament(y,80);y+=9;
  for(const m of c.messages){await message(m);done++;assets.onProgress?.(done,total);}
 }
 if(!archive.conversations.length){
  newPage();font('italic',13,SOFT);doc.text(t('Nenhuma missiva para exibir.'),W/2,120,{align:'center'});
 }

 /* ---------- Preenche o sumário ---------- */
 archive.conversations.forEach((c,i)=>{
  const page=tocStart+Math.floor(i/perPage);
  doc.setPage(page);
  if(i%perPage===0){
   font('displayBold',18,INK);doc.text(t(i===0?'Sumário':'Sumário (continuação)'),W/2,TOP+4,{align:'center'});
   ornament(TOP+10,70);
  }
  const yy=TOP+18+(i%perPage)*ROW;
  const target=pageOf.get(c.code)??page;
  font('caps',10,GOLD);doc.text(c.code,LEFT,yy);
  font('body',11.5,INK);
  const subject=t(c.subject);
  const max=WIDTH-34;
  let s=subject;while(doc.getTextWidth(s)>max&&s.length>4)s=s.slice(0,-2);
  if(s!==subject)s=s.trimEnd()+'...';
  doc.text(s,LEFT+12,yy);
  const pageLabel=String(target);
  font('body',11.5,INK);doc.text(pageLabel,RIGHT,yy,{align:'right'});
  // Pontilhado até o número da página.
  font('body',11.5,INK);
  const from=LEFT+12+doc.getTextWidth(s)+2,to=RIGHT-doc.getTextWidth(pageLabel)-2;
  doc.setDrawColor(...GOLD);doc.setLineWidth(0.25);doc.setLineDashPattern([0.3,1.4],0);
  if(to>from)doc.line(from,yy-0.8,to,yy-0.8);
  doc.setLineDashPattern([],0);
  const houses=c.houseIds.map(id=>houseName(id)).filter(Boolean).join(', ');
  font('italic',9,SOFT);doc.text(t([c.kindLabel,houses?'Casas: '+houses:''].filter(Boolean).join(' · ')),LEFT+12,yy+4.2,{maxWidth:max});
  doc.link(LEFT,yy-4,WIDTH,ROW-1,{pageNumber:target});
 });

 /* ---------- Cabeçalho e rodapé ---------- */
 const pages=doc.getNumberOfPages();
 for(let p=2;p<=pages;p++){
  doc.setPage(p);
  font('caps',8.5,GOLD);
  doc.text(caps('Chancelaria de Missivas · Atlas Cormyr'),W/2,18.5,{align:'center'});
  doc.setDrawColor(...GOLD);doc.setLineWidth(0.2);doc.line(LEFT,20.5,RIGHT,20.5);
  doc.line(LEFT,BOTTOM+6,RIGHT,BOTTOM+6);
  font('italic',9,SOFT);doc.text(t(archive.viewer.label),LEFT,BOTTOM+11);
  font('caps',9,GOLD);doc.text(`${p} / ${pages}`,RIGHT,BOTTOM+11,{align:'right'});
 }
 return doc.output('arraybuffer');
}

