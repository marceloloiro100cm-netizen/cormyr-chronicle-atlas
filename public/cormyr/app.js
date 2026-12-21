'use strict';
(() => {
 const data=window.CORMYR_DATA;
 const $=id=>document.getElementById(id);
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const PLAYER_HOUSES=new Set();
 const ROYAL_HOUSE='Phelles';
 const imageViewer=document.createElement('script');imageViewer.src='image-viewer.js';document.body.append(imageViewer);
const state={view:'reino',kingdomTab:'coroa',region:'Crownlands',regionView:'houses',hierarchyEra:'post',kind:'mundanos',query:'',theme:'',eventPage:1,houseQuery:'',adventure:'pacto-varzea',houseHistory:[],noble:{region:'',kind:'',name:'',leader:'',castle:'',city:'',page:1,house:''}};
 const KINGDOM_TABS=['coroa','casas','pilares','linha'];
 const lawState={query:'',topic:'',page:1,article:null};
  const regionSelect=$('region-select');
 $('kingdom-music').innerHTML=musicLinks(data.kingdomMusic,'Música do reino');
 regionSelect.innerHTML=data.regions.map(r=>`<option value="${esc(r.name)}">${esc(r.name)}</option>`).join('');
 regionSelect.value=state.region;
 function routeHash(){
  if(state.view==='reino')return '#reino'+(state.kingdomTab!=='coroa'?'?aba='+state.kingdomTab:'');
  if(state.view==='regioes'){const params=new URLSearchParams();if(state.regionView==='hierarchy')params.set('visao','hierarquia');if(state.regionView==='hierarchy'&&['Elfhold','Helmlands'].includes(state.region))params.set('epoca',state.hierarchyEra==='before'?'antes-1522':'pos-1522');return '#regiao-'+normalize(state.region).replace(/\s+/g,'-')+(params.size?'?'+params:'');}
  if(state.view==='aventura')return '#aventura-'+state.adventure;
  if(state.view==='eventos'){const params=new URLSearchParams({tipo:state.kind});if(state.query)params.set('busca',state.query);if(state.theme)params.set('tema',state.theme);if(state.eventPage>1)params.set('pagina',String(state.eventPage));return '#eventos?'+params;}
  if(state.view==='nobreza'){const params=new URLSearchParams();for(const [key,value] of Object.entries(state.noble))if(value&&!(key==='page'&&value===1))params.set(key,String(value));return '#nobreza'+(params.size?'?'+params:'');}
  if(state.view==='constituicao'){const p=new URLSearchParams();if(lawState.query)p.set('busca',lawState.query);if(lawState.topic)p.set('tema',lawState.topic);if(lawState.page>1)p.set('pagina',String(lawState.page));if(lawState.article)p.set('artigo',String(lawState.article));return '#constituicao'+(p.size?'?'+p:'');}
  if(state.view==='musicas')return '#musicas';
  if(state.view==='jornal')return '#jornal';
  if(state.view==='calendario')return '#calendario';
  return '#notebook-lm';
 }
 function writeRoute(push=false){const next=routeHash();if(location.hash!==next)history[push?'pushState':'replaceState'](null,'',next);}
 function readHash(){const [h,query='']=location.hash.slice(1).split('?');const params=new URLSearchParams(query);state.deepEvent=null;
  if(!h||h==='reino'){state.view='reino';state.kingdomTab=KINGDOM_TABS.includes(params.get('aba'))?params.get('aba'):'coroa';}
  else if(h==='regioes'){state.view='regioes';state.region='Crownlands';state.regionView='houses';state.hierarchyEra='post';}
  else if(h==='nobreza'){state.view='nobreza';state.noble={region:params.get('region')||'',kind:params.get('kind')||'',name:params.get('name')||'',leader:params.get('leader')||'',castle:params.get('castle')||'',city:params.get('city')||'',page:Math.max(1,parseInt(params.get('page'),10)||1),house:params.get('house')||''};}
  else if(h==='eventos'){state.view='eventos';state.kind=params.get('tipo')==='misticos'?'misticos':'mundanos';state.query=params.get('busca')||'';state.theme=params.get('tema')||'';state.eventPage=Math.max(1,parseInt(params.get('pagina'),10)||1);}
  else if(h==='aventura'||h==='notebook-lm'||h==='constituicao'||h==='musicas'||h==='jornal'||h==='calendario'){state.view=h;
    if(h==='constituicao'){lawState.query=params.get('busca')||'';lawState.topic=params.get('tema')||'';
     lawState.page=Math.max(1,parseInt(params.get('pagina'),10)||1);lawState.article=parseInt(params.get('artigo'),10)||null;}}
   else if(h.startsWith('adv-sec-')){state.view='aventura';}
  else if(h==='pacto'){state.view='aventura';state.adventure='pacto-varzea';}
  else if(h.startsWith('aventura-')){const a=data.adventures.find(x=>x.id===h.slice(9));if(a)state.adventure=a.id;state.view='aventura';}
  else if(h.startsWith('regiao-')){const r=data.regions.find(x=>normalize(x.name).replace(/\s+/g,'-')===h.slice(7));if(r)state.region=r.name;state.regionView=params.get('visao')==='hierarquia'?'hierarchy':'houses';state.hierarchyEra=params.get('epoca')==='antes-1522'?'before':'post';state.view='regioes';}
  else if(/^evento-(mundanos|misticos)-\d+$/.test(h)){const [,kind,id]=h.match(/^evento-(mundanos|misticos)-(\d+)$/);state.view='eventos';state.kind=kind;state.query='';state.theme='';state.deepEvent=+id;}
 }
 readHash();regionSelect.value=state.region;
 if(!window.CORMYR_ARCHIVE_ONLY)fetch('/api/public/catalog',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Catálogo indisponível');return r.json();}).then(result=>{
  for(const item of result.playerHouses||[])PLAYER_HOUSES.add(item.house_id);
  let addedRegionHouse=false;
  for(const item of result.houses||[]){
   const h=data.regions.flatMap(r=>r.houses).find(h=>h.nobleId===item.id);
   if(h){h.catalogClassification=item.classification;h.gallery=item.gallery||[];h.publicNarrative=item.narrative_text;}
   else if(item.id&&item.name&&item.region){
    const reg=data.regions.find(r=>r.name===item.region||normalize(r.name)===normalize(item.region));
    if(reg){
     reg.houses.push({
      name:item.name,region:reg.name,aliases:[item.id],sourceKind:'Cadastro da campanha',
      colors:'',symbol:'',motto:item.motto||'',city:'',castle:item.castle||'',
      crest:item.crest||'',hierarchy:{kind:'documented',parent:null,note:'Casa nobre da Segunda Temporada.'},
      leader:item.lord_name||'',nobleId:item.id,historyBrief:false,
      catalogClassification:item.classification||'Casa de Jogador',
      gallery:item.gallery||[],publicNarrative:item.narrative_text||null,
     });
     addedRegionHouse=true;
    }
   }
  }
  if(addedRegionHouse)renderKingdom();
  renderRegion();renderNobility();
 }).catch(()=>{});

 function showView(view,updateHash=true){state.view=view;document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==`view-${view}`);document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});document.title=({reino:'O Reino',regioes:'Regiões',eventos:'Eventos',aventura:'Aventuras','notebook-lm':'Notebook LM',constituicao:'Constituição de Cormyr',nobreza:'Nobreza',musicas:'Músicas',jornal:'Jornal',calendario:'Calendário'}[view]||'Cormyr')+' · Atlas de Cormyr';
  // O jornal e o calendário só carregam quando o leitor abre a respectiva seção.
  if(view==='jornal'){const frame=document.getElementById('newspaper-frame');if(frame&&!frame.getAttribute('src'))frame.setAttribute('src',frame.dataset.src||'/jornal?embed=1');}
  if(view==='calendario'){const frame=document.getElementById('chronicle-frame');if(frame&&!frame.getAttribute('src'))frame.setAttribute('src',frame.dataset.src||'/cormyr/calendar.html');}
  if(updateHash)writeRoute(true);}
 document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',event=>{
  // Itens do menu são links: Ctrl/Cmd/Shift/clique do meio abrem nova guia pelo navegador;
  // o clique comum troca a seção aqui mesmo, sem recarregar.
  if(b.tagName==='A'){if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();}
  // Choosing Nobreza in the main menu always opens the catalogue, never the previous noble sheet.
  // Direct #nobreza?house=... links and deliberate suzerain navigation still open an individual house.
  if(b.dataset.view==='nobreza'){
   state.noble.house='';
   state.houseHistory=[];
   renderNobility();
  }
  // Opening Regiões from the main menu starts on Terras da Coroa.
  // Explicit #regiao-... URLs and dropdown changes still select other regions.
  if(b.dataset.view==='reino'){state.kingdomTab='coroa';renderKingdomTabs();}
  if(b.dataset.view==='regioes'){
   state.region='Crownlands';
   state.regionView='houses';
   state.hierarchyEra='post';
   state.houseQuery='';
   regionSelect.value=state.region;
   renderRegion();
  }
  showView(b.dataset.view);
  const h=document.querySelector('#view-'+state.view+' h1');h?.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
 }));

 // O Reino: mapa regional com áreas clicáveis, atalhos para as onze regiões e capítulos em abas.
 // As áreas são aproximadas em torno dos NOMES impressos no mapa (porcentagens da imagem 1536x1146);
 // não representam fronteiras oficiais.
 const KINGDOM_MAP_SPOTS=[
  {region:'Veilstone',label:'Veilstone',x:20.31,y:23.12,w:15.76,h:9.77},
  {region:'Stonelands',label:'StoneLands',x:57.88,y:14.31,w:19.21,h:10.99},
  {region:'Volkumburgh',label:'Volkumburgh',x:80.14,y:23.65,w:18.68,h:8.81},
  {region:'Helmlands',label:'Helmlands',x:39.97,y:32.90,w:18.42,h:9.77},
  {region:'Elfhold',label:'Elfhold',x:66.60,y:35.08,w:13.54,h:10.03},
  {region:'Ferlin',label:'Ferlin',x:6.84,y:47.99,w:11.59,h:9.08},
  {region:'Swordmark',label:'Swordmark',x:25.78,y:41.71,w:9.11,h:22.86},
  {region:'Crownlands',label:'Crownlands',x:37.76,y:55.41,w:19.14,h:9.16},
  {region:'Shieldmark',label:'Shieldmark',x:67.90,y:55.67,w:18.68,h:10.12},
  {region:'Horselands',label:'Horselands',x:9.64,y:76.09,w:19.79,h:10.91},
  {region:'Dragon Coast',label:'Costa do Dragão',x:44.14,y:89.53,w:29.75,h:7.16},
 ];
 const regionHash=name=>'#regiao-'+normalize(name).replace(/\s+/g,'-');
 function renderKingdom(){
  const regions=KINGDOM_MAP_SPOTS.map(spot=>({...spot,data:data.regions.find(r=>r.name===spot.region)})).filter(x=>x.data);
  const total=data.regions.reduce((n,r)=>n+r.houses.length,0);
  if($('kingdom-house-count'))$('kingdom-house-count').textContent=String(total);
  $('kingdom-map-hotspots').innerHTML=regions.map(r=>`<a class="kingdom-spot" href="${regionHash(r.region)}" data-kingdom-region="${esc(r.region)}" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%" aria-label="Abrir a região ${esc(r.label)}"><span class="sr-only">${esc(r.label)}</span></a>`).join('');
  const sorted=[...regions].sort((a,b)=>a.label.localeCompare(b.label,'pt-BR'));
  $('kingdom-region-links').innerHTML=sorted.map(r=>`<a class="kingdom-region-chip" href="${regionHash(r.region)}" data-kingdom-region="${esc(r.region)}"><strong>${esc(r.label)}</strong><small>${esc(r.data.subtitle)} · ${r.data.houses.length} casas</small></a>`).join('');
  const hint=$('kingdom-map-hint'),defaultHint=hint.textContent;
  const describe=name=>{const r=regions.find(x=>x.region===name);if(!r)return;hint.innerHTML=`<strong>${esc(r.label)}</strong> · ${esc(r.data.subtitle)} · Casa principal: ${esc(r.data.major)} · ${r.data.houses.length} casas`;$('view-reino').querySelectorAll('[data-kingdom-region]').forEach(a=>a.classList.toggle('is-hover',a.dataset.kingdomRegion===name));};
  const reset=()=>{hint.textContent=defaultHint;$('view-reino').querySelectorAll('.is-hover').forEach(a=>a.classList.remove('is-hover'));};
  $('view-reino').querySelectorAll('[data-kingdom-region]').forEach(a=>{
   a.addEventListener('mouseenter',()=>describe(a.dataset.kingdomRegion));a.addEventListener('focus',()=>describe(a.dataset.kingdomRegion));
   a.addEventListener('mouseleave',reset);a.addEventListener('blur',reset);
   a.addEventListener('click',event=>{
    // Links reais: Ctrl/Cmd/Shift/clique do meio abrem a região em nova guia.
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();
    state.region=a.dataset.kingdomRegion;state.regionView='houses';state.hierarchyEra='post';state.houseQuery='';regionSelect.value=state.region;renderRegion();showView('regioes');
    window.scrollTo({top:0,behavior:'instant'});document.querySelector('#view-regioes h1')?.focus({preventScroll:true});
   });
  });
  $('kingdom-map-expand').addEventListener('click',()=>$('view-reino').querySelector('.kingdom-map-figure img')?.click());
  const tabs=[...document.querySelectorAll('[data-kingdom-tab]')];
  tabs.forEach((tab,i)=>{
   tab.addEventListener('click',()=>{state.kingdomTab=tab.dataset.kingdomTab;renderKingdomTabs();writeRoute();});
   tab.addEventListener('keydown',event=>{const step={ArrowRight:1,ArrowLeft:-1}[event.key];let next=null;if(step)next=tabs[(i+step+tabs.length)%tabs.length];if(event.key==='Home')next=tabs[0];if(event.key==='End')next=tabs[tabs.length-1];if(next){event.preventDefault();next.focus();next.click();}});
  });
 }
 function renderKingdomTabs(){
  document.querySelectorAll('[data-kingdom-tab]').forEach(tab=>{const on=tab.dataset.kingdomTab===state.kingdomTab;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;$('kingdom-panel-'+tab.dataset.kingdomTab).hidden=!on;});
 }
 renderKingdom();
 function regionAtEra(region,era='post'){
  if(!['Elfhold','Helmlands'].includes(region.name))return region;
  const oldMajor=region.name==='Elfhold'?'Drauthglas':'Marliir';
  const houses=region.houses.map(h=>({...h,hierarchy:{...h.hierarchy}}));
  if(era==='before'){
   for(const h of houses){const q=h.hierarchy;
    if(q.formerParent===oldMajor){q.parent=oldMajor;q.kind='documented';q.note='Vassalagem anterior à mudança regional de 1522.';}
    if(q.parent===oldMajor)q.kind='documented';
    if(h.name===region.major){q.parent=oldMajor;q.kind='documented';q.note='Vassalagem anterior à mudança regional de 1522.';q.source=h.sources.find(x=>x.label==='Documento da casa')?.url||q.source;}
    if(h.name===oldMajor){q.parent=null;q.kind='regional';q.note='Autoridade regional anterior a 1522.';}
    if(h.name===oldMajor||h.name===region.major){delete h.status;delete h.note;}
   }
  }else{
   for(const h of houses){const q=h.hierarchy;if(q.kind==='historical'&&q.parent===oldMajor){q.parent=null;q.kind='unknown';q.note='Após a mudança de 1522, o suserano direto desta casa ainda precisa de confirmação. Consulte a visão anterior para o vínculo histórico.';}}
  }
  return {...region,major:era==='before'?oldMajor:region.major,houses,era};
 }
 function hierarchyMap(region,era='post'){
  const temporal=['Elfhold','Helmlands'].includes(region.name);region=regionAtEra(region,era);const before=temporal&&era==='before';
  const houses=region.houses,byName=new Map(houses.map(h=>[h.name,h]));
  const linked=h=>['documented','regional'].includes(h.hierarchy?.kind);
  const children=name=>houses.filter(h=>h.name!==region.major&&linked(h)&&h.hierarchy.parent===name);
  const labels={unknown:'Suserano a definir',historical:'Vínculo anterior',review:'Vínculo a conferir',documented:'Vínculo documentado',regional:before?'Major House · Antes de 1522':'Major House · Pós-1522',crown:'Royal House'};
  function card(h){const q=h.hierarchy||{kind:'unknown'};return `<button type="button" class="hierarchy-house ${q.kind==='regional'||q.kind==='crown'?'hierarchy-major':''} ${q.kind==='crown'?'hierarchy-royal-house':''} ${q.kind==='historical'?'hierarchy-historical':''}" data-hierarchy-house="${esc(h.name)}" aria-label="Abrir ficha da Casa ${esc(h.name)}. ${esc(labels[q.kind])}"><img src="${esc(h.crest)}" alt="" width="46" height="64" loading="lazy"><span><strong>${esc(h.name)}</strong><small>${esc(h.clanRank?`Clã ${h.clanRank} · ${h.clanBranch}`:labels[q.kind])}</small>${q.kind==='historical'&&q.parent?`<small>Registro anterior: ${esc(q.parent)}</small>`:''}</span></button>`;}
  function branch(h){const kids=children(h.name);return `<li>${card(h)}${kids.length?`<ul class="hierarchy-children">${kids.map(branch).join('')}</ul>`:''}</li>`;}
  const major=byName.get(region.major),crown=data.regions.flatMap(r=>r.houses).find(h=>h.name==='Phelles');
  const royal=houses.filter(h=>h.name!==region.major&&linked(h)&&h.hierarchy.parent==='Phelles'&&!byName.has('Phelles'));
  const roots=houses.filter(h=>h.name!==region.major&&!royal.includes(h)&&(!linked(h)||!byName.has(h.hierarchy.parent)));
  const main=children(region.major);
  const grouped=region.hierarchyGroups?`<p class="clan-explanation">${esc(region.hierarchyNote)}</p><div class="clan-branches">${region.hierarchyGroups.map(g=>`<section class="clan-branch"><h4>Ramo ${esc(g.name)}</h4><p class="small">Vassalos diretos de ${esc(region.major)}</p><ul class="hierarchy-forest clan-list">${g.houses.map(n=>branch(byName.get(n))).join('')}</ul></section>`).join('')}</div>`:'';
  const documented=houses.filter(h=>h.hierarchy?.kind==='documented').length;
  return `<section class="hierarchy-section" aria-labelledby="hierarchy-title"><div class="hierarchy-heading"><div><p class="eyebrow">LAÇOS ENTRE AS CASAS</p><h3 id="hierarchy-title">Hierarquia e vassalagem</h3></div><span class="hierarchy-count">${houses.length} casas · ${documented} vínculos documentados</span></div>${temporal?`<div class="hierarchy-era" role="group" aria-label="Época da hierarquia"><button type="button" data-hierarchy-era="before" aria-pressed="${before}" class="region-view-button ${before?'active':''}">Antes de 1522</button><button type="button" data-hierarchy-era="post" aria-pressed="${!before}" class="region-view-button ${!before?'active':''}">Pós-1522</button></div><p class="era-context">${before?(region.name==='Elfhold'?'Elfhold sob a Coroa de Aelar Drauthglas, antes da reintegração ao reino.':'Helmlands sob a Casa Marliir, antes de sua destituição.'):(region.name==='Elfhold'?'Após a renúncia régia de Aelar, Vaylan assume como Major House de Elfhold.':'Após a destituição de Marliir, Evenhand assume as Helmlands, com sede em Arabel.')} ${!before?'Os vínculos vigentes refletem as transferências confirmadas pelo Narrador; os anteriores permanecem no histórico.':'Recorte anterior à transição de 1522; não reúne todas as mudanças ao longo da primeira temporada.'}</p>`:''}<p class="hierarchy-help">${before?'A autoridade regional e os vínculos seguem os registros anteriores à transição.':'A Coroa e a casa principal seguem o quadro de 1522.'} As linhas entre casas representam relações explícitas do acervo; selecione um brasão para consultar a ficha e a fonte.</p><div class="hierarchy-scroll" tabindex="0" role="region" aria-label="Mapa de hierarquia de ${esc(region.name)}"><div class="hierarchy-crown">${!before&&region.major!=='Phelles'?card(crown)+`<div class="hierarchy-trunk"><span>Autoridade regional em 1522</span></div>`:''}${card(major)}</div>${grouped|| (main.length?`<ul class="hierarchy-forest hierarchy-main">${main.map(branch).join('')}</ul>`:'<p class="hierarchy-empty">Os vínculos diretos desta casa com as demais ainda não estão identificados no acervo consultado.</p>')}${royal.length?`<div class="hierarchy-royal"><h4>Vassalagem direta à Coroa</h4><p>Estas casas respondem diretamente à Casa Phelles.</p><ul class="hierarchy-forest">${royal.map(branch).join('')}</ul></div>`:''}${roots.length?`<div class="hierarchy-unplaced"><h4>Ramos com ligação superior a confirmar</h4><p>Estar nesta região não comprova vassalagem direta à casa principal. Os ramos abaixo preservam os vínculos internos documentados; registros anteriores e casas sem suserano definido ficam sinalizados.</p><ul class="hierarchy-forest">${roots.map(branch).join('')}</ul></div>`:''}</div><p class="hierarchy-legend"><span class="legend-line"></span> Vassalagem documentada <span class="legend-history">Registro anterior</span> Vínculo afetado por mudança política ou condição histórica.</p></section>`;
 }
 function musicLinks(songs,label){const valid=(songs||[]).filter(song=>window.CORMYR_YOUTUBE?.parse(song.url));if(!valid.length)return '';return `<section class="music-links" aria-label="${esc(label)}"><div><p class="eyebrow">TRILHA DE CORMYR</p><h4>${esc(label)}</h4></div><div class="music-actions">${valid.map(song=>`<div class="music-catalogue-track"><a class="music-button" href="${esc(song.url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span><span>${esc(song.title)}<small>Ouvir no YouTube</small></span></a><button type="button" class="quiet bard-preview-button" data-bard-title="${esc(song.title)}" data-bard-preview="${esc(song.url)}">▶ Ouvir aqui</button></div>`).join('')}<a class="music-playlist" href="${esc(data.musicPlaylist)}" target="_blank" rel="noopener noreferrer">Ver playlist completa ↗</a></div></section>`;}
 function regionMap(region){
  const map=region.map;
  return `<section class="region-map panel" aria-labelledby="region-map-title"><div class="region-map-heading"><h3 id="region-map-title">Mapa</h3></div>${map?`<figure class="region-map-figure"><a class="region-map-zoom" href="${esc(map.src)}" target="_blank" rel="noopener" aria-label="Ampliar mapa de ${esc(region.name)}"><img src="${esc(map.src)}" alt="${esc(map.alt)}" width="${map.width}" height="${map.height}" loading="lazy" decoding="async"></a></figure><div class="region-map-actions"><button type="button" class="quiet region-map-expand" data-map-expand aria-label="Ampliar mapa de ${esc(region.name)}">Ampliar</button><a class="quiet map-download" href="${esc(map.src)}" download="${esc(map.filename)}" aria-label="Baixar mapa de ${esc(region.name)}">Baixar Mapa</a></div>`:'<p class="region-map-empty">Mapa ainda não disponível.</p>'}</section>`;
 }
 function regionRankLabel(region,major){const kind=major?.hierarchy?.kind;return (region.major===ROYAL_HOUSE||kind==='crown')?'Royal House':'Major House';}
 function regionMusicControls(region){
  const song=(region.music||[]).find(item=>window.CORMYR_YOUTUBE?.parse(item.url));
  const watch=song?window.CORMYR_YOUTUBE.parse(song.url).watchUrl:'';
  const playlist=data.musicPlaylist||'';
  if(!song)return '<p class="region-banner-note small">Esta região ainda não tem trilha publicada.</p>';
  const yt='<svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect x="1" y="1" width="26" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 6l8 4-8 4z" fill="currentColor"/></svg>';
  const list='<svg viewBox="0 0 28 24" width="28" height="24" aria-hidden="true"><path d="M2 5h14M2 11h14M2 17h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M22 4v12.5" stroke="currentColor" stroke-width="2.2" fill="none"/><ellipse cx="19.4" cy="17.5" rx="3.2" ry="2.6" fill="currentColor"/><path d="M22 4l4 2" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>';
  return `<div class="region-banner-controls" role="group" aria-label="Trilha de ${esc(region.name)}"><button type="button" class="region-banner-button is-play" data-region-play="${esc(watch)}" data-region-title="${esc(song.title)}" aria-pressed="false" aria-label="Tocar ${esc(song.title)} aqui no site" title="Tocar aqui"><span class="pennant-icon" aria-hidden="true" data-region-play-icon>▶</span><span class="pennant-label" data-region-play-text>Tocar</span></button><a class="region-banner-button" href="${esc(watch)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${esc(song.title)} no YouTube (nova aba)" title="Abrir no YouTube"><span class="pennant-icon" aria-hidden="true">${yt}</span><span class="pennant-label">YouTube</span></a>${playlist?`<button type="button" class="region-banner-button" data-region-playlist="${esc(playlist)}" aria-label="Tocar a playlist completa de Cormyr aqui no site" title="Playlist completa"><span class="pennant-icon" aria-hidden="true">${list}</span><span class="pennant-label">Lista</span></button>`:''}</div><p class="region-banner-status small" role="status" aria-live="polite" data-region-music-status></p>`;
 }
 function isRegionHeading(line){
  const text=line.trim();
  return text.length>=5&&text.length<=110&&!/^(?:[-*•]|\d+[.)])\s/.test(text)
   &&/[A-ZÀ-Ý]/.test(text)&&text===text.toUpperCase()
   &&!/[.!?;:]$/.test(text);
 }
 function renderRegionText(fullText){
  const parts=fullText.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
  const heads=[],body=[];let list=[];
  const flush=()=>{if(list.length){body.push('<ul>'+list.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>');list=[];}};
  for(const text of parts){
   if(isRegionHeading(text)){
    flush();const id='region-topic-'+heads.length;heads.push({id,text});
    body.push('<h4 id="'+id+'">'+esc(text)+'</h4>');
   }else if(/^(?:[-*•]|\d+[.)])\s+/.test(text)){
    list.push(text.replace(/^(?:[-*•]|\d+[.)])\s+/,''));
   }else{flush();body.push('<p>'+esc(text)+'</p>');}
  }
  flush();
  const toc=heads.length>1?'<nav class="region-text-toc" aria-label="Índice do texto regional"><strong>Neste registro</strong><ul>'+heads.map(h=>'<li><a href="#'+h.id+'">'+esc(h.text)+'</a></li>').join('')+'</ul></nav>':'';
  return toc+body.join('');
 }
 function syncRegionMusic(){
  const root=$('region-content');if(!root)return;
  const bard=window.CORMYR_BARD;const state=bard?bard.state():'stopped';
  const button=root.querySelector('[data-region-play]');
  const status=root.querySelector('[data-region-music-status]');
  if(button){
   const mine=bard&&bard.url()===button.dataset.regionPlay;
   const playing=mine&&state==='playing';
   const busy=mine&&state==='loading';
   button.setAttribute('aria-pressed',playing?'true':'false');
   button.setAttribute('aria-label',(playing?'Pausar ':'Tocar ')+button.dataset.regionTitle+' aqui no site');
   const icon=button.querySelector('[data-region-play-icon]');const text=button.querySelector('[data-region-play-text]');
   if(icon)icon.textContent=playing?'⏸':'▶';
   if(text)text.textContent=playing?'Pausar':busy?'Carregando':'Tocar';
  }
  if(status)status.textContent=state==='error'?'O vídeo não pôde ser tocado aqui. Use o botão YouTube.':'';
 }
 document.addEventListener('cormyr:bard-state',syncRegionMusic);
 var lastRegionName=null,lastRegionTracks=[];
 function renderRegion(){if(lastRegionName&&lastRegionName!==state.region&&window.CORMYR_BARD&&(lastRegionTracks.includes(window.CORMYR_BARD.url())))window.CORMYR_BARD.stop();lastRegionName=state.region;lastRegionTracks=[data.musicPlaylist,...((data.regions.find(x=>x.name===state.region)?.music)||[]).map(m=>window.CORMYR_YOUTUBE?.parse(m.url)?.watchUrl)];const region=data.regions.find(x=>x.name===state.region);const overview=state.regionView==='hierarchy'?regionAtEra(region,state.hierarchyEra):region;const major=overview.houses.find(h=>normalize(h.name)===normalize(overview.major));const past=overview.era==='before';
 {const t=document.querySelector('.region-view-toolbar'),home=document.querySelector('.atlas-controls');if(t&&home&&!home.contains(t))home.append(t);}
 $('region-content').innerHTML=`<header class="region-hero"><p class="region-hero-eyebrow">${esc(region.subtitle)}</p><h3 class="region-gothic">${esc(region.name)}</h3><button type="button" id="region-change" class="quiet">Mudar região</button></header><div class="region-stage"><div class="region-stage-map">${regionMap(region)}</div><div class="region-overview region-stage-text"><div class="region-text"><p class="region-meta">${regionRankLabel(region,major)}: <strong>${esc(overview.major)}</strong></p><p class="region-description">${esc(region.description)}</p><p class="politics"><strong>${past?'Antes de 1522.':'Quadro de 1522.'}</strong> ${past?esc(region.name==='Elfhold'?'Elfhold sob a autoridade régia de Aelar Drauthglas, antes da reintegração ao reino.':'Helmlands sob a Casa Marliir, antes de sua destituição.'):esc(region.politics)}</p>${region.fullText||region.fullTextPath?`<div id="region-full-text" class="region-full-text" hidden><p class="small">Texto integral do acervo regional. Os registros históricos podem descrever períodos anteriores ao quadro de 1522.</p></div><div class="region-read-actions"><button type="button" id="region-read-more" class="quiet" aria-expanded="false" aria-controls="region-full-text">Ler mais</button></div>`:''}</div></div><aside class="region-pennant" aria-label="Brasão e trilha de ${esc(region.name)}"><div class="pennant-wood"><div class="pennant-gold"><div class="pennant-body"><div class="pennant-crest">${major.crest?`<img class="region-banner" src="${esc(major.crest)}" alt="Brasão da Casa ${esc(overview.major)}" width="134" height="190">`:`<div class="crest-missing">${esc(overview.major)}<small>Brasão não localizado</small></div>`}</div>${regionMusicControls(region)}<span class="pennant-fleur" aria-hidden="true">⚜</span></div></div></div></aside></div><div class="region-list-head"><div class="house-heading"><h3>Casas de ${esc(region.name)}</h3><p>${region.houses.length} casas no acervo</p></div><div class="region-list-bar"><div id="region-toolbar-slot"></div><div class="region-download-bar"><button type="button" id="download-region-png" class="quiet region-download">Baixar casas da Região</button><span id="download-region-status" class="download-status" role="status" aria-live="polite"></span></div></div></div><div id="region-hierarchy-view"${state.regionView==='hierarchy'?'':' hidden'}>${hierarchyMap(region,state.hierarchyEra)}</div><div id="region-houses-view"${state.regionView==='houses'?'':' hidden'}><div class="house-search"><label for="house-search">Buscar casa nesta região<input id="house-search" type="search" placeholder="Nome, cidade ou castelo…" value="${esc(state.houseQuery)}"></label><button type="button" id="house-search-clear" class="quiet">Limpar filtros</button></div><p id="house-search-result" class="small" role="status" aria-live="polite"></p><div class="houses-grid">${region.houses.map((h,index)=>`<button type="button" class="house-card${PLAYER_HOUSES.has(h.nobleId)?' player-house':''}${h.name===ROYAL_HOUSE?' royal-house':!PLAYER_HOUSES.has(h.nobleId)&&(h.catalogClassification==='major'||h.name===region.major)?' major-house':''}" data-house="${index}" aria-label="Abrir ficha da Casa ${esc(h.name)}"><div class="crest-frame">${h.crest?`<img src="${esc(h.crest)}" alt="Brasão da Casa ${esc(h.name)}" loading="lazy" decoding="async" width="160" height="232">`:`<div class="crest-missing">${esc(h.name)}<small>Brasão não localizado no acervo</small></div>`}</div><div class="house-caption"><strong>${esc(h.name)}</strong><span class="${h.name===ROYAL_HOUSE?'royal':h.name===region.major?'major':''}">${h.name===ROYAL_HOUSE?'ROYAL HOUSE':h.name===region.major?'MAJOR HOUSE':'CASA NOBRE'}</span>${PLAYER_HOUSES.has(h.nobleId)?'<span class="player-tag">Casa de Jogador</span>':''}</div></button>`).join('')}</div><section id="cross-region-results" class="cross-region-results" hidden></section></div>`;
 const controls=document.querySelector('.region-view-toolbar'),slot=document.getElementById('region-toolbar-slot');if(controls&&slot)slot.append(controls);
 const regionRoot=$('region-content');
 regionRoot.querySelector('#region-change')?.addEventListener('click',()=>{regionSelect.scrollIntoView({block:'center'});regionSelect.focus();});
 regionRoot.querySelector('[data-map-expand]')?.addEventListener('click',()=>regionRoot.querySelector('.region-map-zoom img')?.click());
 const playButton=regionRoot.querySelector('[data-region-play]');
 const playlistButton=regionRoot.querySelector('[data-region-playlist]');
 const musicStatus=regionRoot.querySelector('[data-region-music-status]');
 if(playButton)playButton.addEventListener('click',()=>{
  const bard=window.CORMYR_BARD;
  if(!bard){if(musicStatus)musicStatus.textContent='O reprodutor não está disponível. Use o botão YouTube.';return;}
  const url=playButton.dataset.regionPlay;
  const active=bard.url()===url&&['playing','paused','loading'].includes(bard.state());
  if(active&&bard.state()!=='loading'){bard.toggle();return;}
  if(!active&&!bard.play(url,playButton.dataset.regionTitle)&&musicStatus)musicStatus.textContent='Não foi possível tocar. Use o botão YouTube.';
 });
 if(playlistButton)playlistButton.addEventListener('click',()=>{
  const bard=window.CORMYR_BARD;
  if(!bard||!bard.playPlaylist(playlistButton.dataset.regionPlaylist,'Playlist de Cormyr')){if(musicStatus)musicStatus.textContent='Não foi possível tocar a playlist aqui. Use o botão YouTube.';}
 });
 syncRegionMusic();
 const readMore=document.getElementById('region-read-more');
 if(readMore)readMore.addEventListener('click',async()=>{
  const target=document.getElementById('region-full-text');
  const expanded=readMore.getAttribute('aria-expanded')==='true';
  if(expanded){target.hidden=true;readMore.setAttribute('aria-expanded','false');readMore.textContent='Ler mais';readMore.scrollIntoView({block:'nearest',behavior:'instant'});readMore.focus({preventScroll:true});return;}
  readMore.disabled=true;readMore.textContent='Carregando…';
  try{
   if(!region.fullText){
    const response=await fetch(region.fullTextPath,region.name==='Crownlands'?{cache:'no-cache'}:undefined);
    if(!response.ok)throw new Error('Texto indisponível');
    const document=await response.json();
    if(typeof document.text!=='string')throw new Error('Texto inválido');
    region.fullText=document.text;
   }
   if(!readMore.isConnected)return;
   target.innerHTML='<p class="small">Texto integral do acervo regional. Os registros históricos podem descrever períodos anteriores ao quadro de 1522.</p>'+renderRegionText(region.fullText);
   target.hidden=false;readMore.setAttribute('aria-expanded','true');readMore.textContent='Ler menos';
  }catch{
   if(!readMore.isConnected)return;
   target.hidden=false;target.innerHTML='<p role="alert">Não foi possível carregar o texto. Tente novamente.</p>';readMore.textContent='Tentar novamente';
  }finally{readMore.disabled=false;}
 });
 $('region-content').querySelectorAll('[data-hierarchy-house]').forEach(b=>b.addEventListener('click',()=>{const h=regionAtEra(region,state.hierarchyEra).houses.find(h=>h.name===b.dataset.hierarchyHouse)||data.regions.flatMap(r=>r.houses).find(h=>h.name===b.dataset.hierarchyHouse);if(h)openHouse(h);}));
 $('region-content').querySelectorAll('[data-hierarchy-era]').forEach(b=>b.addEventListener('click',()=>{state.hierarchyEra=b.dataset.hierarchyEra;renderRegion();writeRoute();document.querySelector(`[data-hierarchy-era="${state.hierarchyEra}"]`).focus({preventScroll:true});}));
 $('region-content').querySelectorAll('[data-house]').forEach(b=>b.addEventListener('click',()=>openHouse(region.houses[+b.dataset.house])));
 const houseSearch=document.getElementById('house-search');
 function filterHouses(){
  const q=normalize(state.houseQuery.trim());let count=0;
  document.querySelectorAll('[data-house]').forEach(b=>{
   const h=region.houses[+b.dataset.house];
   const match=!q||normalize([h.name,h.city,h.castle,h.leader,h.motto,...(h.aliases||[])].join(' ')).includes(q);
   b.hidden=!match;if(match)count++;
  });
  const result=document.getElementById('house-search-result');
  result.textContent=q?(count?`${count} de ${region.houses.length} casas encontradas nesta região.`:'Nenhuma casa nesta região; veja outras regiões abaixo.'):'';
  const across=document.getElementById('cross-region-results');
  const others=q.length>=2?data.regions.filter(r=>r.name!==region.name).flatMap(r=>r.houses.filter(h=>normalize([h.name,h.city,h.castle,h.leader,h.motto,...(h.aliases||[])].join(' ')).includes(q)).map(h=>({h,r}))):[];
  across.hidden=!others.length;
  across.innerHTML=others.length?`<h4>Encontradas em outras regiões de Cormyr (${others.length})</h4>`+
   others.slice(0,30).map(({h,r})=>`<button type="button" data-other-noble="${esc(h.nobleId)}">${esc(h.name)} <small>· ${esc(r.name)}${h.city?' · '+esc(h.city):''}</small></button>`).join(''):'';
 }
 document.getElementById('cross-region-results').addEventListener('click',e=>{
  const b=e.target.closest('[data-other-noble]');
  if(!b)return;
  const target=data.regions.flatMap(r=>r.houses).find(h=>h.nobleId===b.dataset.otherNoble);
  if(target)openHouse(target);
 });
 houseSearch.addEventListener('input',()=>{state.houseQuery=houseSearch.value;filterHouses();});document.getElementById('house-search-clear').addEventListener('click',()=>{state.houseQuery='';houseSearch.value='';filterHouses();houseSearch.focus();});filterHouses();
 document.querySelectorAll('[data-region-view]').forEach(b=>{const active=b.dataset.regionView===state.regionView;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});

 }
 const nobleCatalogReturnKey='nobleCatalogReturn';
 let nobleCatalogReturn=null;
 function captureNobleCatalogPosition(h){
  if(state.view==='nobreza'&&!$('noble-catalog').hidden){
   nobleCatalogReturn={hash:routeHash(),scrollY:window.scrollY,focusId:h.nobleId};
   history.replaceState({...history.state,[nobleCatalogReturnKey]:nobleCatalogReturn},'',location.href);
  }else if(state.view!=='nobreza')nobleCatalogReturn=null;
 }
 function restoreNobleCatalogPosition(fromBrowser=false){
  if(state.view!=='nobreza'||state.noble.house)return;
  const remembered=fromBrowser?history.state?.[nobleCatalogReturnKey]:nobleCatalogReturn;
  if(!remembered||remembered.hash!==routeHash())return;
  requestAnimationFrame(()=>{
   if(state.view!=='nobreza'||state.noble.house)return;
   const focused=[...$('noble-list').querySelectorAll('[data-noble]')].find(b=>b.dataset.noble===remembered.focusId);
   if(focused)focused.focus({preventScroll:true});
   if(Number.isFinite(remembered.scrollY))window.scrollTo({top:Math.max(0,remembered.scrollY),behavior:'instant'});
  });
 }
 function openHouse(h){
  if(!h)return;
  captureNobleCatalogPosition(h);
  const previous=nobleHouses.find(x=>x.nobleId===state.noble.house);
  if(previous&&previous.nobleId!==h.nobleId)state.houseHistory.push(previous.nobleId);
  state.noble.house=h.nobleId;renderNobility();showView('nobreza');$('noble-detail').scrollIntoView({block:'start',behavior:'instant'});document.getElementById('house-title')?.focus({preventScroll:true});
 }
 $('house-history-back')?.addEventListener('click',()=>{
  const previous=state.houseHistory.pop(),target=nobleHouses.find(x=>x.nobleId===previous);
  if(target){state.noble.house=target.nobleId;renderNobility();writeRoute(true);}
 });
  function renderHouseGallery(h){
  let gallery=document.getElementById('house-gallery');
  if(!gallery){gallery=document.createElement('section');gallery.id='house-gallery';
   gallery.className='house-gallery';document.getElementById('noble-detail').append(gallery);}
  const images=Array.isArray(h.driveGallery)?h.driveGallery:
   Array.isArray(h.gallery)?h.gallery.filter(x=>x&&typeof x==='object'&&x.path):[];
  const cards=images.map(image=>{
   if(!/^public-house\/[a-z0-9-]+\/[A-Za-z0-9_-]+$/.test(image.path))return '';
   const url='/api/public/gallery-image?path='+encodeURIComponent(image.path);
   const label=String(image.name||'Imagem da Casa').replace(/\.(png|jpe?g|webp|gif)$/i,'');
   return '<figure class="castle-gallery-artwork"><div class="castle-gallery-frame"><div class="castle-gallery-mat"><div class="castle-gallery-canvas"><a href="'+url+'" target="_blank" rel="noopener"><img src="'+url+'" alt="'+esc(label)+'" loading="lazy"></a></div></div><span class="castle-frame-corner corner-tl" aria-hidden="true"></span><span class="castle-frame-corner corner-tr" aria-hidden="true"></span><span class="castle-frame-corner corner-bl" aria-hidden="true"></span><span class="castle-frame-corner corner-br" aria-hidden="true"></span></div><figcaption class="castle-gallery-plaque"><span class="plaque-rivet" aria-hidden="true">•</span><span class="plaque-title">'+esc(label)+'</span><span class="plaque-rivet" aria-hidden="true">•</span></figcaption><div style="margin-top:10px;z-index:2"><a class="quiet" href="'+url+'&download=1&name='+encodeURIComponent(image.name||'imagem')+'">Baixar imagem</a></div></figure>';
  }).join('');
  gallery.innerHTML='<h3>Galeria</h3>'+(cards?'<div class="castle-art-gallery-grid">'+cards+'</div>':
   '<p class="small">'+(h.galleryLoading?'Consultando imagens…':h.galleryError?'Galeria temporariamente indisponível.':'Nenhuma imagem cadastrada.')+'</p>'+
   (h.galleryError?'<button type="button" class="quiet" id="house-gallery-retry">Tentar novamente</button>':''));
  gallery.querySelector('#house-gallery-retry')?.addEventListener('click',()=>{
   h.galleryError=false;h.galleryRetryCount=0;loadDriveGallery(h);renderHouseGallery(h);
  });
  gallery.style.display='block';
 }
 function loadDriveGallery(h){
  if(h.galleryLoaded||h.galleryLoading)return;
  h.galleryLoading=true;
  fetch('/api/public/house-gallery?house='+encodeURIComponent(h.nobleId),{cache:'no-store'})
   .then(r=>{if(!r.ok)throw Error('gallery_unavailable');return r.json();})
   .then(d=>{if(d.houseId!==h.nobleId||!Array.isArray(d.images))throw Error('gallery_invalid');
     h.driveGallery=d.images;h.galleryLoaded=true;h.galleryError=false;h.galleryRetryCount=0;})
   .catch(()=>{
     h.galleryError=true;
     const retries=(h.galleryRetryCount||0)+1;h.galleryRetryCount=retries;
     if(retries<=3)setTimeout(()=>{
       if(state.noble.house===h.nobleId&&!h.galleryLoaded&&!h.galleryLoading)loadDriveGallery(h);
     },retries*2500);
   })
   .finally(()=>{h.galleryLoading=false;if(state.noble.house===h.nobleId)renderHouseGallery(h);});
 }
function watchNobleImages(scope){
 if(!scope)return;
 scope.querySelectorAll('img[data-noble-crest]').forEach(img=>{
  const frame=img.closest('.noble-card__flag,.noble-heraldry-flag');
  const loaded=()=>img.classList.add('is-loaded');
  const missing=()=>frame?.classList.add('is-missing');
  img.addEventListener('load',loaded,{once:true});
  img.addEventListener('error',missing,{once:true});
  if(img.complete){if(img.naturalWidth>0)loaded();else missing();}
 });
}
function renderHouse(h){
 const q=h.hierarchy||{},fmt=window.CORMYR_NOBILITY_FORMAT;
 const parent=nobleHouses.find(x=>normalize(x.name)===normalize(q.parent||''));
 const back=state.houseHistory.length?nobleHouses.find(x=>x.nobleId===state.houseHistory.at(-1)):null;
 const backButton=$('house-history-back');
 if(backButton){backButton.hidden=!back;backButton.textContent=back?'← Voltar à Casa '+back.name:'← Voltar à casa anterior';}
 const kind=h.extinct===true?'Casa extinta':q.kind==='crown'||h.catalogClassification==='royal'?'Casa Real':q.kind==='regional'||h.catalogClassification==='major'?'Casa Maior':'Casa Nobre';
 const fact=(label,value,options={})=>{
  if(value===undefined||value===null||String(value).trim()==='')return '';
  return `<div class="noble-fact${options.wide?' noble-fact--wide':''}"><dt>${esc(label)}</dt><dd>${options.html?value:esc(value)}</dd></div>`;
 };
 const section=(title,fields)=>{
  const body=fields.filter(Boolean).join('');
  return body?`<section class="noble-profile-section"><h3>${esc(title)}</h3><dl>${body}</dl></section>`:'';
 };
 const suzerain=q.parent?(parent&&parent.nobleId!==h.nobleId
  ?`<button type="button" class="house-parent-link" data-parent-noble="${esc(parent.nobleId)}">${esc(q.parent)} · Ver ficha</button>`:esc(q.parent))
  :(q.kind==='crown'?'Coroa reinante':'Não definido no acervo');
 const relations=window.CORMYR_NOBILITY_NAV?.relations(nobleHouses,h);
 const renderRelations=(label,items)=>{
  if(!items?.length)return '';
  return `<section class="noble-profile-section noble-relationship-section"><h3>${esc(label)}</h3><ul class="noble-relationship-list">${items.map(relative=>`<li><button class="noble-related-link" type="button" data-noble-related="${esc(relative.nobleId)}">Casa ${esc(relative.name)}</button><span>${esc(relative.region)}</span></li>`).join('')}</ul></section>`;
 };
 const politicalRelations=renderRelations('Casas sob suserania documentada',relations?.direct)
  +renderRelations('Vínculos históricos registrados',relations?.historical)
  +renderRelations('Vínculos a confirmar',relations?.pending);
 const government=section('Governo e relações políticas',[
  fact(q.kind==='historical'?'Suserania (registro histórico)':'Suserano',suzerain,{html:true,wide:true}),
  fact('Lorde / Lady',h.leader),
  fact('Regência',h.regent),
  fact('Condição',h.status),
 ]);
 const city=fmt?.isMissingPlace(h.city)?'':h.city;
 const castle=fmt?.isMissingPlace(h.castle)?'':h.castle;
 const territory=section('Terras e sede',[
  fact('Região',h.region),
  fact('Cidade',city),
  fact('Castelo',castle),
 ]);
 const lineage=section('Linhagem e investiduras',[
  fact('Ramo',h.clanBranch),
  fact('Precedência',h.clanRank?'Clã '+h.clanRank:null),
  fact('Idade',h.age),
  fact('Raça',h.race),
  fact('Títulos e epítetos',h.titles,{wide:true}),
  fact('Fundação e investiduras',h.founding,{wide:true}),
 ]);
 const colorTokens=fmt?.colorTokens(h.colors)||[{label:h.colors,swatch:null}];
 const colors=h.colors?`<div class="noble-fact"><dt>Cores</dt><dd><div class="noble-color-list">${colorTokens.map(token=>`<span class="noble-color-chip">${token.swatch?`<span class="noble-color-dot" style="--noble-swatch:${token.swatch}" aria-hidden="true"></span>`:''}${esc(token.label)}</span>`).join('')}</div></dd></div>`:'';
 const heraldry=[fact('Lema',h.motto),colors,fact('Símbolo',h.symbol)].filter(Boolean).join('');
 const portrait=h.portrait?`<div class="noble-governor"><img src="${esc(h.portrait)}" alt="Retrato de ${esc(h.leader||h.name)}" loading="lazy"><div><span>Retrato do governante</span><strong>${esc(h.leader||'Casa '+h.name)}</strong></div></div>`:'';
 const flag=h.crest?`<img src="${esc(h.crest)}" data-noble-crest alt="Brasão da Casa ${esc(h.name)}" width="220" height="330" loading="eager">`:'';
 $('house-details').innerHTML=`<article class="noble-profile">
  <header class="noble-profile-heading"><p class="eyebrow">${esc(h.region)} · ${esc(kind)}</p><h2 id="house-title" tabindex="-1">Casa ${esc(h.name)}</h2>${h.description?`<p class="noble-profile-intro">${esc(h.description)}</p>`:''}${portrait}</header>
  <div class="noble-profile-layout"><div class="noble-profile-facts">${government}${politicalRelations}${territory}${lineage}</div>
   <aside class="noble-heraldry-panel" aria-label="Heráldica da Casa ${esc(h.name)}">
    <div class="noble-heraldry-info"><h3>Heráldica</h3>${heraldry?`<dl>${heraldry}</dl>`:'<p class="small">Símbolos heráldicos ainda não registrados.</p>'}</div>
    <figure class="noble-heraldry-flag${h.crest?'':' is-missing'}">${flag}</figure>
   </aside>
  </div></article>`;
 // A área de mídia exibe somente músicas. Brasões e retratos permanecem na ficha,
 // sem apresentar a faixa de ações "Baixar brasão" / "Baixar retrato".
 $('noble-media').innerHTML=musicLinks(h.music,'Música da casa');
 $('noble-media').hidden=!$('noble-media').innerHTML.trim();
 watchNobleImages($('house-details'));
 renderHouseGallery(h);loadDriveGallery(h);
 $('house-details').querySelector('[data-parent-noble]')?.addEventListener('click',()=>{if(parent)openHouse(parent);});
 $('house-details').querySelectorAll('[data-noble-related]').forEach(button=>button.addEventListener('click',()=>{
  const related=nobleHouses.find(x=>x.nobleId===button.dataset.nobleRelated);
  if(related)openHouse(related);
 }));
 const story=$('noble-detail').querySelector('.noble-story');if(story)story.open=true;
 loadHouseHistory(h);
}

 document.querySelectorAll('[data-region-view]').forEach(button=>button.addEventListener('click',()=>{state.regionView=button.dataset.regionView;renderRegion();writeRoute();}));
 regionSelect.addEventListener('change',()=>{state.region=regionSelect.value;state.houseQuery='';renderRegion();showView('regioes');});
 function setThemes(){const themes=[...new Set(data.events.filter(e=>e.kind===state.kind).map(e=>e.theme))];$('theme').innerHTML='<option value="">Todos os temas</option>'+themes.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');if(!themes.includes(state.theme))state.theme='';$('theme').value=state.theme;}
 function filtered(){const q=normalize(state.query.trim());return data.events.filter(e=>e.kind===state.kind&&(!state.theme||e.theme===state.theme)&&(!q||normalize([e.id,e.title,e.hook,e.a,e.b,e.clue,e.theme,e.scale||''].join(' ')).includes(q)));}
 function renderEvents(){const list=filtered(),mystic=state.kind==='misticos';const pages=Math.max(1,Math.ceil(list.length/12));state.eventPage=Math.min(Math.max(1,state.eventPage),pages);const visible=list.slice((state.eventPage-1)*12,state.eventPage*12);$('event-list-title').textContent=mystic?'Eventos místicos':'Eventos mundanos';$('event-count').textContent=`${list.length} encontrados · ${visible.length} nesta página`;
 $('event-help').textContent=mystic?'Magia e mistérios de Faerûn. Adapte os efeitos e custos às regras da sua mesa.':'Petições e conflitos da vida cotidiana. Esta coleção também inclui dez eventos sobre magia no dia a dia.';
 $('event-list').innerHTML=visible.map(e=>`<article class="event-card ${mystic?'mystic':''}" id="evento-${e.kind}-${e.id}" tabindex="-1"><div class="event-meta"><span class="event-number">${mystic?'MÍSTICO':'MUNDANO'} ${String(e.id).padStart(3,'0')}</span><span>${esc(e.scale||e.theme)}</span></div><h3>${esc(e.title)}</h3><p class="hook">${esc(e.hook)}</p><details><summary>Decisões e consequências</summary><dl><dt>UMA DECISÃO</dt><dd>${esc(e.a)}</dd><dt>OUTRA DECISÃO</dt><dd>${esc(e.b)}</dd><dt>O QUE PODE MUDAR A CONVERSA</dt><dd>${esc(e.clue)}</dd></dl>${mystic?`<p class="small">${esc(e.theme)}</p>`:''}</details></article>`).join('');$('empty').hidden=list.length>0;$('random').disabled=!list.length;$('event-pagination').hidden=list.length<=12;$('events-prev').disabled=state.eventPage<=1;$('events-next').disabled=state.eventPage>=pages;$('events-page').textContent=`Página ${state.eventPage} de ${pages}`;
 }
 function chooseKind(kind){state.kind=kind;document.querySelectorAll('[name="kind"]').forEach(r=>r.checked=r.value===kind);setThemes();renderEvents();}
 document.querySelectorAll('[name="kind"]').forEach(r=>r.addEventListener('change',()=>{state.theme='';state.eventPage=1;chooseKind(r.value);writeRoute();}));
 $('search').addEventListener('input',()=>{state.query=$('search').value;state.eventPage=1;renderEvents();writeRoute();});
 $('theme').addEventListener('change',()=>{state.theme=$('theme').value;state.eventPage=1;renderEvents();writeRoute();});
 $('reset').addEventListener('click',()=>{state.query='';state.theme='';state.eventPage=1;$('search').value='';$('theme').value='';renderEvents();writeRoute();});
 function eventPage(delta){state.eventPage+=delta;renderEvents();writeRoute();$('event-list-title').scrollIntoView({block:'start',behavior:'instant'});$('event-list-title').focus({preventScroll:true});}
 $('events-prev').addEventListener('click',()=>eventPage(-1));$('events-next').addEventListener('click',()=>eventPage(1));
 function revealEvent(id,updateHash=true){const index=filtered().findIndex(e=>e.id===id);if(index<0)return;state.eventPage=Math.floor(index/12)+1;renderEvents();const el=$(`evento-${state.kind}-${id}`);if(!el)return;el.classList.add('selected');el.querySelector('details').open=true;el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});el.focus({preventScroll:true});if(updateHash)history.pushState(null,'',`#evento-${state.kind}-${id}`);}
 $('random').addEventListener('click',()=>{const pool=filtered();if(pool.length)revealEvent(pool[Math.floor(Math.random()*pool.length)].id);});
 async function downloadRegionPNG(){
  const button=$('download-region-png'),status=$('download-region-status');
  const original=data.regions.find(r=>r.name===state.region),mode=state.regionView,era=state.hierarchyEra;
  const region=mode==='hierarchy'?regionAtEra(original,era):original;
  const temporal=mode==='hierarchy'&&['Elfhold','Helmlands'].includes(region.name),before=temporal&&era==='before';
  button.disabled=true;button.textContent='Gerando imagem…';status.textContent='Preparando os brasões da região…';
  try{
   const crown=data.regions.flatMap(r=>r.houses).find(h=>h.name==='Phelles');
   const needed=[...region.houses,...(mode==='hierarchy'&&!before&&region.major!=='Phelles'?[crown]:[])];
   const images=new Map(await Promise.all(needed.filter(h=>h?.crest).map(h=>new Promise((resolve,reject)=>{const img=new Image();const timer=setTimeout(()=>reject(new Error('Não foi possível carregar o brasão de '+h.name+'.')),20000);img.onload=()=>{clearTimeout(timer);resolve([h.name,img]);};img.onerror=()=>{clearTimeout(timer);reject(new Error('Não foi possível carregar o brasão de '+h.name+'.'));};img.src=h.crest;}))));
   const width=1600,rows=[],links=[];let y=250,unplacedY=null;
   if(mode==='hierarchy'){
    const linked=h=>['documented','regional'].includes(h.hierarchy?.kind);
    const byName=new Map(region.houses.map(h=>[h.name,h]));
    const visited=new Set();
    function visit(h,depth,parent=null){
     if(!h||visited.has(h.name))return null;
     visited.add(h.name);
     const row={h,x:70+depth*130,y,w:Math.min(1000,width-140-depth*130),height:108};
     rows.push(row);if(parent)links.push({parent,row});y+=132;
     if(!(region.hierarchyGroups?.length&&h.name===region.major))
      for(const child of region.houses.filter(c=>c.name!==region.major&&linked(c)&&c.hierarchy.parent===h.name))visit(child,depth+1,row);
     return row;
    }
    let parent=null,depth=0;
    if(!before&&region.major!=='Phelles'){parent={h:crown,x:70,y,w:1000,height:108};rows.push(parent);y+=132;depth=1;}
    const main=visit(byName.get(region.major),depth,parent);
     if(region.hierarchyGroups?.length){
      for(const group of region.hierarchyGroups){
       rows.push({groupTitle:'Ramo '+group.name,y});y+=80;
       for(const name of group.houses){const house=byName.get(name);if(house)visit(house,depth+1,main);}
      }
     }
    const roots=region.houses.filter(h=>h.name!==region.major&&!visited.has(h.name));
    if(roots.length){unplacedY=y+20;y+=105;for(const h of roots)visit(h,0);}
   }
   const height=mode==='houses'?280+Math.ceil(region.houses.length/5)*385+90:y+95;
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Seu navegador não disponibilizou a exportação da imagem.');
   ctx.fillStyle='#f7f3eb';ctx.fillRect(0,0,width,height);ctx.fillStyle='#301641';ctx.fillRect(0,0,width,190);ctx.fillStyle='#dac28f';ctx.font='bold 20px sans-serif';ctx.fillText('CORMYR WEB · CRÔNICAS DO REINO',65,45);ctx.fillStyle='#ffffff';ctx.font='48px Georgia, serif';ctx.fillText(region.name,65,108);ctx.font='24px sans-serif';ctx.fillStyle='#e1d5e6';ctx.fillText((mode==='houses'?'Todas as casas':'Hierarquia e vassalagem')+' · '+(temporal?(before?'Antes de 1522':'Pós-1522'):'1522 CV'),65,150);ctx.fillStyle='#b58e4e';ctx.fillRect(0,190,width,5);
   function textFit(text,x,top,max,size=27,color='#301641'){ctx.fillStyle=color;do{ctx.font=size+'px Georgia, serif';if(ctx.measureText(text).width<=max)break;size--;}while(size>15);ctx.fillText(text,x,top);}
   function crest(h,x,top,w,hgt){const img=images.get(h.name);if(!img){ctx.fillStyle='#e3d8e5';ctx.fillRect(x,top,w,hgt);textFit('Sem brasão',x+6,top+hgt/2,w-12,16);return;}const scale=Math.min(w/img.naturalWidth,hgt/img.naturalHeight);const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;ctx.drawImage(img,x+(w-iw)/2,top+(hgt-ih)/2,iw,ih);}
   function badge(h){const q=h.hierarchy||{};if(h.name===ROYAL_HOUSE)return 'Royal House';if(h.name===region.major)return 'Casa principal';if(h.clanRank)return 'Clã '+h.clanRank+' · '+h.clanBranch;return {crown:'Royal House',regional:'Major House',documented:'Vínculo documentado',historical:'Registro anterior',unknown:'Suserano a confirmar',review:'Vínculo a conferir'}[q.kind]||'Casa nobre';}
   if(mode==='houses'){
    region.houses.forEach((h,i)=>{const x=65+(i%5)*298,top=245+Math.floor(i/5)*385;ctx.fillStyle=h.name===ROYAL_HOUSE?'#fbf5e6':'#fffefa';ctx.fillRect(x,top,278,357);ctx.strokeStyle=h.name===ROYAL_HOUSE?'#8a6524':h.name===region.major?'#b58e4e':'#d2c6d6';ctx.lineWidth=2;ctx.strokeRect(x,top,278,357);if(h.name===ROYAL_HOUSE){ctx.strokeStyle='#d9b871';ctx.lineWidth=5;ctx.strokeRect(x+4,top+4,270,349);ctx.strokeStyle='#f0dfae';ctx.lineWidth=1;ctx.strokeRect(x+8,top+8,262,341);}ctx.fillStyle='#271b2d';ctx.fillRect(x+1,top+1,276,265);crest(h,x+18,top+12,242,240);textFit(h.name,x+15,top+305,248,27);ctx.font='16px sans-serif';ctx.fillStyle='#786681';ctx.fillText(h.name===ROYAL_HOUSE?'ROYAL HOUSE':h.name===region.major?'CASA PRINCIPAL':h.status||'CASA NOBRE',x+15,top+337,248);});
   }else{
    ctx.strokeStyle='#9d829f';ctx.lineWidth=3;
    for(const {parent,row} of links){ctx.beginPath();ctx.moveTo(parent.x+28,parent.y+parent.height);ctx.lineTo(parent.x+28,row.y+54);ctx.lineTo(row.x,row.y+54);ctx.stroke();}
    if(unplacedY!==null){textFit('Ramos com ligação superior a confirmar',70,unplacedY,1460,28);ctx.font='18px sans-serif';ctx.fillStyle='#6d5f70';ctx.fillText('Vínculos internos preservados; a posição na região não comprova vassalagem direta à casa principal.',70,unplacedY+32);}
    for(const row of rows){if(row.groupTitle){ctx.fillStyle='#e7d7b7';ctx.fillRect(70,row.y,1450,60);textFit(row.groupTitle,90,row.y+39,1390,30);continue;}
      const {h,x,y:top,w,height:rh}=row;ctx.fillStyle=h.name===region.major?'#f0e4cc':'#fffefa';ctx.fillRect(x,top,w,rh);ctx.strokeStyle='#c5b3cd';ctx.lineWidth=2;ctx.setLineDash(h.hierarchy?.kind==='historical'?[7,5]:[]);ctx.strokeRect(x,top,w,rh);ctx.setLineDash([]);crest(h,x+14,top+9,62,90);textFit(h.name,x+96,top+44,w-112,30);ctx.fillStyle='#75637b';ctx.font='18px sans-serif';ctx.fillText(badge(h),x+96,top+78,w-112);}
   }
   ctx.fillStyle='#75637b';ctx.font='18px sans-serif';ctx.fillText(region.houses.length+' casas · Acervo da campanha · '+(mode==='hierarchy'?'Linhas: vínculos documentados; registros pendentes sinalizados.':'Casas históricas podem constar no acervo.'),65,height-38,width-130);
   const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Não foi possível gerar o PNG.')),'image/png'));
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cormyr-'+normalize(region.name).replace(/\s+/g,'-')+'-'+(mode==='houses'?'casas':'hierarquia')+(temporal?'-'+(before?'antes-1522':'pos-1522'):'')+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='Imagem gerada. Download iniciado.';
  }catch(error){status.textContent=error.message||'Não foi possível gerar a imagem. Tente novamente.';}
  finally{button.disabled=false;button.textContent='Baixar casas da Região';}
 }
 document.addEventListener('click',e=>{if(e.target&&e.target.id==='download-region-png')downloadRegionPNG();});
 const adventureSelect=$('adventure-select');
 adventureSelect.innerHTML=data.adventures.map(a=>`<option value="${esc(a.id)}">${esc(a.title)} — ${esc(a.status)}</option>`).join('');
 function renderAdventure(){
  const adventure=data.adventures.find(a=>a.id===state.adventure)||data.adventures[0];
  if(!adventure)return;
  state.adventure=adventure.id;adventureSelect.value=adventure.id;
  $('adventure-title').textContent=adventure.title;
  $('adventure-season').textContent=adventure.season;
  $('adventure-status').textContent=adventure.status;
  $('adventure-summary').textContent=adventure.summary;
  $('campaign-guide').innerHTML=adventure.content;$('campaign-guide').classList.toggle('no-index',!adventure.content.includes('<section'));
  const chapters=[...$('campaign-guide').querySelectorAll(':scope > section')];
  $('campaign-guide').classList.toggle('no-index',chapters.length<=3);
  if(chapters.length>3){const outline=document.createElement('details');outline.className='adventure-outline';outline.open=!matchMedia('(max-width:900px)').matches;const summary=document.createElement('summary');summary.textContent='Nesta aventura';outline.append(summary);const nav=document.createElement('nav');nav.className='adventure-index';nav.setAttribute('aria-label','Seções da aventura');
   const label=document.createElement('p');label.className='eyebrow';label.textContent='CONSULTA RÁPIDA';nav.append(label);
   for(const section of chapters){const heading=section.querySelector('h2');if(!heading)continue;const button=document.createElement('button');button.type='button';button.textContent=heading.textContent;heading.tabIndex=-1;button.addEventListener('click',()=>{heading.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});heading.focus({preventScroll:true});nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===button));});nav.append(button);}
   outline.append(nav);$('campaign-guide').prepend(outline);const body=document.createElement('div');body.className='adventure-body';chapters.forEach(section=>body.append(section));$('campaign-guide').append(body);
  }

  $('campaign-guide').querySelectorAll('a[href^="#evento-"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();state.query='';state.theme='';$('search').value='';state.eventPage=1;chooseKind('mundanos');showView('eventos',false);revealEvent(Number(a.getAttribute('href').split('-').pop()));}));
 }
 adventureSelect.addEventListener('change',()=>{state.adventure=adventureSelect.value;renderAdventure();showView('aventura');});
 const nobleHouses=data.regions.flatMap(r=>r.houses).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 $('noble-region').innerHTML='<option value="">Todas as regiões</option>'+data.regions.map(r=>`<option value="${esc(r.name)}">${esc(r.name)}</option>`).join('');
 $('noble-kind').innerHTML=(window.CORMYR_NOBILITY_NAV?.TYPES||[{value:'',label:'Todas as categorias'}]).map(t=>`<option value="${esc(t.value)}">${esc(t.label)}</option>`).join('');
 const historyCache=new Map();let historyRequest=0;let nobleHistoryHeadingObserver=null;
 function nobleMatches(h){const n=state.noble;return (!n.region||h.region===n.region)&&(!n.kind||window.CORMYR_NOBILITY_NAV?.matchesKind(h,n.kind))&&['name','leader','castle','city'].every(key=>{const value=normalize(n[key].trim());return !value||normalize([h[key],...(h[key+'Aliases']||[]),...(key==='name'?h.aliases||[]:[])].join(' ')).includes(value);});}
