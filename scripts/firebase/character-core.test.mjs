import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAgeState,requireNarrator,CharacterError} from './character-core.mjs';

const U1='11111111-1111-4111-8111-111111111111',U2='22222222-2222-4222-8222-222222222222',
  U3='33333333-3333-4333-8333-333333333333';
const R='justificativa longa';
const he=h=>h==='h1';
const code=fn=>{try{fn();}catch(e){assert.ok(e instanceof CharacterError);return e.code;}return null;};

test('narrator only',()=>{
  assert.equal(code(()=>requireNarrator({active:true,profile:'jogador',admin:false})),'denied');
  assert.doesNotThrow(()=>requireNarrator({active:true,profile:'narrador',admin:true}));
});
test('age state follows the SQL gates',()=>{
  const c={reviewStatus:'reviewed',confidence:'confirmed',agePolicy:'year_turn',birthYear:1500,
    aliveStatus:'alive',deathYear:null,baselineAge:null,baselineYear:null};
  assert.deepEqual(characterAgeState(c,1520,1),{as_of_year:1520,life:'alive',status:'ok',age:20,birth_year:1500,death_year:null});
  assert.equal(characterAgeState(c,1520,0).status,'pending_source');
  assert.equal(characterAgeState({...c,reviewStatus:'pending'},1520,1).status,'pending_review');
  assert.equal(characterAgeState(c,1490,1).status,'not_born');
  const d={...c,aliveStatus:'deceased',deathYear:1510};
  assert.equal(characterAgeState(d,1520,1).age,10);assert.equal(characterAgeState(d,1520,1).status,'deceased');
  assert.equal(characterAgeState(d,1505,1).life,'alive');
  assert.equal(characterAgeState({...c,aliveStatus:'alive',deathYear:1510},1520,1).status,'conflict');
});
