import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {importGameBuild,readDeniedTerms,textProblems} from './import-game-build.mjs';

const WEBP=Buffer.concat([Buffer.from('RIFF0000WEBP'),Buffer.alloc(64)]);
const LAYER=new URL('./game-account/',import.meta.url);
const INDEX='<!DOCTYPE html>\n<html><head><meta charset="utf-8">\n</head><body>\n<script src="js/assets-data.js"></script>\n<script src="js/principal.js"></script>\n</body></html>';
function setup(){
  const base=mkdtempSync(join(tmpdir(),'copia-jogo-')),game=join(base,'jogo'),site=join(base,'site');
  for(const d of ['js','css','assets/art','assets/licenses','testes','tools','docs'])mkdirSync(join(game,d),{recursive:true});
  mkdirSync(join(site,'src/server/firebase'),{recursive:true});cpSync(LAYER,join(site,'scripts/game-account'),{recursive:true});
  const put=(path,data)=>writeFileSync(join(game,path),data);
  put('index.html',INDEX);put('LICENSE','GPL. Contato: licencas@example.org');put('css/estilo.css','body{color:red}');
  // Os ícones que as conquistas usam, no formato em que o jogo os guarda.
  const icons=['recrutas','espiar','hospital','bandeira','conselho','muralha','livro','materiais','ouro','oficina','pergaminho','gelo'];
  put('js/assets-data.js',`window.ASSETS={"arquivos": ["art/usada.webp","art/sobra.webp"],"simbolos":"${icons.map(i=>`<symbol id=\\"i-${i}\\"></symbol>`).join('')}"};`);
  put('js/principal.js',"window.JOGO={capa:'art/usada'};");
  put('assets/CREDITS.md','Arte: autora@example.org');put('assets/licenses/CC.txt','texto');put('assets/art/usada.webp',WEBP);put('assets/art/sobra.webp',WEBP);
  put('testes/a.js','x');put('tools/b.js','x');put('docs/c.md','x');
  return {game,site,base,put,run:o=>importGameBuild({from:game,siteRoot:site,...o}),done:()=>rmSync(base,{recursive:true,force:true})};
}
const withSetup=(name,run)=>test(name,()=>{const s=setup();try{run(s);}finally{s.done();}});

