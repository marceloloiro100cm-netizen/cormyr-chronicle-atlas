import assert from 'node:assert/strict';
import {describe,it} from 'node:test';
import {
  parseBulletin,parseBulletinWithdrawal,parsePlayerProposal,parseReview,
  publicBulletin,proposalForOwner,proposalForNarrator,
  parseForwardPlayerProposal,parseForwardReply,forwardForRecipient,forwardForNarrator,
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
  it('encaminha somente texto redigido pelo Narrador e remove dados internos da projeção',()=>{
    const input={action:'forwardPlayerProposal',proposalId:'proposal-1',
      expectedVersion:1,title:'Convite privado',
      summary:'Esta Casa está convidada a responder ao Conselho sobre uma audiência.',
      requestKey:key};
    assert.equal(parseForwardPlayerProposal(input).proposalId,'proposal-1');
    assert.throws(()=>parseForwardPlayerProposal({...input,originalMessage:'segredo'}),
      /invalid_diplomatic_forward/);
    assert.throws(()=>parseForwardPlayerProposal({...input,expectedVersion:0}),
      /invalid_diplomatic_forward/);
    const raw={id:'forward-1',sourceProposalId:'proposal-1',
      sourceHouseId:'h-a',targetHouseId:'h-b',title:input.title,
      summary:input.summary,status:'awaiting',schemaVersion:1,
      version:1,forwardedBy:'uid-narrador',createdAt:'2026-11-30T20:00:00Z',
      spyNotes:'never-forward-this',rawPlayerMessage:'never-forward-this'};
    const projected=forwardForRecipient(raw,'h-b');
    assert.equal(projected.sourceHouseId,'h-a');
    assert.ok(!JSON.stringify(projected).includes('never-forward'));
    assert.ok(!JSON.stringify(projected).includes('proposal-1'));
    assert.ok(!JSON.stringify(projected).includes('uid-narrador'));
    assert.throws(()=>forwardForRecipient(raw,'h-a'),/invalid_diplomatic_forward_source/);
    assert.equal(forwardForNarrator(raw).sourceProposalId,'proposal-1');
    const reply={action:'respondForwarded',id:'forward-1',expectedVersion:1,
      reply:'Nossa Casa pode comparecer ao encontro.',requestKey:key};
    assert.equal(parseForwardReply(reply).reply,reply.reply);
    assert.throws(()=>parseForwardReply({...reply,forgedRole:'narrador'}),
      /invalid_diplomatic_forward_reply/);
  });

});
