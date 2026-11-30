/**
 * Post-rollout, zero-credential denial probe for Narrator-only Teia.
 * Never sends a real token, reads a private response body or writes game data.
 * A 401 proves that the route is served and anonymous attempts are rejected;
 * it does NOT prove Narrator/Player/Editor authorization with real accounts.
 */
import {pathToFileURL} from 'node:url';

export const TEIA_ORIGIN='https://atlas.cormyr.com.br';
const ENDPOINT='/api/firebase-cloud-relations';

export async function probeTeiaAnonymousBoundary({fetcher=fetch}={}){
  const probes=[
    {name:'anonymous',bearer:null,body:{action:'overview'}},
    {name:'spoofed_narrator',bearer:null,body:{action:'overview',role:'narrador',admin:true}},
    {name:'invalid_token',bearer:'invalid-firebase-token-do-not-trust',body:{action:'overview'}},
  ];
  const checks=[];
  for(const probe of probes){
    try{
      const res=await fetcher(TEIA_ORIGIN+ENDPOINT,{
        method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
        headers:{
          Origin:TEIA_ORIGIN,
          'Content-Type':'application/json',
          ...(probe.bearer?{Authorization:'Bearer '+probe.bearer}:{}),
        },
        body:JSON.stringify(probe.body),
        signal:AbortSignal.timeout(12000),
      });
      // Do not consume response text. Headers and status are enough.
      const cache=res.headers.get('cache-control')??'';
      const type=res.headers.get('content-type')??'';
      const vary=res.headers.get('vary')??'';
      checks.push({name:probe.name,status:res.status,
        passed:res.status===401&&cache.includes('no-store')&&
          type.includes('application/json')&&vary.toLowerCase().includes('authorization')});
    }catch{
      checks.push({name:probe.name,status:null,passed:false});
    }
  }
  return {
    scope:'TEIA_ANONYMOUS_DENIAL_ONLY',
    apiReachableAndAnonymousDenied:checks.every(x=>x.passed),
    narratorVerified:false,playerVerified:false,editorVerified:false,
    privateDocumentsRead:0,gameWrites:0,checks,
  };
}

export async function observeTeiaAnonymousBoundary({
  probe=probeTeiaAnonymousBoundary,attempts=22,waitMs=20000,
  sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),
}={}){
  if(!Number.isInteger(attempts)||attempts<1||attempts>24||
    !Number.isInteger(waitMs)||waitMs<0||waitMs>30000)
    throw Error('invalid_teia_probe_window');
  let last=null;
  for(let i=0;i<attempts;i++){
    last=await probe();
    if(last.apiReachableAndAnonymousDenied===true)
      return {...last,attempts:i+1,verifiedAtOnly:true};
    if(i<attempts-1)await sleep(waitMs);
  }
  return {...last,attempts,verifiedAtOnly:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=await observeTeiaAnonymousBoundary();
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if(!report.apiReachableAndAnonymousDenied)process.exitCode=2;
}
