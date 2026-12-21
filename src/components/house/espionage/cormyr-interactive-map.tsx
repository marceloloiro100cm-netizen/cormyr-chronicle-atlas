import {useId,useState} from 'react';
import type {SpyRegionalPlan} from '@/lib/espionage/region-turns';
import {CORMYR_MAPPED_REGIONS} from '@/lib/espionage/cormyr-map';
import './cormyr-interactive-map.css';

type ReadyPlan=Extract<SpyRegionalPlan,{status:'ready'}>;
type Props={
 selectedRegion:string;
 originRegion:string|null;
 plan:ReadyPlan|null;
 onSelect:(regionId:string)=>void;
};

/** Centros e áreas aproximadas dos NOMES na imagem regional fornecida pelo
 * Narrador (1536x1146). São pontos de interação, não limites oficiais;
 * a autorização de rotas é verificada no servidor separadamente.
 */
export const REGIONAL_MAP_LABEL_HOTSPOTS:Record<string,{
 x:number;y:number;width:number;height:number;pinX:number;pinY:number;
}>={
 veilstone:{x:312,y:265,width:242,height:112,pinX:470,pinY:353},
 stonelands:{x:889,y:164,width:295,height:126,pinX:1050,pinY:262},
 volkumburgh:{x:1231,y:271,width:287,height:101,pinX:1415,pinY:351},
 helmlands:{x:614,y:377,width:283,height:112,pinX:794,pinY:467},
 elfhold:{x:1023,y:402,width:208,height:115,pinX:1169,pinY:493},
 ferlin:{x:105,y:550,width:178,height:104,pinX:233,pinY:632},
 swordmark:{x:396,y:478,width:140,height:262,pinX:505,pinY:582},
 crownlands:{x:580,y:635,width:294,height:105,pinX:754,pinY:718},
 shieldmark:{x:1043,y:638,width:287,height:116,pinX:1223,pinY:731},
 horselands:{x:148,y:872,width:304,height:125,pinX:347,pinY:972},
 dragoncoast:{x:678,y:1026,width:457,height:82,pinX:701,pinY:1063},
};

/** The supplied illustration is displayed unchanged as the map surface.
 * Invisible selection zones retain the interactive region workflow.
 */
