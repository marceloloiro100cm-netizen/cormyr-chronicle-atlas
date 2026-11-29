import {describe,expect,it} from 'vitest';
import {canReadLetterAs,type MailDataset,type MailLetter} from './mail-page-contract';

const personOnly={
 id:'historical-individual-goldfin',sender_user_id:'narrator',
 sender_player_id:null,sender_name:'Narrador',recipient_house_id:null,
 recipient_player_id:'goldfin-player-a',origin_house_id:null,
 subject:'Carta individual',content:'Privado',created_at:'2026-11-01T12:00:00Z',
 delivered_at:'2026-11-01T12:00:00Z',deleted_at:null,
 publication_state:'delivered',delivery_week:2,creation_week:2,
 letter_number:null,letter_kind:'reservada',court_member_id:null,
 court_assignment:null,military_unit_id:null,batch_key:null,source:'imported',
} as MailLetter;
const people=[
 {id:'goldfin-player-a',user_id:'goldfin-user-a',roster_house_id:'goldfin',
  active:true,require_password_change:false},
 {id:'goldfin-player-b',user_id:'goldfin-user-b',roster_house_id:'goldfin',
  active:true,require_password_change:false},
];
const ds:MailDataset={
 letters:[personOnly],replies:[],receipts:[],players:people,
 memberships:[{player_id:'goldfin-player-a',house_id:'goldfin'},
  {player_id:'goldfin-player-b',house_id:'goldfin'}],
 houses:[{id:'goldfin',name:'Goldfin'}],rounds:[{number:3,status:'open'}],
 adminUserIds:new Set(['narrator']),
};
describe('Destinatário individual do acervo importado',()=>{
 it('somente o destinatário e o Narrador leem uma carta individual',()=>{
  expect(canReadLetterAs(ds,personOnly,'goldfin-user-a')).toBe(true);
  expect(canReadLetterAs(ds,personOnly,'goldfin-user-b')).toBe(false);
  expect(canReadLetterAs(ds,personOnly,'narrator')).toBe(true);
 });
 it('correspondência da Casa continua compartilhada com membros autorizados',()=>{
  const addressedToHouse={...personOnly,recipient_player_id:null,recipient_house_id:'goldfin'};
  expect(canReadLetterAs(ds,addressedToHouse,'goldfin-user-a')).toBe(true);
  expect(canReadLetterAs(ds,addressedToHouse,'goldfin-user-b')).toBe(true);
 });
});
