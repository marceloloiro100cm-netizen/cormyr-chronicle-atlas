import {describe,it,expect} from 'vitest';
import {jsPDF} from 'jspdf';
import {AV_PATH,avContentType,avToken,campaignMediaParts,validateAudioVideo} from '@/lib/campaign-content';
import {privateAvType,privateMediaReadable,privateMediaTokens,validatePrivateMediaSource} from '@/lib/firebase-workspace/private-media-core';
import {projectPrivateMailGallery} from '@/lib/firebase-workspace/private-media-gallery';
import {formatMessageBodyForAI} from '@/components/players/chancelaria/copy-thread';
import {archiveBody,archiveFileName,buildMailArchive,formatMailArchiveMarkdown} from '@/lib/mail/mail-archive';
import {buildMailArchivePdf} from '@/lib/mail/mail-pdf';
import type {MailRow} from '@/components/players/chancelaria/chancelaria-model';

const snap='a'.repeat(64);
const audioPath=`private/${snap}/alice/11111111-1111-4111-8111-111111111111.webm`;
const videoPath=`private/${snap}/alice/22222222-2222-4222-8222-222222222222.mp4`;
const audio=avToken('audio',audioPath,'Recado ao intendente');
const video=avToken('video',videoPath,'Desfile | em [Goldenbull]');

describe('Missiva em áudio ou vídeo',()=>{
 it('lê os marcadores privados e recusa caminhos externos',()=>{
  expect(video).toBe(`[cormyr-video:${videoPath}|Desfile   em [Goldenbull]`);
  expect(campaignMediaParts('Texto\n'+audio+'\nFim')).toEqual([
   {text:'Texto\n'},{kind:'audio',path:audioPath,title:'Recado ao intendente'},{text:'\nFim'}]);
  const evil='[cormyr-audio:https://evil.test/a.mp3|x] [cormyr-video:../../x.mp4|y]';
  expect(campaignMediaParts(evil)).toEqual([{text:evil}]);
  expect(AV_PATH.test(audioPath)).toBe(true);
  expect(AV_PATH.test(audioPath.replace('.webm','.exe'))).toBe(false);
 });
 it('aceita só áudio e vídeo dentro do limite',()=>{
  expect(validateAudioVideo({type:'audio/webm;codecs=opus',size:1000,name:'a.webm'})).toBe('audio');
  expect(validateAudioVideo({type:'video/quicktime',size:1000,name:'v.mov'})).toBe('video');
  expect(avContentType('','gravacao.m4a')).toBe('audio/mp4');
  expect(()=>validateAudioVideo({type:'application/pdf',size:10,name:'x.pdf'})).toThrow('áudio');
  expect(validateAudioVideo({type:'audio/mpeg',size:100*1024*1024,name:'x.mp3'})).toBe('audio');
  expect(()=>validateAudioVideo({type:'audio/mpeg',size:121*1024*1024,name:'x.mp3'})).toThrow('120 MB');
  expect(()=>validateAudioVideo({type:'video/mp4',size:121*1024*1024,name:'x.mp4'})).toThrow('120 MB');
 });
 it('segue a mesma regra de autoria e leitura das imagens privadas',()=>{
  expect(privateMediaTokens(`a ${audio} b ${video}`)).toEqual([audioPath,videoPath]);
  expect(()=>validatePrivateMediaSource(audioPath,snap,'alice')).not.toThrow();
  expect(()=>validatePrivateMediaSource(audioPath,snap,'bob')).toThrow('private_media_path_invalid');
  const ogg=Buffer.from('OggS\0\0\0\0','binary'),html=Buffer.from('<html>');
  expect(privateAvType('audio/ogg')?.magic(ogg)).toBe(true);
  expect(privateAvType('audio/ogg')?.magic(html)).toBe(false);
  const mp4=Buffer.from('\0\0\0\x18ftypmp42','binary');
  expect(privateAvType('video/mp4')?.magic(mp4)).toBe(true);
  expect(privateAvType('image/svg+xml')).toBe(null);
  expect(privateMediaReadable('video/mp4',100*1024*1024)).toBe(true);
  expect(privateMediaReadable('audio/mpeg',100*1024*1024)).toBe(true);
  expect(privateMediaReadable('audio/mpeg',121*1024*1024)).toBe(false);
  expect(privateMediaReadable('image/png',6*1024*1024)).toBe(false);
 });
 it('entra na Galeria da Casa com o tipo certo',()=>{
  const letter={id:'l1',origin_house_id:'h1',recipient_house_id:'h2',subject:'Recado',
   content:'Ouça. '+audio,publication_state:'delivered',delivered_at:'2026-12-01T00:00:00Z',deleted_at:null};
  expect(projectPrivateMailGallery('h2',[letter],[],'bob')).toMatchObject([
   {path:audioPath,kind:'audio',caption:'Recado ao intendente',direction:'received'}]);
 });
 it('vira um aviso legível ao copiar o fio para a IA',()=>{
  expect(formatMessageBodyForAI('Ouça. '+audio)).toContain('[Áudio da missiva (ouça no site): Recado ao intendente]');
 });
});

