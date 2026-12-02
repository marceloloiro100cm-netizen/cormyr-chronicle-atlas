import {describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {analyzeRegionalGeneralMail,createFirebaseRegionalMailSync} from './firebase-regional-mail-sync';
import {projectCloudLetters} from './firebase-operational-mail';
import {canReadLetterAs} from './mail-page-contract';
import {privateMediaTokens} from '../firebase-workspace/private-media-core';

const SNAP='a'.repeat(64);
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');

const DC_HOUSES=['ashkar','fewmerry','goldfin','grantass'];
const HL_HOUSES=['erdenor','everlost','harcourt','silversky'];

const housesFixture=[
  ...DC_HOUSES.map(id=>({id,name:id[0]!.toUpperCase()+id.slice(1),region:'Dragon Coast',active:true,season:2})),
  {id:'susfridun',name:'Susfridun',region:'Dragon Coast',active:true,season:2},
  ...HL_HOUSES.map(id=>({id,name:id[0]!.toUpperCase()+id.slice(1),region:'Horselands',active:true,season:2})),
];

const mkLetter=(over:Record<string,unknown>)=>({
  id:'L-'+Math.random().toString(36).slice(2,10),
  source:'imported',
  sender_user_id:'gm-uid',
  sender_player_id:null,
  sender_name:'Narrador',
  signed_by:null,
  origin_house_id:null,
  recipient_house_id:'ashkar',
  recipient_player_id:null,
  subject:'Edito da Costa do Dragão',
  content:'Texto completo.\n\n[cormyr-image:legacy/edito-dc.png|Mapa da Costa]',
  created_at:'2026-10-20T12:00:00.000Z',
  delivered_at:'2026-10-20T12:00:00.000Z',
  deleted_at:null,
  publication_state:'delivered',
  creation_week:1,
  delivery_week:1,
  letter_kind:'geral',
  batch_key:'batch-dc-1',
  campaign_date:'1522-09-01',
  conversation_id:null,
  reply_to_id:null,
  ...over,
});

describe('analyzeRegionalGeneralMail',()=>{
  it('identifica somente missivas Gerais enviadas às 4 Casas de Dragon Coast, excluindo parciais, privadas e Horselands',()=>{
    const legacyImg='letters/costa-mapa.png';
    const cloudImg=`private/${SNAP}/gm-uid/00000000-0000-4000-8000-000000000001.png`;
    const letters=[
      // 1) Imported regional general to all 4 DC houses (with legacy image + date + signature)
      ...DC_HOUSES.map(h=>mkLetter({
        id:'imp-dc1-'+h,
        recipient_house_id:h,
        subject:'Bloqueio Naval em Marsember',
        content:`Aviso geral da costa.\n[cormyr-image:${legacyImg}|Navios no porto]`,
        signed_by:'Almirantado de Marsember',
        campaign_date:'1522-09-05',
        creation_week:1,
        delivery_week:1,
        batch_key:'dc-sem1-bloqueio',
      })),
      // 2) Cloud regional general to all 4 DC houses (with cloud private image)
      ...DC_HOUSES.map(h=>mkLetter({
        id:hash('cloud-dc2-'+h),
        source:'firebase-cloud',
        recipient_house_id:h,
        subject:'Tempestade de Marpenoth',
        content:`Ventos fortes na Costa do Dragão.\n[cormyr-image:${cloudImg}|Tempestade]`,
        campaign_date:'1522-10-12',
        creation_week:2,
        delivery_week:2,
        batch_key:'dc-sem2-tempestade',
      })),
      // 3) Global imported broadcast (recipient_house_id: null) -> already visible automatically
      mkLetter({
        id:'imp-global-1',
        recipient_house_id:null,
        recipient_player_id:null,
        subject:'Proclamação Real da Coroa',
        content:'A todos os nobres de Cormyr.',
        campaign_date:'1522-09-01',
        creation_week:1,
        delivery_week:1,
        batch_key:null,
      }),
      // 4) EXCLUDED: Only 3/4 Dragon Coast houses (partial)
      ...['ashkar','fewmerry','goldfin'].map(h=>mkLetter({
        id:'partial-'+h,
        recipient_house_id:h,
        subject:'Acordo secreto de três Casas',
        content:'Só três casas receberam.',
        batch_key:'partial-3',
      })),
      // 5) EXCLUDED: Private individual letter to Ashkar
      mkLetter({
        id:'priv-ashkar',
        recipient_house_id:'ashkar',
        subject:'Segredo de Ashkar',
        content:'Confidencial.',
        letter_kind:'reservada',
        batch_key:null,
      }),
      // 6) EXCLUDED: Horselands regional general (0/4 Dragon Coast)
      ...HL_HOUSES.map(h=>mkLetter({
        id:'hl-'+h,
        recipient_house_id:h,
        subject:'Incursão nas Estepes',
        content:'Somente Horselands.',
        batch_key:'hl-sem1',
      })),
      // 7) EXCLUDED: Player reply on a DC general letter
      mkLetter({
        id:'reply-ashkar',
        origin_house_id:'ashkar',
        recipient_house_id:null,
        subject:'Re: Bloqueio Naval em Marsember',
        content:'Resposta privada de Ashkar.',
        letter_kind:'reservada',
        batch_key:null,
      }),
    ];

    const analysis=analyzeRegionalGeneralMail({
      targetHouseId:'susfridun',
      houses:housesFixture,
      players:[],
      memberships:[],
      letters,
      openRound:3,
      snapshotId:SNAP,
    });

    expect(analysis.targetHouse).toMatchObject({id:'susfridun',name:'Susfridun',region:'Dragon Coast',groupId:'1'});
    expect(analysis.peerHouses.map(p=>p.id)).toEqual(['ashkar','fewmerry','goldfin','grantass']);
    expect(analysis.summary).toEqual({
      totalGeneral:3,
      pendingGeneral:2,
      alreadyReceived:0,
      alreadyVisibleGlobal:1,
      optionalReservedMatches:0,
      pendingImages:2,
    });

    const subjects=analysis.items.map(i=>({subject:i.subject,status:i.status,kind:i.kind,imgs:i.images.length}));
    expect(subjects).toEqual([
      {subject:'Proclamação Real da Coroa',status:'already_visible_global',kind:'global_general',imgs:0},
      {subject:'Bloqueio Naval em Marsember',status:'pending',kind:'regional_general',imgs:1},
      {subject:'Tempestade de Marpenoth',status:'pending',kind:'regional_general',imgs:1},
    ]);
    expect(analysis.items[1]?.signedBy).toBe('Almirantado de Marsember');
    expect(analysis.items[1]?.campaignDate).toBe('1522-09-05');
    expect(analysis.items[1]?.images[0]).toEqual({path:legacyImg,caption:'Navios no porto',kind:'legacy'});
    expect(analysis.items[2]?.images[0]).toEqual({path:cloudImg,caption:'Tempestade',kind:'cloud'});
  });

  it('marca como já recebida quando Susfridun já possui a missiva (evita duplicação)',()=>{
    const letters=[
      ...DC_HOUSES.map(h=>mkLetter({id:'dc-'+h,recipient_house_id:h,batch_key:'dc-batch-1'})),
      mkLetter({id:'dc-susfridun',recipient_house_id:'susfridun',batch_key:'dc-batch-1'}),
    ];
    const analysis=analyzeRegionalGeneralMail({
      targetHouseId:'susfridun',
      houses:housesFixture,
      players:[],
      memberships:[],
      letters,
      openRound:3,
      snapshotId:SNAP,
    });
    expect(analysis.summary.pendingGeneral).toBe(0);
    expect(analysis.summary.alreadyReceived).toBe(1);
    expect(analysis.items[0]?.status).toBe('already_received');
    expect(analysis.items[0]?.defaultSelected).toBe(false);
  });
});

describe('createFirebaseRegionalMailSync (entrega transacional + compatibilidade com projectCloudLetters e mídia)',()=>{
  function makeFixture(){
    const docs=new Map<string,Record<string,unknown>>();
    const set=(path:string,data:Record<string,unknown>)=>docs.set(path,structuredClone(data));
    const snapOf=(path:string)=>({
      id:path.split('/').pop()!,
      exists:docs.has(path),
      data:()=>structuredClone(docs.get(path)),
    });
    const makeDocRef=(path:string)=>({
      id:path.split('/').pop()!,
      path,
      get:async()=>snapOf(path),
      collection:(sub:string)=>makeColRef(`${path}/${sub}`),
    });
    const makeColRef=(path:string)=>{
      const list=()=>[...docs.entries()]
        .filter(([k])=>k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/'))
        .sort(([a],[b])=>a.localeCompare(b))
        .map(([k])=>snapOf(k));
      const queryObj=(items:ReturnType<typeof list>)=>({
        orderBy:()=>queryObj(items),
        limit:(n:number)=>queryObj(items.slice(0,n)),
        startAfter:(cursor:any)=>{
          const idx=items.findIndex(x=>x.id===cursor.id);
          return queryObj(idx>=0?items.slice(idx+1):[]);
        },
        get:async()=>({docs:items,size:items.length}),
      });
      return {
        doc:(id:string)=>makeDocRef(`${path}/${id}`),
        get:async()=>{const items=list();return {docs:items,size:items.length};},
        orderBy:()=>queryObj(list()),
        limit:(n:number)=>queryObj(list().slice(0,n)),
      };
    };
    const db={
      collection:(name:string)=>makeColRef(name),
      runTransaction:async(fn:(tx:any)=>Promise<any>)=>{
        const pendingWrites:{path:string;data:Record<string,unknown>}[]=[];
        const tx={
          get:async(ref:any)=>snapOf(ref.path),
          create:(ref:any,data:Record<string,unknown>)=>{
            if(docs.has(ref.path))throw new Error('already_exists');
            pendingWrites.push({path:ref.path,data:structuredClone(data)});
          },
        };
        const out=await fn(tx);
        for(const w of pendingWrites)docs.set(w.path,w.data);
        return out;
      },
    };
    const auth={
      verifyIdToken:async(t:string)=>t==='gm-valid-token'?{uid:'gm-uid'}:(()=>{throw new Error('bad');})(),
      getUser:async(uid:string)=>({uid,disabled:false}),
    };

    // Approved runtime + narrator access + calendar
    set(`migrationDomainStage/${SNAP}/access/gm-uid`,{
      userId:'gm-uid',profile:'narrador',admin:true,active:true,requirePasswordChange:false,
    });
    set(`campaignCloudRuntime/${SNAP}`,{
      status:'active',private:true,sourceSnapshotId:SNAP,openRound:3,
      sourceSnapshotReconciled:true,applicationEnabled:true,
      calendarVersion:1,mailWriteApproved:true,
    });
    set(`campaignMailRuntime/${SNAP}`,{
      status:'active',private:true,sourceSnapshotId:SNAP,openRound:3,
      sourceLiveReconciled:true,applicationEnabled:true,mailEnabled:true,
      calendarVersion:1,
    });
    set(`migrationTimeEngineStage/${SNAP}/calendar/current`,{
      version:1,year:1522,month:9,day:21,festival:null,
    });

    // Imported workspace tables
    set(`campaignWorkspaceImports/${SNAP}`,{status:'complete',private:true,sourceSnapshotId:SNAP});
    const seedTable=(table:string,rows:Record<string,unknown>[])=>{
      set(`campaignWorkspaceImports/${SNAP}/tables/${table}`,{
        table,rowCount:rows.length,
      });
      rows.forEach((row,i)=>set(`campaignWorkspaceImports/${SNAP}/tables/${table}/rows/r${i}`,{row}));
    };
    seedTable('campaign_houses',housesFixture.filter(h=>h.id!=='susfridun'));
    seedTable('campaign_players',[]);
    const legacyImg='letters/aviso-costa.png';
    seedTable('campaign_letters',DC_HOUSES.map(h=>mkLetter({
      id:'imp-dc-'+h,
      recipient_house_id:h,
      subject:'Chamado da Costa do Dragão',
      content:`Texto integral da missiva.\n[cormyr-image:${legacyImg}|Brasão da Frota]`,
      signed_by:'Chancelaria da Costa',
      campaign_date:'1522-09-10',
      creation_week:1,
      delivery_week:1,
      batch_key:'dc-call-1',
    })));

    // Operational Susfridun house
    set(`campaignCloudRuntime/${SNAP}/operationalHouses/${hash('house:susfridun')}`,{
      sourceId:'susfridun',name:'Susfridun',region:'Dragon Coast',narrationGroup:'1',
      lordName:'Lorde Susfridun',castle:null,motto:'Our Fist Is Your Instrument',crest:null,
      active:true,season:2,sourceSnapshotId:SNAP,createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z',
    });

    const sync=createFirebaseRegionalMailSync({
      db,auth,snapshotId:SNAP,projectId:'cormyr',enabled:true,
      clock:()=>'2026-12-02T02:00:00.000Z',
    });
    return {docs,sync,legacyImg};
  }

  it('entrega missivas gerais pendentes com texto, data, assinatura e imagem preservados, idempotente e legível por Susfridun',async()=>{
    const {docs,sync,legacyImg}=makeFixture();
    const analysis=await sync.analyze('gm-valid-token','susfridun');
    expect(analysis.summary.pendingGeneral).toBe(1);
    const key=analysis.items[0]!.key;

    const delivered=await sync.deliver('gm-valid-token',{houseId:'susfridun',keys:[key]});
    expect(delivered).toMatchObject({
      houseId:'susfridun',
      houseName:'Susfridun',
      deliveredCount:1,
      skippedCount:0,
      totalImagesPreserved:1,
    });

    // Verify stored Cloud letter passes projectCloudLetters strictly with letter_kind === 'geral'
    const letterId=delivered.deliveredIds[0]!;
    const raw=docs.get(`campaignCloudRuntime/${SNAP}/letters/${letterId}`)!;
    const projected=projectCloudLetters([{id:letterId,data:()=>raw}],SNAP,3);
    expect(projected).toHaveLength(1);
    expect(projected[0]).toMatchObject({
      id:letterId,
      recipient_house_id:'susfridun',
      origin_house_id:null,
      letter_kind:'geral',
      sender_name:'Chancelaria da Costa',
      campaign_date:'1522-09-10',
      creation_week:1,
      delivery_week:1,
      publication_state:'delivered',
      batch_key:'dc-call-1',
    });
    expect(privateMediaTokens(String(projected[0]!['content']))).toEqual([legacyImg]);

    // Verify Casa Susfridun player can read the delivered letter via canReadLetterAs
    const readable=canReadLetterAs({
      letters:projected as any,
      replies:[],
      receipts:[],
      players:[{id:'player-davi',user_id:'davi-uid',roster_house_id:'susfridun',active:true,require_password_change:false}],
      memberships:[{player_id:'player-davi',house_id:'susfridun'}],
      houses:[{id:'susfridun',name:'Susfridun'}],
      rounds:[{number:3,status:'open'}],
      adminUserIds:new Set(['gm-uid']),
    },projected[0] as any,'davi-uid');
    expect(readable).toBe(true);

    // Re-running analyze reports 0 pending, 1 already_received
    const after=await sync.analyze('gm-valid-token','susfridun');
    expect(after.summary.pendingGeneral).toBe(0);
    expect(after.summary.alreadyReceived).toBe(1);

    // Re-running deliver is 100% idempotent
    const second=await sync.deliver('gm-valid-token',{houseId:'susfridun',keys:[key]});
    expect(second.deliveredCount).toBe(0);
    expect(second.skippedCount).toBe(1);
  });
});
