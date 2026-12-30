/**
 * Só para testes: Firestore e Auth de mentira com a campanha montada como em produção
 * (estágio importado, runtime ativo e fichas de acesso), sem emulador e sem rede.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const SNAP='a'.repeat(64);
export const MINUTE=60_000;
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const hash=s=>createHash('sha256').update(s).digest('hex');

/** Firestore de mentira: guarda por caminho, anota tudo o que foi lido e gravado. */
export function fakeFirestore(seed=[]){
  const documents=new Map(seed),touched=new Set();
  const snapshot=(path)=>({exists:documents.has(path),id:path.split('/').at(-1),ref:doc(path),data:()=>clone(documents.get(path))});
  const put=(path,value)=>{
    assert.ok(!JSON.stringify(value,(k,v)=>v===undefined?'__undefined__':v).includes('__undefined__'),'Firestore recusa undefined');
    documents.set(path,clone(value));
  };
  function doc(path){
    return {path,id:path.split('/').at(-1),collection:name=>collection(path+'/'+name),
      get:async()=>{touched.add('r '+path);return snapshot(path);},
      set:async v=>{touched.add('w '+path);put(path,v);},
      delete:async()=>{touched.add('w '+path);documents.delete(path);}};
  }
  function collection(path,order=null,max=Infinity){
    return {path,doc:id=>doc(path+'/'+id),
      orderBy:(field,direction='asc')=>collection(path,{field,direction},max),
      limit:n=>collection(path,order,n),where:()=>{throw Error('consulta com where pediria índice');},
      get:async()=>{
        touched.add('r '+path);
        let docs=[...documents.keys()].filter(p=>p.startsWith(path+'/')&&p.slice(path.length+1).split('/').length===1).map(snapshot);
        if(order)docs.sort((a,b)=>{const x=a.data()[order.field],y=b.data()[order.field];return (x<y?-1:x>y?1:0)*(order.direction==='desc'?-1:1);});
        docs=docs.slice(0,max);return {docs,size:docs.length};
      }};
  }
  const db={collection:name=>collection(name),
    batch(){const list=[];return {delete:r=>list.push(r),commit:async()=>{for(const r of list)await r.delete();}};},
    async runTransaction(fn){
      const writes=[];let wrote=false;
      const result=await fn({
        get:async r=>{assert.equal(wrote,false,'leitura depois de gravação na transação');return r.get();},
        set:(r,v)=>{wrote=true;writes.push(()=>r.set(v));},delete:r=>{wrote=true;writes.push(()=>r.delete());},
      });
      for(const write of writes)await write();
      return result;
    }};
  return {db,documents,touched};
}

const access=(uid,over={})=>['migrationDomainStage/'+SNAP+'/access/'+uid,{userId:uid,profile:'jogador',admin:false,active:true,
  requirePasswordChange:false,playerId:'player-'+uid,memberHouseIds:['house-a'],editHouseIds:[],...over}];
/** ana e bia jogam na campanha, gm narra, senha entra com e-mail, inativa perdeu o acesso, nova ainda não trocou a senha. */
export const campaignSeed=()=>[
  ['migrationDomainStage/'+SNAP,{status:'complete',private:true}],['migrationAuthStage/'+SNAP,{status:'complete',private:true}],
  ['campaignCloudRuntime/'+SNAP,{status:'active',private:true,applicationEnabled:true,sourceSnapshotId:SNAP,sourceSnapshotReconciled:true}],
  ['migrationDomainStage/'+SNAP+'/houses/'+hash('house:house-a'),{sourceId:'house-a',active:true,season:2}],
  access('ana'),access('bia'),access('senha'),access('inativa',{active:false}),access('nova',{requirePasswordChange:true}),
  access('gm',{profile:'narrador',admin:true,playerId:null,memberHouseIds:[]}),
];
const identity=(uid,provider='google.com')=>({uid,email:uid+'@example.test',name:'Nome Civil '+uid,picture:'https://example.test/foto-'+uid,
  firebase:{sign_in_provider:provider,identities:provider==='google.com'?{'google.com':['1']}:{email:['x']}}});

/** Tokens: credencial-<conta>. O cookie de sessão é assinado aqui e vence como o de verdade. */
export function fakeAuth(clock,{semPermissao=false}={}){
  const users=new Map(['ana','bia','gm','inativa','nova','estranha'].map(u=>[u,identity(u)]));
  users.set('senha',identity('senha','password'));users.set('anonima',identity('anonima','anonymous'));
  const revoked=new Set(),cookies=new Map();let calls=0;
  const known=uid=>{const u=users.get(uid);if(!u||revoked.has(uid))throw Error('conta revogada');return u;};
  return {users,revoked,calls:()=>calls,
    verifyIdToken:async(token,check)=>{assert.equal(check,true);calls++;return known(/^credencial-([a-z]+)$/.exec(token)?.[1]);},
    getUser:async uid=>({uid,disabled:revoked.has(uid)}),
    createSessionCookie:async(token,{expiresIn})=>{
      if(semPermissao)throw Error('PERMISSION_DENIED');
      const {uid}=known(/^credencial-([a-z]+)$/.exec(token)?.[1]),value=`sessao.${uid}.${cookies.size}.assinada`;
      cookies.set(value,{uid,until:clock.t+expiresIn});return value;
    },
    verifySessionCookie:async(value,check)=>{
      assert.equal(check,true);calls++;
      const c=cookies.get(value);if(!c||clock.t>=c.until)throw Error('cookie inválido ou vencido');return known(c.uid);
    }};
}