const L=(id:string,o:Partial<MailRow>&Record<string,unknown>):MailRow=>({id,sender_user_id:'gm',sender_name:'Narrador',sender_player_id:null,
 recipient_house_id:'erdenor',recipient_player_id:null,subject:'Assunto '+id,content:'',created_at:'2026-11-01T12:00:00Z',
 campaign_date:'1522-10-03',sync_state:'synced',last_synced_at:null,letter_number:1,letter_kind:'reservada',
 publication_state:'delivered',delivery_week:1,source:'firebase-cloud',...o} as MailRow);
const letters=[
 L('c1',{subject:'O voto dos arrendatários',sender_name:'Odette Erdenor',sender_user_id:'p1',sender_player_id:'pl1',
  origin_house_id:'erdenor',recipient_house_id:null,
  content:'Ao intendente,\n\nOs arrendatários votaram contra a taxa do moinho.\n\n'+audio+'\n\n[cormyr-image:'+audioPath.replace('.webm','.png')+'|Mapa]'}),
 L('c2',{conversation_id:'c1',sender_name:'Gruzhak, intendente',campaign_date:'1522-10-05',created_at:'2026-11-02T12:00:00Z',content:'Minha senhora,\n\nFaltam onze sacas.\n\n'+video}),
 L('c3',{subject:'Convite',sender_name:'Lady Maera',sender_user_id:'p2',sender_player_id:'pl2',origin_house_id:'goldfin',
  recipient_house_id:'erdenor',delivery_week:2,content:'Nobre Casa Erdenor, venha ao torneio.'}),
];
const archive=()=>buildMailArchive({mail:{total:3,letters,replies:[]},
 houses:[{id:'erdenor',name:'Erdenor'},{id:'goldfin',name:'Goldfin'}],
 players:[{id:'pl1',name:'Odette Erdenor',user_id:'p1',roster_house_id:'erdenor'},{id:'pl2',name:'Maera',user_id:'p2',roster_house_id:'goldfin'}],
 viewer:{role:'jogador',label:'Casa Erdenor',uid:'p1',houseIds:['erdenor']},
 extractedAt:'2026-12-09T10:30:00Z',campaignDate:'1522-10-08'});

describe('Download das missivas (MD para IA e PDF da Chancelaria)',()=>{
 it('organiza por Casa e mantém o fio com o texto literal',()=>{
  const a=archive();
  expect(a.totals).toMatchObject({conversations:2,messages:3,replies:1});
  const erdenor=a.houses[0]!;
  expect(erdenor).toMatchObject({name:'Erdenor',mine:true});
  expect(erdenor.written.map(m=>m.code)).toEqual(['C1.M1']);
  expect(erdenor.received.map(m=>m.code)).toEqual(['C1.M2','C2.M1']);
  const md=formatMailArchiveMarkdown(a);
  for(const fragment of ['# Missivas · Atlas Cormyr · Casa Erdenor','## Como ler este arquivo','## Índice por Casa',
   '### Casa Erdenor (sua Casa)','- **Escritas pela Casa (1):**','### C1 · O voto dos arrendatários','#### C1.M2 · Resposta 1',
   'Os arrendatários votaram contra a taxa do moinho.','[Áudio: Recado ao intendente. Consulte o vídeo ou áudio no site]',
   '[Imagem anexa: Mapa]','3 de Marpenoth · 1522 CV (1522-10-03)','somente as missivas que Casa Erdenor pode ler'])
   expect(md).toContain(fragment);
  expect(md).not.toContain('cormyr-audio:');
  expect(md).not.toContain('—');
  expect(archiveFileName(a,'pdf')).toBe('Missivas - Casa Erdenor - 2026-12-09 10h30.pdf');
 });
 it('separa texto, imagem, áudio e vídeo do corpo',()=>{
  expect(archiveBody('Olá '+audio+' fim').map(p=>p.type)).toEqual(['text','audio','text']);
 });
 it('gera o PDF navegável, com imagens embutidas e aviso de áudio ou vídeo',async()=>{
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const loaded:string[]=[];
  const bytes=await buildMailArchivePdf(jsPDF,archive(),{fonts:null,
   loadImage:async path=>{loaded.push(path);return {data:png,format:'PNG',width:1,height:1};},
   crest:async()=>({data:png,format:'PNG',width:1,height:1})});
  const text=new TextDecoder('latin1').decode(new Uint8Array(bytes));
  expect(text.startsWith('%PDF-')).toBe(true);
  expect(loaded).toEqual([audioPath.replace('.webm','.png')]);
  // Capa, sumário, índice por Casa e as duas conversas.
  expect(Number(text.match(/\/Count (\d+)/)?.[1])).toBeGreaterThanOrEqual(5);
  // PDF navegável: sumário, índice e códigos são links internos, e há guias (marcadores).
  expect((text.match(/\/Subtype \/Link/g)??[]).length).toBeGreaterThanOrEqual(10);
  expect(text).toContain('/PageMode /UseOutlines');
  expect(text).toContain('/Outlines');
  expect(text).toMatch(/\/Title \(C1\.M2/);
 });
});
