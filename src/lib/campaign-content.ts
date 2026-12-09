export const IMAGE_LIMIT = 5 * 1024 * 1024;
export function validateImage(file: {size:number;type:string}) {
  if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) throw new Error('Use uma imagem JPG, PNG, WebP ou GIF.');
  if (file.size > IMAGE_LIMIT) throw new Error('Cada imagem pode ter até 5 MB.');
}
export function imageToken(path:string,caption:string) {
  return `[cormyr-image:${path}|${caption.replace(/[\]\r\n|]/g,' ')}]`;
}
export function contentParts(content:string) {
  const result:({text:string}|{path:string;caption:string})[]=[];
  const regex=/\[cormyr-image:([a-zA-Z0-9_./-]+)\|([^\]\n]*)\]/g;
  let start=0;
  for(const match of content.matchAll(regex)) {
    const index=match.index??0;
    if(index>start)result.push({text:content.slice(start,index)});
    result.push({path:match[1]??'',caption:match[2]??''});start=index+match[0].length;
  }
  if(start<content.length)result.push({text:content.slice(start)});
  return result;
}

export function namedCharacters(contents:string[]) {
  const names=new Set<string>();
  for(const content of contents)for(const match of content.matchAll(/(?:^|\n)Nome(?: do Personagem)?\s*[:·]\s*["“]?([^\n·]+)/gi)) {
    const name=(match[1]??'').replace(/["”]/g,'').trim().replace(/\.$/,'');
    if(name&&name.length<120&&name.split(/\s+/).length>=2&&!['Nome do Personagem','Posição'].includes(name))names.add(name);
  }
  return [...names];
}

export function narrativeText(content:string) {
  return contentParts(content).flatMap(part=>'text' in part?[part.text]:[]).join('\n').trim();
}
/** Embedded media tokens are untrusted document text. Accept IDs, never arbitrary URLs or HTML. */
export type CampaignEmbedPart={kind:'youtube'|'drive';id:string;title:string};
/** Áudio ou vídeo privado enviado pelo site (Firebase Storage), nunca uma URL. */
export type CampaignAvPart={kind:'audio';path:string;title:string}|{kind:'video';path:string;title:string};
export type CampaignMediaPart={text:string}|CampaignEmbedPart|CampaignAvPart;
export function campaignMediaParts(content:string):CampaignMediaPart[]{
 const parts:CampaignMediaPart[]=[];
 const token=/\[cormyr-(youtube|drive):([A-Za-z0-9_-]{11,100})\|([^\]\r\n]{1,150})\]|\[cormyr-(audio|video):([A-Za-z0-9_./-]{1,400})\|([^\]\r\n]{0,150})\]/g;
 let cursor=0;
 for(const match of content.matchAll(token)){
  let part:CampaignEmbedPart|CampaignAvPart;
  if(match[1]){
   const kind=match[1] as 'youtube'|'drive',id=match[2]??'';
   if((kind==='youtube'&&id.length!==11)||(kind==='drive'&&id.length<15))continue;
   part={kind,id,title:match[3]??''};
  }else{
   const kind=match[4] as 'audio'|'video',path=match[5]??'';
   if(!AV_PATH.test(path))continue;
   part={kind,path,title:(match[6]??'').trim()};
  }
  const at=match.index??0;
  if(at>cursor)parts.push({text:content.slice(cursor,at)});
  parts.push(part);
  cursor=at+match[0].length;
 }
 if(cursor<content.length)parts.push({text:content.slice(cursor)});
 return parts;
}

/* ---------- Missivas em áudio ou vídeo ---------- */

/** Caminho privado de áudio/vídeo: mesmo formato das imagens privadas. */
export const AV_PATH=/^private\/[a-f0-9]{64}\/[A-Za-z0-9_-]{1,128}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:mp3|m4a|mp4|ogg|opus|wav|webm|mov|aac)$/;
/** Áudio e vídeo têm o mesmo limite: 120 MB. */
export const AUDIO_LIMIT=120*1024*1024;
export const VIDEO_LIMIT=120*1024*1024;
/** Tipos aceitos. O servidor confere de novo pela assinatura do arquivo. */
export const AV_TYPES:Record<string,{kind:'audio'|'video';ext:string}>={
 'audio/mpeg':{kind:'audio',ext:'mp3'},'audio/mp3':{kind:'audio',ext:'mp3'},
 'audio/mp4':{kind:'audio',ext:'m4a'},'audio/x-m4a':{kind:'audio',ext:'m4a'},'audio/aac':{kind:'audio',ext:'aac'},
 'audio/ogg':{kind:'audio',ext:'ogg'},'audio/opus':{kind:'audio',ext:'opus'},
 'audio/wav':{kind:'audio',ext:'wav'},'audio/x-wav':{kind:'audio',ext:'wav'},'audio/wave':{kind:'audio',ext:'wav'},
 'audio/webm':{kind:'audio',ext:'webm'},
 'video/mp4':{kind:'video',ext:'mp4'},'video/webm':{kind:'video',ext:'webm'},'video/quicktime':{kind:'video',ext:'mov'},
};
/** Normaliza o tipo informado pelo navegador (ex.: "audio/webm;codecs=opus"). */
export function avContentType(type:string,name=''):string|null{
 const base=type.split(';')[0]?.trim().toLowerCase()??'';
 if(AV_TYPES[base])return base;
 // Alguns celulares enviam o arquivo sem tipo; a extensão decide só a sugestão.
 const ext=name.toLowerCase().split('.').pop()??'';
 const byExt:Record<string,string>={mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',oga:'audio/ogg',
  opus:'audio/opus',wav:'audio/wav',weba:'audio/webm',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'};
 return !base||base==='application/octet-stream'?byExt[ext]??null:null;
}
export function validateAudioVideo(file:{size:number;type:string;name?:string}):'audio'|'video'{
 const type=avContentType(file.type,file.name??'');
 const kind=type?AV_TYPES[type]!.kind:null;
 if(!kind)throw new Error('Use um áudio (MP3, M4A, OGG, WAV ou WebM) ou um vídeo (MP4, WebM ou MOV).');
 if(file.size<1)throw new Error('O arquivo está vazio.');
 if(kind==='audio'&&file.size>AUDIO_LIMIT)throw new Error('Cada áudio pode ter até 120 MB.');
 if(kind==='video'&&file.size>VIDEO_LIMIT)throw new Error('Cada vídeo pode ter até 120 MB.');
 return kind;
}
export function avToken(kind:'audio'|'video',path:string,title:string){
 const clean=title.replace(/[\]\r\n|]/g,' ').trim().slice(0,150);
 return `[cormyr-${kind}:${path}|${clean}]`;
}
