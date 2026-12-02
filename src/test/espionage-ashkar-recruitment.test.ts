import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {spyRecruitmentOptionsSchema} from '@/lib/espionage/spy-recruitment.functions';
const file=(p:string)=>readFileSync(resolve(p),'utf8');
describe('Ashkar · vagas de espiões',()=>{
 it('separa Rede de Espiões com 3 vagas da Rede Ampliada com 2 vagas',()=>{
  const raw={houseId:'ashkar',recruitment:[
   {sourceHoldingId:'hold-ashkar-spy',name:'Rede de Espiões',capacity:3,occupied:1,vacancies:2},
   {sourceHoldingId:'hold-ashkar-spy-exp',name:'Rede Expandida',capacity:2,occupied:2,vacancies:0},
  ],portraits:[]};
  expect(spyRecruitmentOptionsSchema.parse(raw).recruitment.filter(x=>x.vacancies>0)
   .map(x=>x.sourceHoldingId)).toEqual(['hold-ashkar-spy']);
 });
 it('exibe estado de carregamento/erro em vez de dizer que faltam redes',()=>{
  const s=file('src/components/house/espionage/spy-create-agent-dialog.tsx');
  expect(s).toContain("queryKey:['spy-recruitment-options',houseId]");
  expect(s).toContain('enabled:open');
  expect(s).toContain('loadingOptions&&');
  expect(s).toContain('optionsError&&');
  expect(s).toContain('não significa');
  expect(s).toContain("Boolean(options)&&!loadingOptions&&!optionsError&&!slots.length");
  expect(s).toContain('onClick={()=>void refetch()}');
 });
});
