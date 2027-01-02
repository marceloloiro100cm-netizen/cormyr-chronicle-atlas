import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {importGameBuild,readDeniedTerms,textProblems} from './import-game-build.mjs';

const WEBP=Buffer.concat([Buffer.from('RIFF0000WEBP'),Buffer.alloc(64)]);
const INDEX='<!DOCTYPE html>\n<html><head><meta charset="utf-8">\n</head><body>\n<script src="js/principal.js"></script>\n</body></html>';
// Um jogo de mentira com a mesma forma do verdadeiro: registro, campanhas em pastas e conquistas em dados.
const REGISTRO=`(function(r){const m={},p={};r.CAMPANHAS={indice:[],lendo:null,manifesto(x){m[x.id]=Object.assign({situacao:'disponivel',arquivos:[],pasta:r.CAMPANHAS.lendo},x);},
 lista:()=>Object.values(m),parte(id,d){p[id]=Object.assign(p[id]||{},d);},montar:id=>Object.assign({ID:id,UNICAS:{},CONQUISTAS:[],CARTAS:{},DIFICULDADES:{facil:{nome:'Fácil'}}},p[id])};})(window);`;
const CONQUISTAS=`window.CONQUISTAS={CAMPANHAS:{},COMUNS:[{id:'primeira',nome:'Primeira',texto:'Texto.',icone:'livro',escopo:'comum',todos:[{campo:'vitorias',op:'>=',valor:1}]}],
 PATENTES:[{id:'a',nome:'A',pontos:0}],PONTOS_PATENTE:{conquista:10},CAMPOS:{texto:['geral','dif'],numero:['vitorias','lugares'],lista:['marcas','unicas','unicasPerdidas']},registrar(c){this.CAMPANHAS[c.id]=c;}};`;
const campaign=(id,extra='')=>`CAMPANHAS.parte('${id}',{NOS:[{},{},{}],GENERAIS:{ana:{nome:'Ana Marl'}},UNICAS:{urso:{nome:'O Urso'}},CARTAS:{ponte:{titulo:'A Ponte',opcoes:[{nome:'Cruzar.',marca:'cruzou'},{nome:'Sortear',sorteio:{0.5:{marca:'caiu'}}}]}}${extra}});`;
function setup(){
  const base=mkdtempSync(join(tmpdir(),'copia-jogo-')),game=join(base,'jogo'),site=join(base,'site');
  for(const d of ['js','css','campanhas/velha','assets/art','assets/licenses','testes','tools','docs'])mkdirSync(join(game,d),{recursive:true});
  mkdirSync(join(site,'src/server/firebase'),{recursive:true});
  const put=(path,data)=>{mkdirSync(join(game,path,'..'),{recursive:true});writeFileSync(join(game,path),data);};
  put('index.html',INDEX);put('LICENSE','GPL. Contato: licencas@example.org');put('css/estilo.css','body{color:red}');
  put('js/registro.js',REGISTRO);put('js/conquistas.js',CONQUISTAS);for(const f of ['comum','comum-textos','mundo','mecanicas','batalha','campanha','conta'])put(`js/${f}.js`,'/* nada */');
  put('js/assets-data.js','window.ASSETS={"arquivos": ["art/usada.webp","art/sobra.webp"],"simbolos":"<symbol id=\\"i-livro\\"></symbol>"};');
  put('js/principal.js',"window.JOGO={capa:'art/usada'};");
  put('campanhas/indice.js',"CAMPANHAS.indice.push('campanhas/velha');");
  put('campanhas/velha/manifesto.js',"CAMPANHAS.manifesto({id:'velha',nome:'A Velha',anos:'1455',arquivos:['dados.js'],conta:'conquistas.js'});");
  put('campanhas/velha/dados.js',campaign('velha'));
  put('campanhas/velha/conquistas.js',"CONQUISTAS.registrar({id:'velha',generais:{ana:'Ana Marl, a Velha'},limites:{vitoria:{lugares:2},teto:{meses:99}},marcas:{cruzou:'A ponte foi cruzada'},exclusivas:[['cruzou','caiu']],conquistas:[{id:'da-velha',nome:'Da Velha',texto:'T.',icone:'livro',escopo:'velha',todos:[{campo:'marcas',op:'tem',valor:'cruzou'}]}]});");
  put('assets/CREDITS.md','Arte: autora@example.org');put('assets/licenses/CC.txt','texto');put('assets/art/usada.webp',WEBP);put('assets/art/sobra.webp',WEBP);
  put('testes/a.js','x');put('tools/b.js','x');put('docs/c.md','x');
  const contract=()=>{const t=readFileSync(join(site,'src/server/firebase/game-contract.mjs'),'utf8');return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));};
  return {game,site,base,put,contract,run:o=>importGameBuild({from:game,siteRoot:site,...o}),done:()=>rmSync(base,{recursive:true,force:true})};
}
const withSetup=(name,run)=>test(name,()=>{const s=setup();try{run(s);}finally{s.done();}});

