import {UUID} from './validators.mjs';
/**
 * Pure rules of the canonical character registry (port of 0062/0063:
 * save_campaign_character, save_character_relation, review_character_source,
 * character_age_state). No I/O. Registry is Narrator-only.
 */
const ALIVE=['alive','deceased','unknown'];
const VIS=['gm','house','player'];
const CONF=['unverified','supported','confirmed'];
const REVIEW=['pending','reviewed','conflict'];
const POLICY=['year_turn','manual_exception'];
const RELATIONS=['parent','spouse','sibling','guardian','other'];
const ACTIONS=['link','ignore','conflict','reopen'];
const DATE=/^(\d{4})-\d{2}-\d{2}$/;

export class CharacterError extends Error {
  constructor(code,message){super(message);this.name='CharacterError';this.code=code;}
}
const fail=(code,m)=>{throw new CharacterError(code,m);};
export const requireNarrator=raw=>{
  if(!raw||raw.active!==true||raw.profile!=='narrador'||raw.admin!==true||
     raw.requirePasswordChange===true)fail('denied','Restrito ao Narrador');
};
const reasonOk=r=>typeof r==='string'&&r.trim().length>=10;
const year=(v,name)=>{
  if(v===undefined||v===null||v==='')return null;
  if(!Number.isInteger(v)||v<1||v>9999)fail('invalid','Valor inválido: '+name);
  return v;
};
const strList=(v,name)=>{
  if(v===undefined||v===null)return [];
  if(!Array.isArray(v)||!v.every(x=>typeof x==='string'&&x.length<=200)||v.length>100)
    fail('invalid','Lista inválida: '+name);
  return v;
};
const optText=(v,max=2000)=>{
  if(v===undefined||v===null||v==='')return null;
  if(typeof v!=='string'||v.length>max)fail('invalid','Texto inválido');
  return v;
};

/** Descendants of `start` following parent edges ({from,to}: from is parent of to). */
export function descendants(edges,start){
  const seen=new Set([start]),stack=[start];
  while(stack.length){const cur=stack.pop();
    for(const e of edges)if(e.from===cur&&!seen.has(e.to)){seen.add(e.to);stack.push(e.to);}}
  return seen;
}

/** Port of character_age_state(). sourceCount = number of source links. */
export function characterAgeState(c,y,sourceCount){
  if(!Number.isInteger(y)||y<1||y>9999)fail('invalid','Ano de consulta inválido');
  let status;
  const hasBoth=c.birthYear!=null&&c.baselineAge!=null;
  if(c.reviewStatus==='conflict')status='conflict';
  else if(c.reviewStatus!=='reviewed')status='pending_review';
  else if(!['supported','confirmed'].includes(c.confidence))status='unverified';
  else if(sourceCount===0)status='pending_source';
  else if(c.agePolicy==='manual_exception')status='manual_exception';
  else if(c.birthYear==null&&c.baselineAge==null)status='unknown_birth';
  else if(hasBoth&&c.baselineAge!==c.baselineYear-c.birthYear)status='conflict';
  else if(c.aliveStatus==='unknown')status='unknown_life';
  else if(c.aliveStatus==='deceased'&&c.deathYear==null)status='unknown_death';
  else if(c.aliveStatus==='alive'&&c.deathYear!=null)status='conflict';
  else if(c.deathYear!=null&&c.birthYear!=null&&c.deathYear<c.birthYear)status='conflict';
  else status='ok';
  const b=c.birthYear??(c.baselineYear!=null&&c.baselineAge!=null?c.baselineYear-c.baselineAge:null);
  if(b!==null&&b<1)status='conflict';
  const base={as_of_year:y,life:c.aliveStatus};
  if(status!=='ok')return {...base,status,age:null};
  if(y<b)return {...base,status:'not_born',age:null};
  const eventYear=c.aliveStatus==='deceased'?Math.min(y,c.deathYear):y;
  const age=eventYear-b;
  if(age<0)return {...base,status:'not_born',age:null};
  const dead=c.aliveStatus==='deceased'&&y>=c.deathYear;
  return {...base,status:dead?'deceased':'ok',age,birth_year:b,death_year:c.deathYear??null,
    life:c.aliveStatus==='deceased'&&y<c.deathYear?'alive':c.aliveStatus};
}
