CAMPANHAS.parte('cerco-de-hillmarch',{ajustar(D){
 D.criarCerco=function(D){
 'use strict'
 const {cards,laws}=D.CERCO
 const jobs={
well:['Poços',80,'+3.400 água'],cook:['Cozinhas',100,'Servir até 3.000 porções'],search:['Vasculhar imóveis',80,'+450 alimentos'],coal:['Recuperar carvão',100,'+200 combustível'],demo:['Desmontar casa vazia',100,'+350 combustível e 10 madeira • 1 lote'],rubble:['Recolher entulho',60,'+15 pedra e 1 metal'],heal:['Enfermaria',100,'Até 40 tratamentos • 1 remédio cada'],repair:['Reparar muralha',150,'+1,5 global • 15 pedra, 5 madeira, 2 metal'],ammo:['Fabricar munição',40,'+40 munição • 1 madeira, 1 metal'],heat:['Aquecimento coletivo',40,'Poupa 20% de combustível'],audit:['Auditar Southgate',50,'4 dias • 5 agentes • localizar 12.000 porções'],a:['Depósito da praça',50,'4 dias • 9.000 porções'],b:['Depósito das forjas',50,'5 dias • 8.000 porções'],garden:['Cultivo protegido',150,'5 dias • 40 pedra, 30 madeira, 10 metal • depois +750 por dia por 150 água'],deep:['Galerias',180,'7 dias • 60 pedra, 30 madeira, 20 metal • depois +1.450 por dia por 100 água e 30 combustível'],trade:['Comboio de trégua',100,'+1.100 por 50 cobre • até 13 entregas'],shield:['Barreira arcana',0,'−1 de desgaste • 10 componentes e 20 magos']}
const segments=['Muralha Norte','Ameias de Southgate','Muralha Leste','Muralha Oeste','Portão do Cobre','Bastião de Lioncourt','Torre do Machado'],weights=[.15,.15,.15,.15,.2,.1,.1]
const base=['AL01','TR01','SA01','JU01','AU01'],clamp=x=>Math.max(0,Math.min(100,x))
function fresh(){return {version:1,day:1,p:0,pop:3000,dead:0,evac:0,food:9000,water:16500,fuel:800,wood:100,stone:180,metal:110,copper:700,med:100,ammo:3500,magic:300,morale:18,hope:25,anger:65,trust:55,military:42,fatigue:20,sick:35,hunger:15,walls:[70,75,65,80,65,80,75],tasks:['well','cook','search','coal','rubble','heal','repair','ammo','heat','a'],qty:{search:30,coal:30,demo:12,rubble:30,trade:13,garden:22,deep:23},progress:{audit:0,a:0,b:0,garden:0,deep:0},active:[...base],known:[...base],change:{},signed:0,choices:{},log:[],lost:0,breach:0,treated:0,found:0,below:0,kept:0,broken:0,target:-1,end:''}}
let s=fresh()
const has=k=>s.active.includes(k),wall=()=>s.walls.reduce((a,v,i)=>a+weights[i]*v,0),weak=()=>s.walls.indexOf(Math.min(...s.walls)),phase=()=>Math.min(2,Math.floor((s.day-1)/10)),ration=()=>has('AL03')?.55:has('AL02')?.75:1
function date(){return s.p<5?'1519 CV':(s.day<=20?'Alturiak '+(10+s.day):'Ches '+(s.day-20))+' · 1520 CV'}
function note(t){s.log.unshift([date(),t])}
function capacity(){return Math.max(0,Math.floor((1150-Math.ceil((s.sick+s.dead+s.evac)*.4))*(has('TR03')?1.3:has('TR02')?1.15:1)*(1-s.fatigue/200)))}
const days={audit:4,a:4,b:5,garden:5,deep:7}
function lock(k){
 if(s.qty[k]===0||(['audit','a','b'].includes(k)&&s.progress[k]>=days[k]))return 'Concluído'
 if(k==='audit'&&s.choices.H02===undefined)return 'Aguarde a denúncia'
 if(k==='deep'&&s.discard)return 'Galeria fechada'
 if(k==='deep'&&!has('EX01'))return 'Exige EX01'
 if(k==='trade'&&(!has('EX05')||!s.truce))return 'Exige EX05 e trégua comercial'
 if(k==='demo'&&!s.salvage&&!has('HA04'))return 'Exige HA04'
 if(k==='b'&&s.day<11)return 'Abre no dia 11'
 return ''
}
const working=k=>s.tasks.includes(k)&&!lock(k),used=()=>s.tasks.reduce((a,k)=>a+(working(k)?jobs[k][1]:0),0)
function reason(k){
 const [,slot,pre]=laws[k]
 if(has(k)&&base.includes(k))return 'Regime inicial'
 if(s.signed===s.day)return 'Conselho já encerrado hoje'
 if((s.change[slot]||-9)>s.day-2&&!['AL03','TR03'].includes(k))return 'Reforma após dois dias'
 if(pre!=='—'&&!s.known.includes(pre))return 'Requer '+pre
 if(k==='AL02'&&s.food>=8*s.pop)return 'Reserva de oito dias ou mais'
 return ''
}
function sign(k){
 if(reason(k)||s.end||s.p<5)return
 const slot=laws[k][1],old=s.active.find(x=>laws[x][1]===slot),next=old===k?base.find(x=>laws[x][1]===slot):k
 s.active=s.active.filter(x=>x!==old)
 if(next){s.active.push(next);if(!s.known.includes(next))s.known.push(next)}
 s.decrees=(s.decrees||0)+1
 s.signed=s.change[slot]=s.day
 if(next==='AL03')s.until=s.day+3
 note((old===k?'Revogada • ':'Promulgada • ')+laws[k][0])
}
const fixed={1:'H01',2:'H02',3:'H03',4:'H04',5:'H19',7:'H05',8:'H09',9:'H11',10:'H12',11:'H20',12:'H14',13:'H16',14:'H24',15:'H27',16:'H28',17:'H34',18:'H29',19:'H30',20:'H31',21:'H39',22:'H36',25:'H33',27:'H42',29:'H43',30:'S18'}
function event(){
 if(s.end)return ''
 if(s.p<5)return 'P0'+(s.p+1)
 if(s.done===s.day)return ''
 let q=s.choices,d=s.day
 if([1,2,11,18,20,21,22,29,30].includes(d))return fixed[d]
 
 if(d===23&&q.H36<2)return 'H37'
 if(d===24&&[0,2].includes(q.H37))return 'H38'
 if(s.progress.audit===4&&q.H21===undefined)return 'H21'
 if(s.progress.deep>=7&&q.S03===undefined)return 'S03'
 if(d>=6&&has('EX04')&&q.S09===undefined)return 'S09'
 if(q.S09===1&&q.S10===undefined)return 'S10'
 if(d>=9&&s.safe&&has('EX06')&&q.S16===undefined)return 'S16'
 if(d>=15&&s.promiseResult&&q.H40===undefined)return 'H40'
 if(d>=23&&Math.min(...s.walls)<22&&q.H44===undefined)return 'H44'
 if(d>=6&&s.qty.demo<12&&q.H22===undefined)return 'H22'
 return fixed[d]||''
}
// Cada consequência exibida é derivada dos mesmos campos usados na resolução.
const effects={
 H01:[{hope:3},{hope:1},{}],H02:[{audit:1},{trust:1},{}],H03:[{trust:1},{military:3,morale:-1},{morale:3,military:-1}],
 H04:[{warm:1},{military:2},{}],H05:[{salvage:1},{warm:1},{trust:2}],H09:[{military:2},{safe:1},{safe:1}],
 H11:[{water:-300,trust:2},{close:1},{sick:8}],H12:[{fatigue:-8},{fatigue:8},{hope:1}],
 H14:[{care:1},{military:2},{trust:1}],H16:[{trust:1},{copper:-50,metal:10},{}],
 H19:[{promise:75},{promise:55},{trust:-1}],H20:[{hope:3},{magic:-3,intel:1},{}],
 H21:[{food:12000,trust:3},{food:12000,anger:4},{food:10000,anger:-3}],H22:[{hope:1},{trust:1},{anger:1}],
 H24:[{care:1},{sick:-8},{trust:-1}],H27:[{hope:1},{trust:1},{fatigue:2}],H28:[{trust:3},{military:3,trust:-2},{anger:-2}],
 H29:[{trust:2},{anger:-3},{}],H30:[{fatigue:-8},{guard:1},{stone:0}],H31:[{guard:1},{warm:1},{hope:2}],
 H33:[{guard:1},{trust:1},{military:-2}],H34:[{guard:1,magic:-10},{care:1,magic:-8},{fatigue:-4}],
 H36:[{hope:2},{trust:2},{military:3}],H37:[{hope:2},{military:3},{trust:1}],H38:[{accord:1},{trust:2},{military:2}],
 H39:[{hope:1},{guard:1},{trust:1}],H40:[{trust:2},{promise:55},{}],H42:[{warm:1},{guard:1},{}],
 H43:[{hope:2},{guard:1},{care:1}],H44:[{warm:1},{surrender:1},{guard:1}],
 S03:[{validate:1},{validate:2},{discard:1}],S09:[{hope:1},{trust:1},{hope:2}],S10:[{truce:1},{truce:2},{}],
 S16:[{leave:200},{leave:400},{}],S18:[{warm:1},{care:1},{guard:1}]}
const labels={hope:'Esperança',anger:'Insatisfação',military:'Moral militar',morale:'Moral civil',trust:'Legitimidade',water:'Água',food:'Alimentos',copper:'Cobre',metal:'Metal',magic:'Componentes',sick:'Doentes',fatigue:'Fadiga',stone:'Pedra'}
const flags={audit:'Inicia a escala da auditoria',warm:'Poupa 60 cargas hoje',guard:'Reduz desgaste hoje',care:'Até 12 tratamentos extras hoje',safe:'Abre negociação de corredor',close:'Poços fechados hoje',intel:'Confirmar sinais',accord:'Retirada em duas noites se a cidade resistir',surrender:'Capitulação ao anoitecer',discard:'Fecha a coleta',salvage:'Autoriza desmonte hoje'}
function describe(e){return Object.entries(e).map(([k,v])=>flags[k]||({promise:'Entregar '+v+'% por três noites',leave:'Evacuar até '+v+' pessoas',validate:'Coleta disponível em '+v+' dia(s)',truce:v===1?'Até 13 entregas':'Até 6 entregas'})[k]||labels[k]+' '+(v>0?'+':'')+v).join(' · ')||'Registrar no livro'}
function allowed(e){return Object.entries(e).every(([k,v])=>v>=0||!['water','magic','copper'].includes(k)||s[k]>=-v)}
function choose(i){
 let id=event();if(!id||!cards[id][2][i])return
 let e=effects[id]?.[i]||{};if(!allowed(e))return
 s.choices[id]=i
 note(cards[id][0]+' • '+cards[id][2][i][0]+' — '+cards[id][2][i][1])
 if(s.p<5){s.p++;return}
 s.done=s.day
 for(let [k,v] of Object.entries(e)){
 if(labels[k]){s[k]=Math.max(0,s[k]+v);if(k==='food')s.found+=v}
 else if(k==='promise'){s.promise={target:v,left:3,ok:true}}
 else if(k==='leave'){let n=Math.min(s.pop-1,v);s.pop-=n;s.evac+=n}
 else if(k==='audit'){if(!s.tasks.includes(k))s.tasks.push(k)}
 else if(k==='accord')s.accord=s.day+1
 else if(k==='validate')s.validate=s.day+v
 else if(k==='truce'){s.truce=true;s.qty.trade=v===1?13:6}
 else s[k]=v
 }
 normalize()
}
function normalize(){for(let k of ['hope','anger','trust','morale','military','fatigue','hunger'])s[k]=clamp(s[k]);s.sick=Math.min(s.pop,s.sick)}
function pay(cost){if(Object.keys(cost).some(k=>s[k]<cost[k]))return false;for(let k in cost)s[k]-=cost[k];return true}
function night(){
 if(event()||s.end||used()>capacity())return false
 const t=working,d=s.day,f=phase(),before=s.food,report=[]
 function credit(n){s.food+=n;s.found+=n}
 if(t('well')&&!s.close)s.water=Math.min(30000,s.water+3400)
 for(let k of ['search','coal','demo','rubble'])if(t(k)){
 s.qty[k]--
 if(k==='search')credit(450)
 if(k==='coal')s.fuel+=200
 if(k==='demo'){s.fuel+=350;s.wood+=10}
 if(k==='rubble'){s.stone+=15;s.metal++}
 }
 for(let k in days)if(t(k)){
 let n=s.progress[k]
 if(!n&&['garden','deep'].includes(k)&&!pay(k==='garden'?{stone:40,wood:30,metal:10}:{stone:60,wood:30,metal:20})){report.push(jobs[k][0]+' sem materiais');continue}
 if(n<days[k]){
 if(++s.progress[k]===days[k]){
 report.push(jobs[k][0]+' • concluído')
 if(k==='a'||k==='b')credit(k==='a'?9000:8000)
 }
 }else if(k==='garden'&&pay({water:150})){credit(750);s.qty.garden--}
 else if(k==='deep'&&s.validate<=d&&pay({water:100,fuel:30})){credit(1450);s.below+=1450;s.qty.deep--}
 else report.push(jobs[k][0]+' sem produção')
 }
 if(t('trade')&&pay({copper:50})){credit(1100);s.qty.trade--}
 let repaired=t('repair')&&pay({wood:5,stone:15,metal:2})
 if(repaired){let i=s.target<0?weak():s.target;s.walls[i]=clamp(s.walls[i]+1.5/weights[i])}
 else if(t('repair'))report.push('Faltaram materiais para o reparo')
 if(t('ammo')&&pay({wood:1,metal:1}))s.ammo+=40
 let cost=[80,110,160][f],protection=t('shield')&&pay({magic:10})
 let wear=Math.max(0,[1.5,2.5,4.5][f]+(s.ammo<cost?2:0)-(protection?1:0)-(s.guard?1:0)-(has('FE05')&&protection?.4:0))
 s.ammo=Math.max(0,s.ammo-cost)
 s.walls=s.walls.map(v=>clamp(v-wear))
 let need=Math.ceil(s.pop*ration()),served=t('cook')?Math.min(need,s.food):0,ratio=served/s.pop
 s.food-=served
 let water=Math.min(s.water,s.pop);s.water-=water
 let demand=Math.ceil([350,420,520][f]*(t('heat')?(has('HA03')?.7:.8):1)-(s.warm?60:0)),burn=Math.min(demand,s.fuel)
 s.fuel-=burn
 let cold=1-burn/demand,thirst=1-water/s.pop
 s.hunger+=4*(1-ratio)-(ratio>=1?2:0)
 let cases=Math.floor((s.pop-s.sick)*(.003+cold*.016+thirst*.03+Math.max(0,s.hunger-25)*.0002))
 let cured=t('heal')?Math.min(s.med,s.sick,40+(s.care?12:0)+(has('SA03')?8:0)):0
 s.sick+=cases-cured;s.med-=cured;s.treated+=cured
 let deaths=Math.min(s.pop,Math.floor(s.sick*.018+thirst*24+cold*6+(ratio<.3?12:0)))
 s.dead+=deaths;s.pop-=deaths;s.sick=Math.max(0,s.sick-deaths)
 s.fatigue+=has('TR03')?15:has('TR02')?8:-3
 s.morale+=(ratio>=.75?2:ratio>=.55?0:-5)-Math.ceil(cold*2+thirst*3)
 s.anger+=(ratio>=.75?-1:ratio>=.55?1:5)+Math.ceil(cold*2+thirst*3)
 s.military+=s.ammo>0&&ratio>=.55?1:-3
 if(s.promise){
 let p=s.promise;p.ok=p.ok&&ratio*100+1e-6>=p.target
 if(!--p.left){s.promiseResult=p.ok?'cumprida':'rompida';s[p.ok?'kept':'broken']++;s.trust+=p.ok?6:-9;report.push('Promessa '+s.promiseResult);delete s.promise}
 }
 s.lost=ratio<.3||thirst>.7?s.lost+1:0
 s.breach=wall()<5||s.walls.filter(x=>x===0).length>=3?s.breach+1:0
 normalize()
 note('Noite '+d+' • '+served+' porções servidas • saldo '+(s.food-before)+' • '+burn+'/'+demand+' cargas • '+cured+' atendimentos • '+deaths+' mortes • muralhas '+wall().toFixed(1)+'%. '+report.join(' • '))
 s.end=s.lost>=4||s.pop<900?'F07':s.breach>=2?'F05':s.surrender?'F04':s.accord===d?(s.choices.H37===0?'F02':'F11'):''
 if(!s.end){
 s.day++
 if(s.day===31)s.end=wall()<=25?'F13':s.below>=18000?'F09':'F01'
 }
 if(has('TR03')){s.active=s.active.filter(x=>x!=='TR03');s.active.push('TR02');note('Fim da jornada de emergência')}
 if(s.day===s.until&&has('AL03')){s.active=s.active.filter(x=>x!=='AL03');s.active.push('AL02');note('Fim da ração de emergência')}
 for(let k of ['guard','care','warm','close','salvage'])delete s[k]
 s.tasks=s.tasks.filter(k=>!lock(k))
 if(s.end)note(cards[s.end][0])
 return true
}
function narrative(id){
 const n=12-s.qty.demo,v={lotes_demolidos:n,combustível_confirmado:350*n,madeira_confirmada:10*n,porções_localizadas:'12.000',autonomia_comida:(s.food/(s.pop*ration())).toFixed(1),curas_confirmadas:s.treated,comida_recuperada:s.found,promessas_cumpridas:s.kept,promessas_rompidas:s.broken,moral_civil:s.morale,segmento:segments[weak()],integridade:s.walls[weak()].toFixed(1),componentes:s.magic,magos_ativos:20,status_promessa:s.promiseResult,comida:s.food,combustível:s.fuel,pessoas_presentes:s.pop,sobreviventes_confirmados:s.pop+s.evac,evacuados_confirmados:s.evac,mortos_confirmados:s.dead}
 return cards[id][1].replace(/\{se houve mortes:.*?nomes.\}/,'').replace(/\{se investigação confirmou trajetória histórica: (.*?)\}/,'$1').replace(/\{se inteligência confirmou sinais: (.*?)\} \{senão: (.*?)\}/,s.intel?'$1':'$2').replace('{se tocável: ecoa sobre as ruas}{senão: permanece mudo}',s.end==='F05'?'permanece mudo':'ecoa sobre as ruas').replace(/\{(.*?)\}/g,(_,k)=>v[k]??'—')
}
function resumoFinal(){
 if(!s.end)return null
 const venceu=['F01','F02','F09','F11','F13'].includes(s.end)
 return {campanha:D.ID,versao:D.VERSAO,geral:'percival',dif:'veterano',venceu,motivo:venceu?null:s.end,titulo:cards[s.end][0],
 meses:1,ano:1520,batalhas:0,vitorias:0,derrotas:0,batalhasAMao:0,baixas:s.dead,recuperados:s.treated,abatidos:0,incursoes:0,lugares:venceu?9:0,lugaresTotal:9,decretos:s.decrees||0,valas:0,
 marcas:[s.end,...(s.kept?['palavra']:[]),...(s.day===31?['socorro']:[])],decisoes:Object.entries(s.choices).map(([id,i])=>id+'.op'+(i+1)),unicas:[],unicasPerdidas:[]}
}

const style='\n*{box-sizing:border-box}:host{margin:0;background:#100f15;color:#f2e7d0;font:16px Georgia,serif;--gold:#e3bd76;--line:#584735;--ink:#181921}button,select{cursor:pointer;background:#26252d;color:#f6e6c9;border:1px solid var(--line);padding:11px 13px;font:inherit;border-radius:3px}button:hover,button.active,button:focus-visible{border-color:var(--gold);color:#ffdb96;background:#39302c}button:disabled{cursor:default;opacity:.57}button.gold{background:#e7c281;color:#281d12;font-weight:bold}small,.tag,header,nav,footer,.stats,.tools,.num,summary{font:13px system-ui,sans-serif}small{display:block;color:#c4bba9;line-height:1.55;margin-top:5px}.tag,summary{color:var(--gold);letter-spacing:2px;font-size:11px;text-transform:uppercase;font-weight:600}h1,h2,h3,p{margin:0 0 16px}h1,h2{font-weight:400;line-height:1.1}h2{font-size:30px;margin-top:10px}h3{font-size:19px;color:var(--gold)}p{line-height:1.55}header,footer,nav,.stats,.tools,.row{display:flex;align-items:center;gap:10px}header,footer{background:linear-gradient(105deg,#2e2033,#151722);padding:12px 20px;justify-content:space-between;border-bottom:1px solid var(--line)}header strong{display:block;font:25px Georgia;margin-top:3px}.stats{gap:19px;overflow:auto}.stats div{white-space:nowrap}.stats b{display:block;font-size:17px;color:#ffdfaa}.warn,.warn b{color:#ff9981}#app{display:grid;grid-template-rows:auto 1fr auto;height:100dvh}.main{display:grid;grid-template-columns:minmax(0,1fr) clamp(345px,30vw,476px);min-height:0}aside{overflow:auto;background:linear-gradient(125deg,#24222a,#15151b);border-left:1px solid var(--line);padding:22px;scrollbar-color:#796044 #16141b}section{position:relative;min-height:0;display:flex;flex-direction:column;background:#11141b}.view{overflow:auto;flex:1;min-height:0;display:flex;align-items:safe center;justify-content:safe center;background:radial-gradient(ellipse,#35333b,#0e1016)}.map{flex:none;position:relative;aspect-ratio:1.6;background:url(campanhas/cerco-de-hillmarch/mapa.webp) center/100% 100%;box-shadow:0 0 32px #000}.pin,.node{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;padding:6px 9px;color:#ffe1a3;background:#11141be8;border:1px solid #ac8b58;box-shadow:0 2px 9px #000b;font:600 12px system-ui}.pin.active,.node.active{background:#edc989;color:#271e19}.pin em{display:none}.tools{padding:8px 12px;justify-content:space-between;flex-wrap:wrap}.tools button{padding:6px 10px}.row{justify-content:space-between}.card,details{display:block;width:100%;padding:14px;text-align:left;margin:9px 0;background:#171821d9;border:1px solid var(--line);line-height:1.35}.card b{color:var(--gold)}.card small{font-size:12px}.num{color:#f6d59e;float:right}summary{cursor:pointer}details p{margin:12px 0 0}footer{border-top:1px solid var(--line)}nav{flex-wrap:wrap;gap:5px}nav button{background:transparent;border-color:transparent}.ring{position:relative;aspect-ratio:1;flex:none;background:repeating-radial-gradient(circle,transparent 0 4.8%,#8b755233 5% 5.2%,transparent 5.4% 7.25%)}.node{width:5.2%;aspect-ratio:1;padding:0;border-radius:50%;font-size:12px}.node.sel{outline:2px solid white;outline-offset:3px}.branch{position:absolute;transform:translate(-50%,-50%);font-size:14px;color:var(--gold)}.center{position:absolute;inset:44%;display:grid;place-items:center;border:1px solid var(--gold);border-radius:50%;font-size:26px;color:var(--gold)}.bar{height:5px;background:#464048;margin:8px 0}.bar i{background:#d2aa64;height:100%;display:block}.cover{height:100dvh;background:linear-gradient(90deg,#10121afc,#11131cd9 30%,#14121a11 85%),url(campanhas/cerco-de-hillmarch/mapa.webp) center/cover;display:flex;align-items:center;padding:8%;overflow:auto}.cover>div{max-width:450px;margin:auto 0}.cover h1{font-size:clamp(51px,6vw,103px);margin:22px 0;color:#ffe4ae}.cover p{font-size:20px;text-shadow:0 1px 5px black}.cover button{margin:6px 5px 0 0}.full{width:100%}.muted{color:#c8bba7}.scroll{overflow:auto}.seal{color:#f5c784;margin-bottom:16px}.lawline{position:absolute;left:50%;top:50%;height:1px;width:41%;background:#927651;transform-origin:left}#save{font-size:11px;color:#ccc1ae}\n@media(max-width:950px){header{flex-wrap:wrap;gap:8px}.stats{width:100%;gap:15px}.main{grid-template-columns:minmax(0,1fr) 330px}footer{flex-wrap:wrap}nav button{padding:8px}.pin span{display:none}.pin em{display:inline}.pin{padding:5px}aside{padding:15px}}\n@media(max-width:760px){#app{height:auto;min-height:100dvh;display:block}.main{display:block}header,footer{padding:9px 12px}header strong{font-size:18px}header .tag{font-size:9px}.stats b{font-size:14px}.stats{font-size:11px}.view{height:64vw;flex:none}.view.law{height:55dvh}aside{border:0;padding:18px;min-height:42dvh}footer{position:sticky;bottom:0;z-index:3;gap:5px}nav{flex-wrap:nowrap;overflow:auto;width:100%}nav button{white-space:nowrap}footer>.row{width:100%}footer .gold{padding:9px}.cover{background:linear-gradient(0deg,#10121afa,#11131cb0 70%,#11131c33),url(campanhas/cerco-de-hillmarch/mapa.webp) center/cover}.tools{font-size:11px}.tools button{padding:5px}.tools .tag{letter-spacing:1px}.cover p{font-size:17px}h2{font-size:25px}}\n'
let root,host,tab,selected,law,zoom,showNames,saved,restore,preview
const safe=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,c='',off=false,title='')=>'<button data-act="'+a+'" class="'+c+'" '+(off?'disabled ':'')+'title="'+safe(title)+'">'+t+'</button>'
const tip=t=>'<small>'+safe(t)+'</small>',tag=t=>'<div class="tag">'+t+'</div>',title=t=>'<h2>'+t+'</h2>'
const sectors=[['shield'],['repair','rubble','ammo'],['audit','cook','trade'],['coal','demo'],['ammo','b','heat'],['well','search','garden','a'],['heal'],['deep'],['trade','cook'],['trade']]
const branches=['Alimento','Trabalho','Saúde','Abrigo','Justiça','Governo','Fé','Exterior']
const navs=['Conselho','Trabalho','Leis','Muralhas','Livro']
const enabled=new Set([...base,'AL02','AL03','TR02','TR03','SA03','HA03','HA04','FE05','EX01','EX04','EX05','EX06'])
function storeGame(){
 try{saved=JOGO.importar([{campanha:D.ID,vaga:'1',dados:{campanha:D.ID,pacote:D.VERSAO,cerco:s}}])===1}catch{saved=false}
}
function iniciar(){
 if(host?.isConnected)return
 restore=JOGO.exportar().find(x=>x.campanha===D.ID&&x.vaga==='1')?.dados?.cerco
 if(!restore||restore.version!==1||!Array.isArray(restore.tasks)||!Array.isArray(restore.log)||!Array.isArray(restore.walls))restore=null
 host=document.createElement('dialog')
 host.setAttribute('aria-label',D.MANIFESTO.nome)
 host.style.cssText='position:fixed;inset:0;width:100vw;max-width:none;height:100dvh;max-height:none;border:0;padding:0;margin:0;background:#15151b;color:#f2e7d0'
 const shadow=document.createElement('div');host.append(shadow)
 const dom=shadow.attachShadow({mode:'open'}),css=document.createElement('style')
 css.textContent=style;root=document.createElement('div');dom.append(css,root)
 document.body.append(host)
 host.oncancel=e=>{e.preventDefault();exit()}
 host.onkeydown=e=>e.stopPropagation()
 root.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)act(b.dataset.act)}
 host.showModal();cover()
}
function exit(){host.close();host.remove()}
function cover(){
 root.innerHTML='<div class="cover"><div>'+tag('Guerras Cormyrianas　 /　 Helmlands')+'<h1>O Cerco de<br>Hillmarch</h1><p>'+D.MANIFESTO.resumo+'</p><p>Distribua o trabalho, decrete leis e mantenha a cidade viva até Ches 11.</p>'+(restore?btn('continue',restore.end?'Ver desfecho':'Continuar • dia '+safe(restore.day),'gold'):'')+btn('new','Nova campanha',restore?'':'gold')+btn('exit','Voltar ao reino')+tip('Salvamento automático neste aparelho • vaga 1 de Hillmarch')+'</div></div>'
}
function start(v){
 s=v||fresh();if(window.CONTA)CONTA.partida(s);tab=0;selected=-1;law='AL02';zoom=1;showNames=true;preview=false;storeGame();render()
}
function task(k){
 let [name,cost,desc]=jobs[k],why=lock(k),active=working(k)
 let count=days[k]?' • '+s.progress[k]+'/'+days[k]+' dias':''
 if(k in s.qty)count+=' • '+s.qty[k]+' restante(s)'
 return btn('job:'+k,'<span class="num">'+cost+' trab.</span>'+(active?'✓ ':'＋ ')+name+tip(why||desc+count),'card '+(active?'active':''),!!why)
}
function bar(name,v){return '<div class="row">'+name+'<span class="num">'+Math.round(v)+'/100</span></div><div class="bar"><i style="width:'+clamp(v)+'%"></i></div>'}
function council(){
 let id=event()
 if(s.end)return tag('Epílogo • '+s.end)+title(cards[s.end][0])+'<p>'+narrative('H46')+'</p><p>'+narrative(s.end)+'</p>'+btn('tab:4','Ler o Livro do Cerco','gold full')
 if(id)return tag(s.p<5?'Prólogo • '+(s.p+1)+' / 5':'Conselho • dia '+s.day)+title(cards[id][0])+'<p>'+narrative(id)+'</p>'+cards[id][2].map(([name],i)=>{
 let e=effects[id]?.[i]||{}
 return btn('choice:'+i,name+(s.p<5?'':tip(describe(e))),'card',!allowed(e))
 }).join('')
 return tag('Conselho de Lioncourt')+title('Antes da noite')+(s.log.length?'<p>'+safe(s.log[0][1])+'</p>':'')+
 (s.promise?'<p>Compromisso de pão • '+s.promise.target+'% por mais '+s.promise.left+' noite(s).</p>':'')+
 (s.food<s.pop*ration()*3?'<div class="card warn">Pouco pão'+tip('Confira o racionamento e procure depósitos, cultivo ou galerias.')+'</div>':'')+
 ['morale','military','hope','anger','trust','fatigue'].map(k=>bar(labels[k],s[k])).join('')+
 tip('Doentes '+s.sick+' • Remédios '+s.med+' • Mortos '+s.dead+' • Evacuados '+s.evac)
}
function panel(){
 if(preview)return report()
 if(tab===0)return council()
 if(tab===1)return tag('Escala diária')+title(selected<0?'Trabalho':D.NOS[selected].nome)+
 '<div class="row"><b class="'+(used()>capacity()?'warn':'')+'">'+used()+' / '+capacity()+' trabalhadores</b>'+btn('all','Todos')+'</div>'+
 tip('Madeira '+s.wood+' • Pedra '+s.stone+' • Metal '+s.metal+' • Cobre '+s.copper+' • Remédios '+s.med+' • Magia '+s.magic)+
 (selected===9?'<p>Dragon Trail bloqueada. Somente comboios autorizados podem passar.</p>':'')+
 (selected===1?btn('tab:3','Ver os sete trechos','card'):'')+(selected<0?Object.keys(jobs):sectors[selected]).map(task).join('')
 if(tab===2){
 const [name,slot,pre,detail,cost]=laws[law],why=enabled.has(law)?reason(law):'Em desenvolvimento • apenas consulta'
 return tag('Livro das Leis • '+law)+title(name)+'<p>'+detail+'</p><p>'+cost.split(' Eventos:')[0]+'</p>'+
 (pre==='—'?'':tip('Antecedente • '+laws[pre][0]))+tip(why||'Uma decisão por dia. Reformas no mesmo grupo após dois dias.')+
 btn('sign',has(law)?'Revogar':'Promulgar','gold full',!!why)+
 '<h3 style="margin-top:24px">Em vigor</h3>'+s.active.map(k=>btn('law:'+k,laws[k][0],'card active')).join('')
 }
 if(tab===3)return tag('Defesa da cidade')+title('Muralhas')+bar('Integridade global',wall())+tip('A guarnição consome '+[80,110,160][phase()]+' munições por noite. Marque o trecho para reparos.')+task('repair')+task('shield')+btn('target:-1','Trecho mais frágil','card '+(s.target===-1?'active':''))+segments.map((n,i)=>btn('target:'+i,bar(n,s.walls[i]),'card '+(s.target===i?'active':''))).join('')
 return tag('Memória da cidade')+title('Livro do Cerco')+tip(s.pop+' presentes • '+s.dead+' mortos • '+s.evac+' evacuados')+s.log.map(([d,t])=>'<div class="card">'+tag(safe(d))+'<p>'+safe(t)+'</p></div>').join('')
}
function report(){
 let old=s
 try{
 s=JSON.parse(JSON.stringify(old));night()
 return tag('Previsão • noite '+old.day)+title('Encerrar o dia?')+'<p>'+safe(s.log.find(x=>x[1].startsWith('Noite '+old.day+' • '))?.[1]||'')+'</p>'+
 ['food','water','fuel','ammo','sick','morale'].map((k,i)=>'<div class="card">'+['Alimento','Água','Combustível','Munição','Doentes','Moral civil'][i]+'<span class="num">'+old[k]+' → '+s[k]+'</span></div>').join('')+
 (s.lost?'<p class="warn">Privação crítica • '+s.lost+' de 4 noites.</p>':'')+
 btn('commit','Confirmar a noite','gold full')+btn('back','Rever ordens','card')
 }finally{s=old}
}
function map(){
 if(tab===2){
 let pos=(a,r)=>'left:'+(50+Math.cos(a)*r)+'%;top:'+(50+Math.sin(a)*r)+'%'
 return '<div class="ring" style="width:'+Math.round(610*zoom)+'px"><div class="center">♜</div>'+branches.map((n,i)=>{
 let a=i*Math.PI/4-Math.PI/2
 return '<div class="lawline" style="transform:rotate('+a+'rad)"></div><div class="branch" style="'+pos(a,46)+'">'+n+'</div>'+Object.keys(laws).slice(i*7,i*7+7).map((k,j)=>'<button data-act="law:'+k+'" aria-label="'+laws[k][0]+'" title="'+laws[k][0]+'" class="node '+(has(k)?'active ':'')+(law===k?'sel':'')+'" style="'+pos(a,10+j*5)+';opacity:'+(enabled.has(k)?1:.58)+'">'+(j+1)+'</button>').join('')
 }).join('')+'</div>'
 }
 return '<div class="map" style="width:'+zoom*100+'%">'+(showNames?D.NOS.map(({x,y,nome},i)=>'<button class="pin '+(selected===i?'active':'')+'" data-act="place:'+i+'" title="'+nome+'" aria-label="'+nome+'" style="left:'+x+'%;top:'+y+'%"><span>'+nome+'</span><em>'+(i+1)+'</em></button>').join(''):'')+'</div>'
}
function render(keep=false){
 let aside=root.querySelector('aside'),view=root.querySelector('.view'),top=keep?aside?.scrollTop||0:0,left=view?.scrollLeft||0,y=view?.scrollTop||0
 let locked=s.p<5||!!s.end,over=used()>capacity(),id=event()
 let vals=[['Pessoas',s.pop],['Alimentos',s.food,s.food<s.pop*ration()],['Água',s.water,s.water<s.pop],['Combustível',s.fuel,s.fuel<[350,420,520][phase()]],['Munição',s.ammo],['Muralhas',Math.round(wall())+'%'],['Moral',s.morale]]
 root.innerHTML='<div id="app"><header><div>'+tag('Helmlands　/　'+date())+'<strong>O Cerco de Hillmarch</strong></div><div class="stats">'+(s.p<5?'':vals.map(([k,v,w])=>'<div class="'+(w?'warn':'')+'">'+k+'<b>'+v.toLocaleString('pt-BR')+'</b></div>').join(''))+'</div>'+btn('exit','Reino')+'</header><div class="main"><section><div class="view '+(tab===2?'law':'')+'">'+map()+'</div><div class="tools">'+tag(s.p<5?'Prólogo':s.end?'Fim do cerco':'Dia '+s.day+' / 30 • '+['Frio severo','Frio intenso','Frio extremo'][phase()])+'<div>'+btn('names',showNames?'Ocultar nomes':'Ver nomes','',tab===2)+' '+btn('minus','−')+' '+btn('reset',Math.round(100*zoom)+'%')+' '+btn('plus','+')+'</div></div></section><aside>'+panel()+'</aside></div><footer><nav>'+navs.map((n,i)=>btn('tab:'+i,n,tab===i?'active':'',locked&&i!==0&&i!==4)).join('')+'</nav><div class="row"><span id="save">'+(saved?'Salvo no aparelho':'Somente nesta sessão')+'</span>'+(locked?'':btn(id?'tab:0':over?'all':preview?'commit':'preview',id?'Decidir no conselho':over?'Rever escala':preview?'Confirmar noite':'Encerrar dia','gold'))+'</div></footer></div>'
 root.querySelector('aside').scrollTop=top
 let v=root.querySelector('.view');v.scrollLeft=left;v.scrollTop=y
}
function act(cmd){
 let [a,k]=cmd.split(':'),i=Number(k)
 if(a==='exit')return exit()
 if(a==='continue')return start(restore)
 if(a==='new'){if(restore){root.innerHTML='<div class="cover"><div>'+title('Substituir a partida de Hillmarch?')+btn('yes','Iniciar nova partida','gold')+btn('no','Cancelar')+'</div></div>';return}return start()}
 if(a==='yes')return start()
 if(a==='no')return cover()
 if(a==='commit'&&!preview)return
 preview=a==='preview'
 if(a==='tab'||a==='all'){selected=-1;tab=a==='all'?1:i;zoom=1}
 if(a==='place'&&!s.end&&s.p===5){selected=i;tab=1}
 if(a==='names')showNames=!showNames
 if(a==='plus'||a==='minus'||a==='reset')zoom=a==='reset'?1:Math.max(.75,Math.min(3,zoom+(a==='plus'?.25:-.25)))
 if(a==='law')law=k
 if(a==='choice')choose(i)
 if(a==='target')s.target=i
 if(a==='sign'&&enabled.has(law))sign(law)
 if(a==='job'&&!lock(k))s.tasks=s.tasks.includes(k)?s.tasks.filter(x=>x!==k):[...s.tasks,k]
 if(a==='commit'&&night()){if(s.end&&window.CONTA)CONTA.registrarFim(resumoFinal(),{partida:s.partida,estado:{contaHall:s.contaHall}}).catch(console.error);tab=0;selected=-1;zoom=1}
 storeGame();render(['job','target','plus','minus','names'].includes(a))
 if(matchMedia('(max-width:760px)').matches&&['place','preview','commit','choice','tab'].includes(a))root.querySelector('aside').scrollIntoView({block:'start'})
}

 return {iniciar, resumoFinal, nova(){s=fresh();return s}, estado:()=>s, event, choose, night, sign, capacity, used, wall, narrative, lock, reason}
 }
}})
