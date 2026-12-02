import {describe,it,expect} from 'vitest';
import {politicalLayout} from './political-layout';
describe('Distribuição política legível',()=>{
 for(const polar of [false,true])for(const count of [1,6,12])it(`${count} vizinhos, polarizado ${polar}`,()=>{
  const keys=Array.from({length:count},(_,i)=>String(i));
  const scores=new Map(keys.map(k=>[k,2]));
  const points=politicalLayout(keys,scores,polar);
  expect(points).toHaveLength(count);
  for(const a of points)for(const b of points)if(a!==b){
   expect(Math.abs(a.x-b.x)>=200||Math.abs(a.y-b.y)>=105).toBe(true);
  }
  for(const p of points)expect(Math.abs(p.x-450)).toBeGreaterThan(200);
 });
 it('separa hostilidade e disposição favorável sem depender da ordem',()=>{
  const points=politicalLayout(['a','b','c'],new Map([['a',2],['b',-3],['c',0]]),true);
  expect(points.find(p=>p.key==='b')!.x).toBeLessThan(450);
  expect(points.find(p=>p.key==='a')!.x).toBeGreaterThan(450);
 });
});