withSetup('copia só o que o navegador usa, com manifesto, contrato e camada da conta, e nunca para public/',s=>{
  const r=s.run(),out=join(s.site,'game-build'),manifest=JSON.parse(readFileSync(join(out,'manifesto.json'),'utf8'));
  assert.equal(r.layered,true);assert.equal(r.dropped,1);
  assert.deepEqual(Object.keys(manifest.arquivos).filter(p=>!/conta|conquistas/.test(p)),
    ['LICENSE','assets/CREDITS.md','assets/art/usada.webp','assets/licenses/CC.txt','css/estilo.css','index.html','js/assets-data.js','js/principal.js']);
  for(const absent of ['testes','tools','docs','assets/art/sobra.webp'])assert.equal(existsSync(join(out,absent)),false,absent);
  assert.equal(existsSync(join(s.site,'public')),false);
  const html=readFileSync(join(out,'index.html'),'utf8'),order=['js/principal.js','js/conquistas.js','campanhas/marcha-de-ferro/conquistas.js','js/conta.js','js/conta-telas.js'].map(p=>html.indexOf(p));
  assert.ok(order.every((v,i)=>v>0&&(i===0||v>order[i-1])));
  assert.match(readFileSync(join(s.site,'src/server/firebase/game-contract.mjs'),'utf8'),/export const GAME_CONTRACT = \{/);
  assert.equal(s.run().version,r.version,'mesma origem, mesma versão');
});

withSetup('quando o jogo traz a própria conta, vale a dele',s=>{
  for(const f of ['js/conquistas.js','js/conta.js'])cpSync(new URL(f,LAYER),join(s.game,f));
  cpSync(new URL('campanhas',LAYER),join(s.game,'campanhas'),{recursive:true});
  assert.equal(s.run().layered,false);
  assert.equal(readFileSync(join(s.site,'game-build/index.html'),'utf8'),INDEX);
});

withSetup('--check confere e não grava nada',s=>{
  s.run({check:true});
  assert.equal(existsSync(join(s.site,'game-build')),false);assert.equal(existsSync(join(s.site,'src/server/firebase/game-contract.mjs')),false);
});

withSetup('recusa conteúdo proibido, sem repetir o que achou, e mantém a cópia anterior',s=>{
  s.run();const before=readFileSync(join(s.site,'game-build/manifesto.json'),'utf8');
  const cases=[['js/x.js','const k="AIza'+'b'.repeat(35)+'"',/chave de API/],['js/x.js','// ver https://drive.google.com/x',/Drive/],['js/x.js','// fulano@example.com',/e-mail/],
    ['js/x.js','const p="/tmp/claude"',/caminho temporário/],['js/x.js','eval("1")',/eval/],['js/x.js','new XMLHttpRequest()',/rede/],['js/x.js','document.cookie',/sessão do site/],
    ['js/x.js','localStorage.getItem("cormyr:firebase-x")',/sessão do site/],['css/x.css','@import "https://x.example/a.css"',/estilo de fora/],
    ['assets/art/x.webp','não é imagem de verdade',/não é webp/],['js/x.exe','MZ-programa',/tipo de arquivo/],['assets/art/usada.svg','<svg onload="x()"/>',/evento embutido/]];
  for(const [path,text,error] of cases){
    s.put(path,text);
    if(path.endsWith('x.webp'))s.put('js/usa.js',"'art/x'");
    assert.throws(()=>s.run(),e=>error.test(e.message)&&!e.message.includes(text),path+' '+error);
    rmSync(join(s.game,path));rmSync(join(s.game,'js/usa.js'),{force:true});
  }
  s.put('index.html',INDEX.replace('js/principal.js"></script>','js/principal.js"></script><script src="https://x.example/a.js"></script>'));
  assert.throws(()=>s.run(),/script de fora/);
  assert.equal(readFileSync(join(s.site,'game-build/manifesto.json'),'utf8'),before);
});

withSetup('recusa atalho simbólico, arquivo oculto, peso demais e origem dentro do site',s=>{
  symlinkSync('/etc/hostname',join(s.game,'js/atalho.js'));assert.throws(()=>s.run(),/Atalho simbólico/);rmSync(join(s.game,'js/atalho.js'));
  s.put('js/.env','X=1');assert.throws(()=>s.run(),/oculto/);rmSync(join(s.game,'js/.env'));
  s.put('assets/art/usada.webp',Buffer.concat([WEBP,Buffer.alloc(4*1024*1024)]));assert.throws(()=>s.run(),/MB por arquivo/);s.put('assets/art/usada.webp',WEBP);
  assert.throws(()=>importGameBuild({from:s.site,siteRoot:s.site}),/próprio site/);
  mkdirSync(join(s.site,'public/jogo'),{recursive:true});assert.throws(()=>s.run(),/Apague public\/jogo/);
});

withSetup('lista reservada: fica fora do repositório e barra o termo, com ou sem acento',s=>{
  const list=join(s.base,'reservado.txt');writeFileSync(list,'# comentário\nTraição do Conde\n');
  const denied=readDeniedTerms(list,s.site);assert.deepEqual(denied,['traicao do conde']);
  s.put('js/x.js','const t="A TRAIÇÃO DO CONDE";');
  assert.throws(()=>s.run({denied}),e=>/lista reservada/.test(e.message)&&!/conde/i.test(e.message));
  writeFileSync(join(s.site,'lista.txt'),'x');assert.throws(()=>readDeniedTerms(join(s.site,'lista.txt'),s.site),/dentro do repositório/);
});

test('e-mail só é aceito em licença e créditos',()=>{
  assert.deepEqual(textProblems('assets/CREDITS.md','a@example.org'),[]);assert.equal(textProblems('js/a.js','a@example.org').length,1);
});