export function CormyrInteractiveMap({selectedRegion,originRegion,plan,onSelect}:Props){
 const [hovered,setHovered]=useState('');
 const titleId=useId();
 const arrowId=useId();
 const regions=Object.entries(REGIONAL_MAP_LABEL_HOTSPOTS);
 const navigate=(id:string)=>onSelect(id);
 const focus=hovered||selectedRegion;
 return <section className="cormyr-map-section" aria-label="Mapa regional de Cormyr">
  <div className="cormyr-map-heading">
   <div>
    <h4>Mapa regional de Cormyr</h4>
    <p>{originRegion&&selectedRegion
     ?'Partida: '+(CORMYR_MAPPED_REGIONS[originRegion]?.name??originRegion)+
       ' · Destino: '+(CORMYR_MAPPED_REGIONS[selectedRegion]?.name??selectedRegion)
     :'Selecione a região de destino para visualizar o percurso.'}</p>
   </div>
   <p className="cormyr-map-legend">
    <span className="cormyr-legend-start"/> Partida
    <span className="cormyr-legend-target"/> Destino
    <span className="cormyr-legend-sea"/> Travessia marítima
   </p>
  </div>
  <div className="cormyr-map-scroll">
   <svg className="cormyr-map-svg" viewBox="0 0 1536 1146" role="group"
    aria-labelledby={titleId} xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="xMidYMid meet">
    <title id={titleId}>Mapa regional ilustrado de Cormyr com onze regiões selecionáveis</title>
    <defs><marker id={arrowId} markerWidth="13" markerHeight="13" refX="9"
     refY="5" orient="auto" markerUnits="userSpaceOnUse" viewBox="0 0 10 10">
     <path d="M0,0 L10,5 L0,10 Z" fill="#703b2e"/>
    </marker></defs>
    <image href="/maps/cormyr-reino.webp?v=af98c84d" x="0" y="0" width="1536" height="1146"
     preserveAspectRatio="xMidYMid meet" aria-hidden="true"/>
    {plan&&<g className="cormyr-route" aria-hidden="true" pointerEvents="none">
     {plan.legs.map((leg,i)=>{
      const a=REGIONAL_MAP_LABEL_HOTSPOTS[leg.fromRegion];
      const end=REGIONAL_MAP_LABEL_HOTSPOTS[leg.toRegion];
      return a&&end?<line key={leg.connectionId+':'+i}
       x1={a.pinX} y1={a.pinY} x2={end.pinX} y2={end.pinY}
       stroke={leg.passage==='sea_passage'?'#29b9ed':'#65351a'}
       strokeWidth="6" strokeDasharray={leg.passage==='sea_passage'?'14 10':undefined}
       strokeLinecap="round" opacity=".92" markerEnd={i===plan.legs.length-1?
        'url(#'+arrowId+')':undefined}/>:null;
     })}
    </g>}
    {regions.map(([id,spot])=>{
     const regionName=CORMYR_MAPPED_REGIONS[id]?.name??id;
     const selected=id===selectedRegion;
     const origin=id===originRegion;
     return <g key={id} role="button" tabIndex={0}
      aria-label={regionName+'; selecionar região; '+(origin?'localização de partida; ':'')+(selected?'destino escolhido':'')}
      aria-pressed={selected}
      className={'cormyr-region'+(selected?' is-selected':'')+(origin?' is-origin':'')}
      onClick={()=>navigate(id)}
      onMouseEnter={()=>setHovered(id)} onMouseLeave={()=>setHovered('')}
      onFocus={()=>setHovered(id)} onBlur={()=>setHovered('')}
      onKeyDown={e=>{
       if(e.key==='Enter'||e.key===' '){e.preventDefault();navigate(id);}
      }}>
      <title>{regionName} · clique ou pressione Enter para selecionar</title>
      <rect className="cormyr-region-hotspot" x={spot.x} y={spot.y}
       width={spot.width} height={spot.height} rx="18"/>
     </g>;
    })}
    {originRegion&&REGIONAL_MAP_LABEL_HOTSPOTS[originRegion]&&
     <circle className="cormyr-origin-pin" aria-hidden="true" pointerEvents="none"
      cx={REGIONAL_MAP_LABEL_HOTSPOTS[originRegion].pinX}
      cy={REGIONAL_MAP_LABEL_HOTSPOTS[originRegion].pinY} r="13"/>}
    {selectedRegion&&REGIONAL_MAP_LABEL_HOTSPOTS[selectedRegion]&&
     <circle className="cormyr-target-pin" aria-hidden="true" pointerEvents="none"
      cx={REGIONAL_MAP_LABEL_HOTSPOTS[selectedRegion].pinX}
      cy={REGIONAL_MAP_LABEL_HOTSPOTS[selectedRegion].pinY} r="10"/>}
    {focus&&REGIONAL_MAP_LABEL_HOTSPOTS[focus]&&
     <circle className="cormyr-focus-halo" aria-hidden="true" pointerEvents="none"
      cx={REGIONAL_MAP_LABEL_HOTSPOTS[focus].pinX}
      cy={REGIONAL_MAP_LABEL_HOTSPOTS[focus].pinY} r="20"/>}
   </svg>
  </div>
  <div className="cormyr-map-mobile-regions" aria-label="Regiões de destino no celular">
   {regions.map(([id])=><button key={id} type="button"
    aria-pressed={selectedRegion===id} onClick={()=>navigate(id)}>
    {CORMYR_MAPPED_REGIONS[id]?.name??id}
   </button>)}
  </div>
  <p className="cormyr-map-source" hidden aria-hidden="true">
   Mapa Regional de Cormyr fornecido pelo Narrador. As áreas clicáveis indicam os
   nomes das regiões, não fronteiras homologadas. O planejador usa as regras de
   deslocamento já aprovadas; missões operacionais exigem validação no servidor.
  </p>
 </section>;
}