function renderNobility(){
 const n=state.noble,fmt=window.CORMYR_NOBILITY_FORMAT;
 for(const key of ['region','name','leader','castle','city'])document.getElementById('noble-'+key).value=n[key];
 $('noble-kind').value=n.kind||'';
 const moreFilters=document.querySelector('.noble-more');
 if(moreFilters&&(n.kind||n.leader||n.castle||n.city))moreFilters.open=true;
 const selected=nobleHouses.find(h=>h.nobleId===n.house);
 $('noble-detail').hidden=!selected;$('noble-catalog').hidden=!!selected;
 if(selected){renderHouse(selected);return;}historyRequest++;
 const found=nobleHouses.filter(nobleMatches),pages=Math.max(1,Math.ceil(found.length/24));
 n.page=Math.min(n.page,pages);
 const visible=found.slice((n.page-1)*24,n.page*24);
 $('noble-count').textContent=`${found.length} de ${nobleHouses.length} casas · ${visible.length} nesta página`;
 $('noble-list').innerHTML=visible.map(h=>{
  const q=h.hierarchy||{};
  const royal=h.catalogClassification==='royal'||q.kind==='crown';
  const major=h.catalogClassification==='major'||q.kind==='regional';
  const classification=royal?' royal-house':PLAYER_HOUSES.has(h.nobleId)?' player-house':major?' major-house':'';
  const type=royal?'Casa Real':major?'Casa Maior':'';
  const places=[h.city,h.castle].filter(value=>value&&!(fmt?.isMissingPlace(value))).join(' · ');
  const img=h.crest?`<img src="${esc(h.crest)}" alt="" width="76" height="114" loading="lazy" data-noble-crest>`:'';
  return `<button class="noble-card${classification}" type="button" data-noble="${esc(h.nobleId)}">
   <span class="noble-card__copy"><small class="noble-card__region">${esc(h.region)}</small>
    <strong>Casa ${esc(h.name)}</strong>${type?`<small class="noble-card__kind">${esc(type)}</small>`:''}
    ${PLAYER_HOUSES.has(h.nobleId)?'<small class="noble-card__kind player-tag">Casa de Jogador</small>':''}
    ${h.leader?`<span class="noble-card__leader">${esc(h.leader)}</span>`:''}
    ${places?`<span class="noble-card__location" title="${esc(places)}">${esc(places)}</span>`:''}
   </span>
   <span class="noble-card__flag${h.crest?'':' is-missing'}" aria-hidden="true">${img}</span>
  </button>`;
 }).join('');
 watchNobleImages($('noble-list'));
 $('noble-list').querySelectorAll('[data-noble]').forEach(b=>b.addEventListener('click',()=>openHouse(nobleHouses.find(h=>h.nobleId===b.dataset.noble))));
 $('noble-empty').hidden=found.length>0;$('noble-pagination').hidden=found.length<=24;
 $('noble-prev').disabled=n.page<=1;$('noble-next').disabled=n.page>=pages;$('noble-page').textContent=`Página ${n.page} de ${pages}`;
}

