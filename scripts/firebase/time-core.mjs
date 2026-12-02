import {UUID} from './validators.mjs';
/**
 * Pure Hub Temporal engine (port of 0060 publish_campaign_time_change and
 * 0065 preview_house_time_impacts / apply_calendar_months). No I/O: the
 * service feeds current state and persists the returned writes atomically.
 */
import {createHash} from 'node:crypto';
import {previewTimeChange,absoluteMonth,monthOfCalendar,calendarOrdinal,
  TimeError} from './harptos-core.mjs';
import {applyNobleHouseOperation} from './noble-house-core.mjs';

export {TimeError};
const UINT=/^[0-9]{1,6}$/,SINT=/^-?[0-9]{1,6}$/;
const FESTIVAL_MONTH={midwinter:0,greengrass:3,midsummer:6,shieldmeet:6,highharvestide:8,'feast-moon':10};
const fail=(code,m)=>{throw new TimeError(code,m);};
// jsonb ->> semantics: text of scalars, JSON text of containers, NULL for null.
const txt=v=>v==null?null:typeof v==='object'?JSON.stringify(v):String(v);
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const RULE='Lote 9 · reconciliacao absoluta e atomica de meses de Harptos; sem renda/fortuna automatica';

function sheetStructureOk(houseId,state){
  return isObj(state)&&txt(state.schemaVersion)==='1'&&txt(state.houseId)===houseId&&
    UINT.test(txt(state.month)??'')&&Array.isArray(state.holdings)&&Array.isArray(state.projects);
}
const buildingProjectBad=p=>
  !UINT.test(txt(p.start)??'')||!UINT.test(txt(p.duration)??'')||
  !SINT.test(txt(p.modifier)??'0')||p.holdingId==null;
const dueDate=p=>Number(txt(p.start))+Number(txt(p.duration))+Number(txt(p.modifier)??'0');

function targetParts(date){
  const year=Number(date.slice(0,4));
  if(date.slice(5,7)==='F-'){const f=date.slice(7);return {year,month:FESTIVAL_MONTH[f],day:30,festival:f};}
  return {year,month:Number(date.slice(5,7))-1,day:Number(date.slice(8,10)),festival:null};
}
const signatureOf=r=>createHash('sha256').update(JSON.stringify({
  version:r.version,mode:r.mode,date:r.date??null,count:r.count??1,
  reason:r.reason??'',backdate:r.allowBackdate===true})).digest('hex');
