import assert from 'node:assert/strict';
import {describe,it} from 'node:test';
import {TEIA_ORIGIN,probeTeiaAnonymousBoundary,observeTeiaAnonymousBoundary}
 from './teia-production-boundary.mjs';

const makeFetcher=({status=401,cache='private, no-store, max-age=0',
 type='application/json',vary='Authorization'}={})=>{
 const calls=[];
 const fetcher=async(url,options)=>{
  calls.push({url,options});
  return new Response(null,{status,headers:{
    'Cache-Control':cache,'Content-Type':type,'Vary':vary,
  }});
 };
 return {fetcher,calls};
};

describe('Teia — boundary de produção sem credenciais',()=>{
 it('accepts only 401 JSON, no-store and Vary Authorization for every attempt',async()=>{
  const f=makeFetcher();
  const result=await probeTeiaAnonymousBoundary({fetcher:f.fetcher});
  assert.equal(result.apiReachableAndAnonymousDenied,true);
  assert.equal(result.narratorVerified,false);
  assert.equal(result.playerVerified,false);
  assert.equal(result.editorVerified,false);
  assert.equal(result.gameWrites,0);
  assert.equal(result.privateDocumentsRead,0);
  assert.equal(f.calls.length,3);
  assert.ok(f.calls.every(x=>x.url===TEIA_ORIGIN+'/api/firebase-cloud-relations'));
  assert.ok(f.calls.every(x=>x.options.method==='POST'&&
    x.options.credentials==='omit'&&x.options.redirect==='error'));
  assert.ok(f.calls.every(x=>JSON.parse(x.options.body).action==='overview'));
  assert.ok(f.calls.every(x=>x.options.headers.Origin===TEIA_ORIGIN));
  assert.ok(f.calls.every(x=>!x.options.headers.Authorization||
    x.options.headers.Authorization.includes('invalid-firebase-token')));
 });
 it('rejects unconfigured, non-JSON, cacheable and redirected responses',async()=>{
  for(const bad of [
    {status:503},{status:403},{status:200},
    {cache:'public, max-age=600'},
    {type:'text/html'},
    {vary:'Accept-Encoding'},
  ]){
   const f=makeFetcher(bad);
   const result=await probeTeiaAnonymousBoundary({fetcher:f.fetcher});
   assert.equal(result.apiReachableAndAnonymousDenied,false);
  }
  const result=await probeTeiaAnonymousBoundary({
    fetcher:async()=>{throw Error('transport_unavailable');},
  });
  assert.equal(result.apiReachableAndAnonymousDenied,false);
  assert.equal(result.checks.every(x=>x.status===null),true);
 });
 it('waits boundedly for App Hosting rollout without inventing role acceptance',async()=>{
  const statuses=[false,false,true];let calls=0,sleeps=0;
  const response=await observeTeiaAnonymousBoundary({
    attempts:4,waitMs:1,
    probe:async()=>({apiReachableAndAnonymousDenied:statuses[calls++]}),
    sleep:async()=>{sleeps++;},
  });
  assert.equal(response.attempts,3);
  assert.equal(response.verifiedAtOnly,true);
  assert.equal(sleeps,2);
  assert.equal(calls,3);
  const fail=await observeTeiaAnonymousBoundary({
    attempts:2,waitMs:1,
    probe:async()=>({apiReachableAndAnonymousDenied:false}),
    sleep:async()=>{},
  });
  assert.equal(fail.attempts,2);
  assert.equal(fail.verifiedAtOnly,false);
  await assert.rejects(observeTeiaAnonymousBoundary({attempts:99}),
    /invalid_teia_probe_window/);
 });
});
