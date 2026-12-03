import {createFileRoute} from '@tanstack/react-router';
import {isPublicDiplomaticTokenId} from '@/lib/relations/house-token-artwork';

// Fixed public asset catalog only. No arbitrary URL, credentials or private Drive access.
const fail=(status:number)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
async function handle(request:Request):Promise<Response>{
 const params=new URL(request.url).searchParams;
 const id=params.get('id')??'';
 const requestedSize=params.get('size');
 const size=requestedSize==='320'||requestedSize==='512'?requestedSize:'1024';
 if(!/^[\w-]{10,100}$/.test(id)||!isPublicDiplomaticTokenId(id))return fail(404);
 const signal=AbortSignal.timeout(10000);
 try{
  let url=new URL('https://drive.google.com/thumbnail');
  url.searchParams.set('id',id);url.searchParams.set('sz','w'+size);
  for(let hop=0;hop<5;hop++){
   const response=await fetch(url,{redirect:'manual',signal,credentials:'omit'});
   if(response.status>=300&&response.status<400){
    const location=response.headers.get('location');await response.body?.cancel();
    if(!location)return fail(502);
    url=new URL(location,url);
    if(url.protocol!=='https:'||url.port||url.username||url.password||
      !(url.hostname==='drive.google.com'||url.hostname==='drive.usercontent.google.com'||
        url.hostname==='googleusercontent.com'||url.hostname.endsWith('.googleusercontent.com')))return fail(502);
    continue;
   }
   const type=response.headers.get('content-type')?.split(';')[0]?.trim()??'';
   if(!response.ok||!['image/png','image/jpeg','image/webp','image/gif'].includes(type)){await response.body?.cancel();return fail(502);}
   const reader=response.body?.getReader();if(!reader)return fail(502);
   let length=0;const chunks:Uint8Array[]=[];
   while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;
    if(length>5_000_000){await reader.cancel();return fail(502);}chunks.push(value);}
   const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
   return new Response(bytes,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
  }
 }catch{return fail(502);}
 return fail(502);
}
export const Route=createFileRoute('/api/firebase-relations-token')({server:{handlers:{GET:({request})=>handle(request)}}});