async function loadHouseHistory(h){
 const request=++historyRequest,target=$('noble-history');
 nobleHistoryHeadingObserver?.disconnect();nobleHistoryHeadingObserver=null;
 const emptyMessage='A história desta casa ainda não está disponível nos documentos consultados. Os dados conhecidos estão na ficha acima.';
 const showNotice=(message)=>{target.innerHTML='<div class="noble-history-empty" role="note"><p>'+esc(message)+'</p></div>';};
 target.innerHTML='<p role="status">Carregando história…</p>';
 if(!h.historyPath&&!h.publicNarrative){showNotice(emptyMessage);return;}
 try{
  // The live narrative is Portuguese; in a translated archive (English, Spanish) the translated file wins. The five Phelles books also supersede the older catalog excerpt.
  const preferFile=h.historyPath&&(['en','es'].includes(window.CORMYR_CONTENT_LOCALE)||h.nobleId==='phelles');
  let doc=h.publicNarrative&&!preferFile?{text:h.publicNarrative}:historyCache.get(h.historyPath);
  if(!doc){
   const response=await fetch(h.historyPath,h.nobleId==='phelles'?{cache:'no-cache'}:undefined);
   if(!response.ok)throw new Error('HTTP '+response.status);
   doc=await response.json();historyCache.set(h.historyPath,doc);
  }
  if(request!==historyRequest)return;
  const formatter=window.CORMYR_NOBILITY_FORMAT;
  const parsed=formatter?.parseHistory(doc.text,h)||{
   preface:[],supplemental:[],
   body:String(doc.text||'').split(/\r?\n/).filter(Boolean).map(text=>({type:'paragraph',text})),
  };
  const model=formatter?.historyDisplayModel(parsed);
  if(!model||!model.hasText){showNotice(emptyMessage);return;}
  const metadata=model.metadata.length
   ?'<aside class="noble-history-meta" aria-label="Dados complementares do registro"><dl>'+
     model.metadata.map(({label,value})=>'<div class="noble-history-meta-field"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+
     '</dl></aside>':'';
  const outlineByIndex=new Map(model.entries.map(entry=>[entry.index,entry]));
  let primaryRendered=0,openedList='';
  const blocks=[];
  const closeList=()=>{if(openedList){blocks.push('</'+openedList+'>');openedList='';}};
  for(const [index,item] of model.body.entries()){
   if(item.type==='heading'){
    closeList();
    const entry=outlineByIndex.get(index),level=entry?.level===2?4:3;
    const isPrimary=level===3;
    if(isPrimary)primaryRendered++;
    blocks.push('<h'+level+' id="noble-history-section-'+index+'" tabindex="-1" data-noble-heading class="'+
     (isPrimary?'noble-history-main-heading'+(primaryRendered>1?' has-divider':''):'noble-history-subheading')+'">'+esc(item.text)+'</h'+level+'>');
   }else if(item.type==='separator'){
    closeList();blocks.push('<hr class="noble-history-divider">');
   }else{
    const text=String(item.text||'');
    const bullet=text.match(/^[-*•]\s+([\s\S]+)$/);
    const ordered=text.match(/^(\d{1,3})[.)]\s+([\s\S]+)$/);
    const kind=bullet?'ul':ordered?'ol':'';
    if(kind){
     if(openedList!==kind){
      closeList();
      blocks.push('<'+kind+(kind==='ol'?' start="'+Number(ordered[1])+'"':'')+' class="noble-history-list">');
      openedList=kind;
     }
     blocks.push('<li'+(ordered?' value="'+Number(ordered[1])+'"':'')+'>'+esc(bullet?bullet[1]:ordered[2])+'</li>');
    }else{
     closeList();
     blocks.push(/^>\s+/.test(text)?'<blockquote>'+esc(text.replace(/^>\s+/,''))+'</blockquote>':'<p>'+esc(text)+'</p>');
    }
   }
  }
  closeList();
  const toc=model.showToc?
   '<aside class="noble-history-sidebar'+(model.longToc?' is-long':'')+'" aria-label="Sumário lateral do histórico">'+
    '<div class="noble-history-sidebar-head"><strong>Índice</strong><span>'+model.entries.length+' seções</span></div>'+
    (model.longToc?'<label class="noble-history-search-label" for="noble-history-search">Filtrar capítulos</label>'+
     '<input type="search" class="noble-history-search" id="noble-history-search" placeholder="Buscar capítulo…" autocomplete="off" aria-controls="noble-history-toc-items">':'')+
    '<nav class="noble-history-toc-items" id="noble-history-toc-items" aria-label="Seções da história">'+
    model.entries.map((entry,index)=>'<button type="button" class="noble-history-toc-link'+
      (entry.level===2?' is-subsection':'')+(index===0?' is-active':'')+'" data-noble-section="'+esc(entry.id)+'"'+
      (index===0?' aria-current="location"':'')+'><span class="noble-history-toc-number" aria-hidden="true">'+
      (entry.number||'—')+'</span><span class="noble-history-toc-text">'+esc(entry.title)+'</span></button>').join('')+
    '</nav><p class="noble-history-no-matches" role="status" hidden>Nenhum capítulo encontrado.</p></aside>':'';
  const preface=model.preface.map(line=>'<p class="noble-history-preface">'+esc(line)+'</p>').join('');
  target.innerHTML=metadata+'<div class="noble-history-grid'+(model.showToc?'':' no-toc')+'">'+toc+
   '<div class="noble-history-narrative">'+preface+blocks.join('')+'</div></div>';
  if(!model.showToc)return;
  const sidebar=target.querySelector('.noble-history-sidebar');
  const links=[...sidebar.querySelectorAll('[data-noble-section]')];
  const activate=id=>{
   for(const link of links){
    const active=link.dataset.nobleSection===id;
    link.classList.toggle('is-active',active);
    if(active)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
   }
  };
  for(const link of links)link.addEventListener('click',()=>{
   const heading=target.querySelector('#'+link.dataset.nobleSection);
   if(!heading)return;
   activate(heading.id);
   heading.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
   heading.focus({preventScroll:true});
  });
  const search=sidebar.querySelector('input[type="search"]');
  if(search)search.addEventListener('input',()=>{
   const term=normalize(search.value);
   let visible=0;
   for(const link of links){
    const matched=!term||normalize(link.querySelector('.noble-history-toc-text')?.textContent||'').includes(term);
    link.hidden=!matched;if(matched)visible++;
   }
   sidebar.querySelector('.noble-history-no-matches').hidden=visible!==0;
  });
  if(typeof IntersectionObserver==='function'){
   nobleHistoryHeadingObserver=new IntersectionObserver(observations=>{
    if(request!==historyRequest)return;
    const shown=observations.filter(entry=>entry.isIntersecting)
     .sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
    if(shown.length)activate(shown[0].target.id);
   },{rootMargin:'-78px 0px -62% 0px',threshold:0});
   target.querySelectorAll('[data-noble-heading]').forEach(element=>nobleHistoryHeadingObserver.observe(element));
  }
 }catch(error){
  if(request!==historyRequest)return;
  target.innerHTML='<div class="noble-history-empty" role="alert"><p>Não foi possível carregar a história. Tente novamente.</p><button type="button" class="quiet" data-retry-history>Tentar novamente</button></div>';
  target.querySelector('[data-retry-history]').addEventListener('click',()=>loadHouseHistory(h));
 }
}
 for(const key of ['region','name','leader','castle','city'])document.getElementById('noble-'+key).addEventListener(key==='region'?'change':'input',e=>{state.noble[key]=e.target.value;state.noble.page=1;renderNobility();writeRoute();});
 $('noble-kind').addEventListener('change',e=>{state.noble.kind=e.target.value;state.noble.page=1;renderNobility();writeRoute();});
 $('noble-reset').addEventListener('click',()=>{Object.assign(state.noble,{region:'',kind:'',name:'',leader:'',castle:'',city:'',page:1,house:''});renderNobility();writeRoute();$('noble-name').focus();});
 $('noble-back').addEventListener('click',()=>{state.houseHistory=[];state.noble.house='';renderNobility();writeRoute(true);restoreNobleCatalogPosition();if(!nobleCatalogReturn)$('nobility-title').focus();});
 function noblePage(delta){state.noble.page+=delta;renderNobility();writeRoute();$('noble-count').scrollIntoView({block:'start',behavior:'instant'});}
 $('noble-prev').addEventListener('click',()=>noblePage(-1));$('noble-next').addEventListener('click',()=>noblePage(1));
 const law=data.constitution;
 $('law-topic').innerHTML='<option value="">Todos os temas</option>'+[...new Set(law.entries.map(e=>e.topic))].map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');
 $('law-intro').textContent=law.intro;
 $('law-numbering').textContent=law.numberingNote;
 function lawNumberQuery(query){
  const match=normalize(query.trim()).match(/^(?:(?:artigo|art\.|art|lei|#)\s*)?(\d{1,3})$/i);
  return match?Number(match[1]):null;
 }
 function lawMatches(){
  const q=normalize(lawState.query.trim()),number=lawNumberQuery(lawState.query)??lawState.article;
  const words=q.split(/\s+/).filter(Boolean);
  return law.entries.filter(e=>{
   if(lawState.topic&&e.topic!==lawState.topic)return false;
   if(number!==null)return e.number===number||e.paragraphs.some(p=>new RegExp('\\bArtigo\\s+'+number+'\\b','i').test(p));
   return words.every(w=>normalize([e.title,e.topic,...e.paragraphs].join(' ')).includes(w));
  });
 }
 /** Normalized letters retain original UTF-16 indices, so accents never shift highlights. */
 function foldedText(text){
  let value='',positions=[],offset=0;
  for(const char of text){const folded=normalize(char);for(const unit of folded){value+=unit;positions.push([offset,offset+char.length]);}offset+=char.length;}
  return {value,positions};
 }
 function lawHighlight(text){
  const words=normalize(lawState.query.trim()).split(/\s+/).filter(Boolean);
  if(!words.length)return esc(text);
  const {value,positions}=foldedText(text),ranges=[];
  for(const word of words){
   let from=0,at;
   while((at=value.indexOf(word,from))!==-1){
    ranges.push([positions[at][0],positions[at+word.length-1][1]]);from=at+word.length;
   }
  }
  ranges.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const range of ranges){const last=merged.at(-1);if(last&&range[0]<=last[1])last[1]=Math.max(last[1],range[1]);else merged.push([...range]);}
  let html='',pos=0;for(const [a,b] of merged){html+=esc(text.slice(pos,a))+'<mark>'+esc(text.slice(a,b))+'</mark>';pos=b;}
  return html+esc(text.slice(pos));
 }
 function lawExcerpt(entry){
  const text=entry.paragraphs.join(' '),words=normalize(lawState.query.trim()).split(/\s+/).filter(Boolean);
  const folded=foldedText(text);
  const found=words.map(w=>folded.value.indexOf(w)).filter(x=>x>=0);
  const nearest=found.length?folded.positions[Math.min(...found)][0]:0;
  let from=Math.max(0,nearest-80);
  if(from>0){const boundary=text.indexOf(' ',from);if(boundary>0&&boundary<from+30)from=boundary+1;}
  let to=Math.min(text.length,from+300);
  if(to<text.length){const boundary=text.lastIndexOf(' ',to);if(boundary>from+180)to=boundary;}
  return (from?'…':'')+text.slice(from,to)+(to<text.length?'…':'');
 }
 function renderLaws(){
  const found=lawMatches(),pages=Math.max(1,Math.ceil(found.length/12));lawState.page=Math.min(lawState.page,pages);const visible=found.slice((lawState.page-1)*12,lawState.page*12);
  $('law-count').textContent=`${found.length} disposições encontradas · ${visible.length} nesta página`;
  $('law-results').innerHTML=visible.map(e=>`<article class="law-card panel"><p class="eyebrow">${esc(e.topic)}</p><h3>${lawHighlight(e.title)}</h3><p class="law-excerpt">${lawHighlight(lawExcerpt(e))}</p><details><summary>Ler texto integral</summary><div class="law-full">${e.paragraphs.map(t=>/^(?:[IVX]+\. )?Inciso (?:\d+|[IVXLCDM]+)|^Preâmbulo|^Emenda/i.test(t)?`<h4>${lawHighlight(t)}</h4>`:`<p>${lawHighlight(t)}</p>`).join('')}</div></details><button class="quiet law-cite" type="button" data-law-cite="${esc(e.id)}">📋 Copiar citação</button></article>`).join('');
  $('law-empty').hidden=found.length>0;$('law-pagination').hidden=found.length<=12;$('law-prev').disabled=lawState.page<=1;$('law-next').disabled=lawState.page>=pages;$('law-page').textContent=`Página ${lawState.page} de ${pages}`;
 }
 $('law-results').addEventListener('click',async event=>{
  const button=event.target.closest('[data-law-cite]');if(!button)return;
  const item=law.entries.find(x=>x.id===button.dataset.lawCite);if(!item)return;
  const citation='Constituição Real de Cormyr — Lex Castle. '+item.title+'\n'+item.paragraphs.join('\n');
  try{await navigator.clipboard.writeText(citation);button.textContent='Citação copiada';}
  catch{button.textContent='Não foi possível copiar; confira as permissões do navegador.';}
 });
 $('law-search').addEventListener('input',()=>{lawState.query=$('law-search').value;lawState.article=null;lawState.page=1;renderLaws();writeRoute();});
 $('law-topic').addEventListener('change',()=>{lawState.topic=$('law-topic').value;lawState.page=1;renderLaws();writeRoute();});
 $('law-reset').addEventListener('click',()=>{Object.assign(lawState,{query:'',topic:'',page:1,article:null});$('law-search').value='';$('law-topic').value='';renderLaws();writeRoute();$('law-search').focus();});
 function moveLawPage(delta){lawState.page+=delta;renderLaws();writeRoute();$('law-results-title').scrollIntoView({block:'start',behavior:'instant'});$('law-results-title').focus({preventScroll:true});}
 $('law-prev').addEventListener('click',()=>moveLawPage(-1));$('law-next').addEventListener('click',()=>moveLawPage(1));renderLaws();
 function restoreRoute(){state.houseQuery='';readHash();
  $('law-search').value=lawState.query;$('law-topic').value=lawState.topic;renderLaws();
  renderNobility();regionSelect.value=state.region;$('search').value=state.query;renderAdventure();renderRegion();renderKingdomTabs();chooseKind(state.kind);showView(state.view,false);if(state.view==='nobreza'&&!state.noble.house)restoreNobleCatalogPosition(true);if(state.deepEvent)revealEvent(state.deepEvent,false);}
 restoreRoute();
 window.addEventListener('hashchange',restoreRoute);
 window.addEventListener('popstate',()=>{if(location.hash!==routeHash())restoreRoute();});
})();
