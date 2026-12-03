import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {fireEvent,render,screen,within} from '@testing-library/react';
import {normalizeLetter,LETTER_REGIONS,LETTER_OUTSIDE_REGION,type EditorLetter} from '@/lib/newspaper/letters';
import {CORMYR_REGIONS} from '../../scripts/firebase/cloud-relations-catalog.mjs';
import {NewspaperLettersDesk} from '@/components/newspaper/NewspaperLettersDesk';

// A rota nunca chega ao Firestore nestes casos: as recusas acontecem antes.
vi.mock('@/lib/firebase/admin.server',()=>({getFirebaseAdminServices:async()=>{throw Error('no firestore in test');}}));
const read=(path:string)=>readFileSync(path,'utf8');

describe('Cartas à Redação: validação compartilhada',()=>{
  it('usa as regiões do catálogo único mais "Além das fronteiras"',()=>{
    expect(LETTER_REGIONS).toEqual([...CORMYR_REGIONS,LETTER_OUTSIDE_REGION]);
  });
  it('normaliza espaços, quebras de linha e caracteres invisíveis',()=>{
    const r=normalizeLetter({characterName:' Sor​  Bran ',region:'Ferlin',
      text:'Prezada Redação,\r\n\r\n\r\n\r\nvi o arauto cair do cavalo na praça, diante de toda a gente.  \r\nAtenciosamente.'});
    expect(r).toEqual({ok:true,value:{characterName:'Sor Bran',region:'Ferlin',
      text:'Prezada Redação,\n\nvi o arauto cair do cavalo na praça, diante de toda a gente.\nAtenciosamente.'}});
  });
  it('recusa links e regiões fora da lista',()=>{
    expect(normalizeLetter({characterName:'Bran',region:'Ferlin',text:'Visitem www.golpe.com para ganhar ouro e terras do rei.'}))
      .toMatchObject({ok:false,code:'links_not_allowed'});
    expect(normalizeLetter({characterName:'Bran',region:'Narnia',text:'x'.repeat(60)}))
      .toMatchObject({ok:false,code:'invalid_region'});
  });
});

describe('Cartas à Redação: rota pública',()=>{
  beforeEach(()=>{
    vi.stubEnv('CORMYR_FIREBASE_PUBLIC_NEWSPAPER_ENABLED','true');
    vi.stubEnv('CORMYR_FIREBASE_SNAPSHOT_ID','a'.repeat(64));
    vi.stubEnv('FIRESTORE_EMULATOR_HOST','');
    vi.stubEnv('FIREBASE_AUTH_EMULATOR_HOST','');
  });
  afterEach(()=>vi.unstubAllEnvs());
  const post=(init:{headers?:Record<string,string>;body?:string}={})=>new Request('https://atlas.cormyr.com.br/api/public/newspaper-letters',
    {method:'POST',headers:{'content-type':'application/json',...init.headers},body:init.body??'{}'});
  it('recusa cookies, outra origem, tipo errado e corpo grande antes de tocar o Firestore',async()=>{
    const {handleLettersPost}=await import('@/routes/api/public/newspaper-letters');
    expect((await handleLettersPost(post({headers:{cookie:'session=1'}}))).status).toBe(403);
    expect((await handleLettersPost(post({headers:{origin:'https://evil.example'}}))).status).toBe(403);
    expect((await handleLettersPost(post({headers:{'sec-fetch-site':'cross-site'}}))).status).toBe(403);
    expect((await handleLettersPost(post({headers:{'content-type':'text/plain'}}))).status).toBe(415);
    expect((await handleLettersPost(post({body:'x'.repeat(12_001)}))).status).toBe(413);
    expect((await handleLettersPost(post({body:'{'}))).status).toBe(400);
  });
  it('GET não aceita parâmetros e o correio fecha sem a configuração pública',async()=>{
    const {handleLettersGet,handleLettersPost}=await import('@/routes/api/public/newspaper-letters');
    expect((await handleLettersGet(new Request('https://atlas.cormyr.com.br/api/public/newspaper-letters?todas=1'))).status).toBe(400);
    vi.stubEnv('CORMYR_FIREBASE_PUBLIC_NEWSPAPER_ENABLED','false');
    expect((await handleLettersPost(post())).status).toBe(503);
  });
});

