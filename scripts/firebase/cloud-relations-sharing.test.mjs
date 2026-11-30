import assert from 'node:assert/strict';
import {describe,it} from 'node:test';
import {
  parseBulletin,parseBulletinWithdrawal,parsePlayerProposal,parseReview,
  publicBulletin,proposalForOwner,proposalForNarrator,
} from './cloud-relations-sharing.mjs';

const key='publish_valid_key_001';
const bulletin={
  action:'publishBulletin',sourceHouseId:'h-a',targetHouseId:'h-b',
  type:'treaty',title:'Trégua de fronteira',
  summary:'Os arautos anunciaram uma trégua nas estradas do reino.',
  requestKey:key,expectedVersion:0,
};
const proposal={
  action:'submitPlayerProposal',houseId:'h-a',targetHouseId:'h-b',
  type:'contact',title:'Abrir diálogo',
  message:'Solicitamos audiência diplomática no próximo conselho.',
  requestKey:key,
};
describe('Teia compartilhada: contratos isolados e projeções sem vazamentos',()=>{
  it('requires explicit authored public text and rejects extra private fields',()=>{
    const parsed=parseBulletin(bulletin);
    assert.deepEqual(parsed,{
      sourceHouseId:'h-a',targetHouseId:'h-b',type:'treaty',
      title:bulletin.title,summary:bulletin.summary,
    });
    for(const bad of [
      {...bulletin,secret:true},
      {...bulletin,sourceHouseId:'..'},
      {...bulletin,targetHouseId:'h-a'},
      {...bulletin,title:'No'},
      {...bulletin,summary:'hidden'},
      {...bulletin,type:'espionage'},
      {...bulletin,expectedVersion:1},
    ])assert.throws(()=>parseBulletin(bad),/invalid_public_bulletin/);
  });
  it('projects only approved public fields regardless of untrusted Firestore extras',()=>{
    const raw={...parseBulletin(bulletin),schemaVersion:1,state:'published',
      id:'bulletin-1',publishedAt:'2026-11-30T18:00:00Z',
      secretNarratorNote:'never-export-note',internalDossier:'never-export-spy',
      actorUid:'never-export-uid',privateTerms:'never-export-terms'};
    const projected=publicBulletin(raw);
    assert.deepEqual(Object.keys(projected).sort(),
      ['id','sourceHouseId','targetHouseId','type','title','summary','publishedAt'].sort());
    assert.ok(!JSON.stringify(projected).includes('never-export'));
    for(const state of ['withdrawn','draft']){
      assert.throws(()=>publicBulletin({...raw,state}),/invalid_public_bulletin_source/);
    }
    assert.throws(()=>publicBulletin({...raw,id:'..'}),/invalid_public_bulletin_source/);
    assert.throws(()=>publicBulletin({...raw,summary:'bad'}),/invalid_public_bulletin_source/);
  });
  it('scopes player requests and strips private fields from author response',()=>{
    const clean=parsePlayerProposal(proposal);
    assert.deepEqual(clean,{houseId:'h-a',targetHouseId:'h-b',
      type:'contact',title:proposal.title,message:proposal.message});
    const document={...clean,id:'proposal-1',schemaVersion:1,
      createdBy:'uid-jogador',status:'pending',version:1,
      createdAt:'2026-11-30T18:00:00Z',agent:'secret-agent',
      narratorInternalNote:'secret-investigation'};
    const own=proposalForOwner(document,'uid-jogador');
    assert.equal(own.reply,null);
    assert.ok(!JSON.stringify(own).includes('secret'));
    assert.ok(!JSON.stringify(own).includes('uid-jogador'));
    assert.equal(own.reviewedAt,null);
    const answered=proposalForOwner({...document,status:'acknowledged',
      reviewedAt:'2026-11-30T19:00:00Z',reviewedCampaignDate:'1522-10-21',
      reply:'Foi recebida a proposta, sem gerar tratado automaticamente.',
      forbiddenSpyDetails:'never-reveal-espionage'},'uid-jogador');
    assert.equal(answered.reviewedCampaignDate,'1522-10-21');
    assert.equal(answered.reviewedAt,'2026-11-30T19:00:00Z');
    assert.ok(!JSON.stringify(answered).includes('never-reveal'));
    const gm=proposalForNarrator(document);
    assert.equal(gm.createdBy,'uid-jogador');
    assert.throws(()=>proposalForOwner(document,'uid-other'),
      /invalid_diplomatic_proposal_source/);
    assert.throws(()=>proposalForOwner({...document,status:'invalid'},'uid-jogador'),
      /invalid_diplomatic_proposal_source/);
    for(const bad of [
      {...proposal,role:'narrador'}, {...proposal,houseId:'h-b'},
      {...proposal,message:'few'}, {...proposal,type:'spy'},
    ])assert.throws(()=>parsePlayerProposal(bad),/invalid_player_diplomatic_proposal/);
  });
  it('requires versioned narrator withdrawal and written proposal review',()=>{
    assert.deepEqual(parseBulletinWithdrawal({
      action:'withdrawBulletin',id:'bulletin-1',expectedVersion:1,
      requestKey:key,reason:'A notícia já não é pública',
    }),{id:'bulletin-1',reason:'A notícia já não é pública'});
    assert.throws(()=>parseBulletinWithdrawal({
      action:'withdrawBulletin',id:'bulletin-1',expectedVersion:0,
      requestKey:key,reason:'Motivo suficiente',
    }),/invalid_public_bulletin_withdrawal/);
    assert.deepEqual(parseReview({action:'reviewPlayerProposal',id:'proposal-1',
      decision:'acknowledged',reply:'Proposta recebida e analisada.',
      requestKey:key,expectedVersion:1,
    }),{id:'proposal-1',decision:'acknowledged',
      reply:'Proposta recebida e analisada.'});
    assert.throws(()=>parseReview({action:'reviewPlayerProposal',id:'proposal-1',
      decision:'approved_and_published',reply:'Aprovado e publicado',
      requestKey:key,expectedVersion:1,
    }),/invalid_diplomatic_review/);
  });
});