withSetup('copia só o que o navegador usa, com manifesto e contrato, e nunca para public/',s=>{
  const r=s.run(),out=join(s.site,'game-build'),manifest=JSON.parse(readFileSync(join(out,'manifesto.json'),'utf8'));
  assert.equal(r.dropped,1);
  assert.deepEqual(Object.keys(manifest.arquivos).filter(p=>!p.startsWith('js/')),['LICENSE','assets/CREDITS.md','assets/art/usada.webp','assets/licenses/CC.txt',
    'campanhas/indice.js','campanhas/velha/conquistas.js','campanhas/velha/dados.js','campanhas/velha/manifesto.js','css/estilo.css','index.html']);
  for(const absent of ['testes','tools','docs','assets/art/sobra.webp'])assert.equal(existsSync(join(out,absent)),false,absent);
  assert.equal(existsSync(join(s.site,'public')),false);assert.equal(readFileSync(join(out,'index.html'),'utf8'),INDEX);
  assert.equal(s.run().version,r.version,'mesma origem, mesma versão');
});

withSetup('arte com nome montado em partes fica; a que ninguém cita sai',s=>{
  for(const f of ['insignias/patente-1-a.webp','insignias/patente-2-b.webp','insignias/outra.webp'])s.put('assets/'+f,WEBP);
  s.put('js/telas.js','const x=i=>`assets/insignias/patente-${i}-`;');
  s.run();const has=f=>existsSync(join(s.site,'game-build/assets',f));
  assert.deepEqual([has('insignias/patente-1-a.webp'),has('insignias/patente-2-b.webp'),has('insignias/outra.webp')],[true,true,false]);
});

withSetup('contrato: o conquistas.js da campanha vale mais, e o que falta nele sai dos dados do jogo',s=>{
  s.run();const c=s.contract().campanhas.velha;
  assert.deepEqual(c.generais,{ana:'Ana Marl, a Velha'});assert.deepEqual(c.dificuldades,{facil:'Fácil'});assert.deepEqual(c.unicas,{urso:'O Urso'});
  assert.deepEqual(c.marcas,{cruzou:'A ponte foi cruzada',caiu:'A Ponte: Sortear'});
  assert.deepEqual(c.limites.vitoria,{lugares:2});assert.equal(c.limites.teto.meses,99);assert.equal(c.limites.teto.lugares,2);
});

withSetup('campanha nova: só a pasta e uma linha no índice, sem conquistas.js e sem tocar no site',s=>{
  s.run();const before=s.contract();
  s.put('campanhas/indice.js',"CAMPANHAS.indice.push('campanhas/velha','campanhas/nova','campanhas/convite');");
  s.put('campanhas/nova/manifesto.js',"CAMPANHAS.manifesto({id:'nova',nome:'A Nova',arquivos:['dados.js']});");
  s.put('campanhas/nova/dados.js',campaign('nova',",CONQUISTAS:[{id:'da-nova',nome:'Da Nova',texto:'T.',icone:'livro',escopo:'nova',todos:[{campo:'unicas',op:'tem',valor:'urso'}]}]"));
  s.put('campanhas/convite/manifesto.js',"CAMPANHAS.manifesto({id:'convite',nome:'Em breve',situacao:'em-breve',arquivos:['nao-existe.js']});");
  const r=s.run(),after=s.contract();
  assert.deepEqual(r.campaigns,['velha','nova']);assert.deepEqual(after.campanhas.velha,before.campanhas.velha);
  assert.equal(after.campanhas.nova.nome,'A Nova');assert.equal(after.campanhas.nova.marcas.cruzou,'A Ponte: Cruzar');assert.ok(after.campanhas.nova.limites.vitoria.meses>0);
  assert.ok(after.conquistas.some(a=>a.id==='da-nova'));
  assert.ok(r.changes.includes('+ campanhas: 1 (nova)')&&r.changes.includes('+ conquistas: 1 (da-nova)'),r.changes.join('|'));
  s.put('campanhas/indice.js',"CAMPANHAS.indice.push('campanhas/nova');");
  assert.ok(s.run().changes.some(l=>/^ATENÇÃO, saiu de campanhas: velha$/.test(l)));
});

