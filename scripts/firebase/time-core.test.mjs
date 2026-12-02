import test from 'node:test';
import assert from 'node:assert/strict';
import {TimeError} from './time-core.mjs';

const K='11111111-1111-4111-8111-111111111111';
const cal={year:1520,month:0,day:15,festival:null,autoAdvance:true,version:4,publishedWeek:9,publishedAt:null};
const base=12*1520; // absolute month of the calendar above
const sheet=(h,o={},v=1)=>({houseId:h,version:v,state:{houseId:h,schemaVersion:1,phase:'active',month:base,
  holdings:[],projects:[],...o}});
const code=fn=>{try{fn();}catch(e){assert.ok(e instanceof TimeError);return e.code;}return null;};
let n=0;const newKey=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