describe('Cartas à Redação: acesso e regras',()=>{
  it('fila completa e decisões só para Editor-Chefe e Narrador, sem apagar cartas',()=>{
    const service=read('src/lib/firebase-workspace/service.ts');
    expect(service).toMatch(/if\(name==='newspaper_letters'\|\|name==='newspaper_letter_review'\)\{\s*if\(!editor\)denied\(\);/);
    const server=read('src/lib/newspaper/firebase-newspaper-letters.server.ts');
    expect(server).not.toMatch(/\.delete\(/);
  });
  it('as regras do Firestore continuam negando acesso direto do navegador',()=>{
    for(const file of ['firebase/firestore.rules','firebase/firestore.domain.rules']){
      const rules=read(file);
      expect(rules).not.toMatch(/newspaperLetter|campaignCloudRuntime/);
      expect(rules).toMatch(/match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
    }
  });
});

const letter=(over:Partial<EditorLetter>):EditorLetter=>({id:'a'.repeat(64),characterName:'Mestra Ilvara',region:'Crownlands',
  text:'Prezada Redação, o barão compra cavalos demais.',state:'pending',createdAt:'2026-12-01T10:00:00Z',
  reviewedAt:null,reviewNote:'',version:1,senderTag:'abc123',...over});

describe('Cartas à Redação: fila do Editor-Chefe',()=>{
  it('separa aguardando, publicadas e recusadas e aprova pela fila',async()=>{
    const onReview=vi.fn(async()=>undefined);
    render(<NewspaperLettersDesk loading={false} error={null} onRetry={()=>undefined} onReview={onReview} letters={[
      letter({}),
      letter({id:'b'.repeat(64),characterName:'Sor Bran',state:'approved',reviewedAt:'2026-12-01T12:00:00Z',version:2}),
      letter({id:'c'.repeat(64),characterName:'Velha Joss',state:'rejected',reviewedAt:'2026-12-01T13:00:00Z',version:2,
        reviewNote:'Ofensiva.'}),
    ]}/>);
    expect(screen.getByRole('tab',{name:/Aguardando\s*1/})).toHaveAttribute('aria-selected','true');
    expect(screen.getByRole('tab',{name:/Publicadas\s*1/})).toBeInTheDocument();
    const card=screen.getByRole('article',{name:'Carta de Mestra Ilvara'});
    fireEvent.click(within(card).getByRole('button',{name:'Aprovar e publicar'}));
    expect(onReview).toHaveBeenCalledWith(expect.objectContaining({characterName:'Mestra Ilvara'}),'approved','');
  });
  it('recusadas continuam visíveis e podem voltar à fila; não há botão de apagar',()=>{
    const onReview=vi.fn(async()=>undefined);
    render(<NewspaperLettersDesk loading={false} error={null} onRetry={()=>undefined} onReview={onReview}
      letters={[letter({state:'rejected',version:2,reviewNote:'Ofensiva.'})]}/>);
    fireEvent.click(screen.getByRole('tab',{name:/Recusadas/}));
    const card=screen.getByRole('article',{name:'Carta de Mestra Ilvara'});
    expect(within(card).getByDisplayValue('Ofensiva.')).toBeInTheDocument();
    expect(within(card).queryByRole('button',{name:/Excluir|Apagar/})).toBeNull();
    fireEvent.click(within(card).getByRole('button',{name:'Voltar à fila'}));
    expect(onReview).toHaveBeenCalledWith(expect.anything(),'pending','Ofensiva.');
  });
});