withSetup('erro nos dados da campanha para a cópia e diz onde',s=>{
  const bad=(path,text,error)=>{const old=readFileSync(join(s.game,path));s.put(path,text);assert.throws(()=>s.run(),error);s.put(path,old);};
  bad('campanhas/velha/dados.js','isto não é código(',/campanhas\/velha\/dados\.js/);
  bad('campanhas/velha/manifesto.js',"CAMPANHAS.manifesto({id:'velha',arquivos:['sumiu.js']});",/Falta campanhas\/velha\/sumiu\.js/);
  bad('campanhas/velha/conquistas.js',"CONQUISTAS.registrar({id:'velha',conquistas:[{id:'x',nome:'X',texto:'T',icone:'livro',escopo:'velha',todos:[{campo:'marcas',op:'tem',valor:'nao-ha'}]}]});",/nao-ha/);
  bad('campanhas/velha/conquistas.js',"CONQUISTAS.registrar({id:'velha',marcas:{cruzou:'"+'a'.repeat(91)+"'},conquistas:[]});",/mais de 90 letras/);
  bad('js/conquistas.js',CONQUISTAS.replace("icone:'livro'","icone:'sumido'"),/não tem o ícone sumido/);
  rmSync(join(s.game,'js/conta.js'));assert.throws(()=>s.run(),/anterior à conta/);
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

withSetup('Hillmarch OST: pacote completo, separado e com limite próprio',s=>{
  const root='campanhas/cerco-de-hillmarch/media/ost/';
  const ids=Array.from({length:15},(_,n)=>String(n+1).padStart(2,'0'));
  const mp3=Buffer.concat([Buffer.from('ID3'),Buffer.alloc(64)]);
  s.put(root+'01.mp3',mp3);
  assert.throws(()=>s.run(),/OST de Hillmarch incompleta/);
  for(const id of ids)s.put(root+id+'.mp3',mp3);
  s.put(root+'index.json',JSON.stringify({version:1,tracks:ids}));
  assert.ok(s.run().files>15);
  s.put(root+'index.json',JSON.stringify({version:1,tracks:ids.slice(1)}));
  assert.throws(()=>s.run(),/Índice da OST/);
  s.put(root+'index.json',JSON.stringify({version:1,tracks:ids}));
  for(const id of ids)s.put(root+id+'.mp3',Buffer.concat([Buffer.from('ID3'),Buffer.alloc(3*1024*1024-3)]));
  assert.throws(()=>s.run(),/OST de Hillmarch acima de 40 MiB/);
});

withSetup('Sequoias exige as 16 ilustrações e limita o conjunto a 1,5 MiB',s=>{
  s.put('js/quadros.js','const imagem = n => `assets/helmlands/lorelei-${n}.webp`;');
  const arquivo=i=>'assets/helmlands/lorelei-'+i+'.webp';
  s.put(arquivo(1),WEBP);
  assert.throws(()=>s.run(),/Sequoias incompleta/);
  for(let i=2;i<=16;i++)s.put(arquivo(i),WEBP);
  s.run();
  s.put(arquivo(1),Buffer.concat([WEBP,Buffer.alloc(1536*1024)]));
  assert.throws(()=>s.run(),/Sequoias acima/);
});
