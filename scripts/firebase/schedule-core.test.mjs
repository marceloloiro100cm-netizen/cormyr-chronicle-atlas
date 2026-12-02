import test from 'node:test';
import assert from 'node:assert/strict';
import {isCampaignDate,requireNarrator,ScheduleError} from './schedule-core.mjs';

const ID='11111111-1111-4111-8111-111111111111';
const code=fn=>{try{fn();}catch(e){assert.ok(e instanceof ScheduleError);return e.code;}return null;};

test('campaign dates: regular, festivals and invalid',()=>{
  assert.equal(isCampaignDate('1520-03-10'),true);
  assert.equal(isCampaignDate('1520-F-midwinter'),true);
  assert.equal(isCampaignDate('1521-F-shieldmeet'),false); // leap years only
  assert.equal(isCampaignDate('1520-13-01'),false);
  assert.equal(isCampaignDate('x'),false);
});
test('narrator only; active access only',()=>{
  assert.equal(code(()=>requireNarrator({active:true,profile:'jogador',admin:false})),'denied');
  assert.equal(code(()=>requireNarrator(null)),'denied');
});
