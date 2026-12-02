import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {BattleTurnCue} from './BattleTurnCue';
import {BattleActionFeedback} from './BattleActionFeedback';
import {BattleOutcomeSummary} from './BattleOutcomeSummary';
import {BattleSaveScope} from './BattleSaveScope';
import {BattleGotGuide} from './BattleGotGuide';
import {BattleGotPhaseDock} from './BattleGotPhaseDock';
import {Button} from '@/components/ui/button';
import {MilitaryUnitSymbol,militaryUnitSymbolSrc} from '@/components/house/military-unit-symbol';
import {SQUARE_TERRAIN_PRESENTATION} from '@/lib/battle/geometry/square-presentation';
import {BattleSquareLegend} from './BattleSquareLegend';
import {createWarBattle,issueWarOrder,issueWarPincer,advanceWarRound,warUnitSummary,previewWarMovement,previewWarOrderDifficulty,previewWarChargeReach,fireWarSiegeVolley,skipWarSiege,completeWarHeroPhase,executeWarHeroAttackUnit} from '@/lib/battle/got/engine';
import {executeWarHeroAction,makeModelWarHero} from '@/lib/battle/got/heroes';
import {beginPersonalInitiative,personalTurnHeroId,delayPersonalTurn} from '@/lib/battle/got/personal-initiative';
import {resolvePendingPersonalDamage} from '@/lib/battle/got/personal-injuries';
import {applyWarFate,restoreSpentFate,fateAvailable} from '@/lib/battle/got/personal-fate';
import type {WarFateAction} from '@/lib/battle/got/personal-fate';
import {resolveLabRecovery,restoreOrdinaryDamageAfterBattle} from '@/lib/battle/got/personal-recovery';
import type {RecoveryActivity,RecoveryInterval} from '@/lib/battle/got/personal-recovery';
import {deployWarSquad} from '@/lib/battle/got/squads';
import {equipModelWarHero,equipModelWarOffhand,WAR_PERSONAL_WEAPONS} from '@/lib/battle/got/personal-weapons';
import {makeModelWarMount} from '@/lib/battle/got/personal-mounts';
import type {WarPersonalWeaponId} from '@/lib/battle/got/personal-weapons';
import type {PersonalMitigationChoice} from '@/lib/battle/got/personal-injuries';
import type {WarHeroAction} from '@/lib/battle/got/heroes';
import {makeWarFortification,WAR_FORT_PROFILES,WAR_FORT_DIGITAL_DURABILITY,fortDefense} from '@/lib/battle/got/fortifications';
import type {WarFortKind} from '@/lib/battle/got/fortifications';
import {makeModelSiege,WAR_SIEGE_CATALOG,warSiegeReloadRemaining} from '@/lib/battle/got/siege';
import {previewWarSiegeReadiness} from '@/lib/battle/got/siege-readiness';
import {personalPosition} from '@/lib/battle/got/personal-combat';
import type {WarSiegeKind,WarSiegeAmmo} from '@/lib/battle/got/siege';
import {modelWarUnit,modelWarCommanders,WAR_MODEL_UNIT_TYPES} from '@/lib/battle/got/models';
import type {WarModelUnitTypeId} from '@/lib/battle/got/models';
import {modelWarLabDeployments} from '@/lib/battle/got/lab-deployment';
import {positionedWarLabDeployments,positionWarLabUnit,nextWarLabDeploymentSide} from '@/lib/battle/got/lab-positioning';
import {encodeGotLabSave,decodeGotLabSave,GOT_LAB_SAVE_KEY} from '@/lib/battle/got/lab-save';
import {saveGotArchive,listGotArchives,loadGotArchive,deleteGotArchive,
 type GotArchiveEntry} from '@/lib/battle/got/lab-archive';
import {previewWarAftermath} from '@/lib/battle/got/aftermath';
import {previewWarResourceConsequences} from '@/lib/battle/got/aftermath-resources';
import {serializeWarAftermathReview} from '@/lib/battle/got/aftermath-review';
import {recordWarParley,type WarParleyChoice} from '@/lib/battle/got/parley';
import {WAR_FIELD_EQUIPMENT} from '@/lib/battle/got/field-equipment';
import type {WarFieldEquipmentId} from '@/lib/battle/got/field-equipment';
import type {WarResourceScenario} from '@/lib/battle/got/aftermath-resources';
import type {WarBanner,WarBattle,WarOrder,WarOrderKind,WarUnit,WarSide,WarPosition} from '@/lib/battle/got/types';
import type {WarWeather,WarVisibility,WarTerrainId,WarTerrainTile} from '@/lib/battle/got/terrain';
import {WAR_TERRAIN,terrainAt,terrainEffect,terrainCoverBonus,movementSlow,visibilityPenalty,weatherAttackModifier} from '@/lib/battle/got/terrain';
import type {WarFormation,WarFacing} from '@/lib/battle/got/formations';
import {WAR_FORMATIONS} from '@/lib/battle/got/formations';
import {parseSharedSquareMap,sharedFromGotTiles,sharedToGotTiles,serializeSharedSquareMap} from '@/lib/battle/geometry/shared-square-map';
import {BattleGotSourcePicker} from './BattleGotSourcePicker';
import {BattleGotBoard,type BoardAction} from './BattleGotBoard';
import {BattleGotCommandBar,type CommandResult} from './BattleGotCommandBar';
import {attackableWarTargets,quickWarOrders,reachableWarCells,warCommandOdds,
 type WarQuickOrder,type WarTargetOption} from '@/lib/battle/got/command-preview';
import {autoResolveWarBattle,chooseWarAiOrder} from '@/lib/battle/got/ai-commander';
import {bannerUnitNames,contrastWarBanners,houseWarBanner,parsePublicWarHouseScript,readUnitBanners,readWarBanners,
 type PublicWarHouse} from '@/lib/battle/got/house-banner';
import {loadArchiveScript} from '@/lib/public-archive';
import {WarBannerTitle,WarFlag,bannerStyle} from './BattleGotBanner';
import {buildAlliedWarForce,WAR_FORCE_TIERS,type WarAlliedForce} from '@/lib/battle/got/force-builder';
import {WAR_FIELD_SIZES,WAR_MAP_PRESETS,WAR_TERRAIN_COLORS,autoDeployWarUnits,mapRuleSummary,
 type WarMapDraft,type WarMapFort} from '@/lib/battle/got/map-builder';
import {BattleGotMapBuilder} from './BattleGotMapBuilder';
/** Same four portable terrain colors; GOT-only terrain retains its own artwork. */
const COMMON_GOT_TERRAIN:Readonly<Record<string,string>>={
 plain:SQUARE_TERRAIN_PRESENTATION.plain.color,
 'dense-forest':SQUARE_TERRAIN_PRESENTATION.forest.color,
 hill:SQUARE_TERRAIN_PRESENTATION.hill.color,
 wall:SQUARE_TERRAIN_PRESENTATION.rock.color,
};
import type {Slot} from './BattleGotSourcePicker';
import './battle-design-tokens.css';
import './battle-got.css';
import './battle-got-simple.css';

/** Carregado só quando o Narrador abre uma convocação: é o único trecho que fala com as fichas. */
const BattleGotConvocation=lazy(()=>import('./BattleGotConvocation')
 .then(m=>({default:m.BattleGotConvocation})));
type TypeId=WarModelUnitTypeId;
const OPTIONS:readonly {id:TypeId;label:string}[]=WAR_MODEL_UNIT_TYPES;
const SIDE:Record<WarSide,string>={attacker:'Atacante',defender:'Defensor'};
const ORDER_LABEL:Record<WarOrderKind,string>={
 attack:'Atacar',charge:'Carga',defend:'Defender',move:'Mover',ready:'Prontidão',
 rally:'Reagrupar',revive:'Reanimar',reorganize:'Reorganizar',
 retreat:'Retirada', 'aggressive-retreat':'Retirada agressiva',surrender:'Rendição geral',
 formation:'Alterar formação',turn:'Girar',reverse:'Reverter',
 suppress:'Fogo de supressão',probe:'Ataque exploratório',push:'Empurrar',
 'counter-charge':'Preparar contra carga',sabotage:'Sabotagem',
 ambush:'Emboscada',join:'Junção de unidades',
 'split-attack':'Ataque Dividido (unidades)',
 'lightning-attack':'Ataque Relâmpago',
 trample:'Atropelar (cavalaria)',
 envelop:'Envolver',
 'scorched-earth':'Terra Arrasada (prévia)',
 pincer:'Pinça · dois aliados (+3)',
 'hammer-anvil':'Martelo & Bigorna · prontidão (+6)',
 'climb-walls':'Escalar Muralhas (+3)',
 'fire-special':'Disparar munição especial (uso único)',
 'breach-gate':'Arrombar portão com aríete',
 'discard-equipment':'Abandonar equipamento especial',
 'dislodge-ladders':'Desalojar escadas',
};
const WEATHER_LABEL:Record<WarWeather,string>={clear:'tempo aberto','light-rain':'chuva leve',
 'heavy-rain':'chuva forte','light-snow':'neve leve','heavy-snow':'neve forte'};
const VISIBILITY_LABEL:Record<WarVisibility,string>={clear:'clara',dim:'penumbra',dark:'escura'};
const SURVIVOR_LABEL:Record<string,string>={unharmed:'sem dano',damaged:'com dano',
 disorganized:'desorganizada',routed:'debandada',destroyed:'destruída'};
const TRAINING_LABEL:Record<WarUnit['training'],string>={green:'Verde',trained:'Treinada',
 veteran:'Veterana',elite:'Elite'};
const CONDITION:Record<WarUnit['condition'],string>={
 organized:'Organizada',disorganized:'Desorganizada',routed:'Debandada',
 destroyed:'Destruída',surrendered:'Rendida',escaped:'Fora de campo',
};
type ArmySlot=Readonly<{region:string;houseId:string;power:number|null}>;
const EMPTY_SLOT:ArmySlot={region:'',houseId:'',power:null};
export function BattleGotGame({onBack,resumeFromLibrary=false,playerSandbox=false}:{
 onBack:()=>void;resumeFromLibrary?:boolean;playerSandbox?:boolean;
}){
 const saveKey=playerSandbox?'cormyr-got-player-training-v1':GOT_LAB_SAVE_KEY;
 const [battle,setBattle]=useState<WarBattle|null>(null);
 const [seed,setSeed]=useState('guerra-cormyr-livro');
 const [name,setName]=useState('Escaramuça de treinamento');
 const [warfare,setWarfare]=useState({attacker:3,defender:3});
 const [types,setTypes]=useState<Record<string,TypeId>>({
  'attacker-1':'infantry','attacker-2':'archers',
  'defender-1':'infantry','defender-2':'archers',
 });
 const [training,setTraining]=useState<WarUnit['training']>('trained');
 const [extraUnitsPerSide,setExtraUnitsPerSide]=useState(0);
 const [deploymentPositions,setDeploymentPositions]=useState<Readonly<Record<string,WarPosition>>>({});
 const [deploymentMode,setDeploymentMode]=useState<'paint'|'deploy'>('paint');
 const [deploymentSelected,setDeploymentSelected]=useState('attacker-1');
 const [alternatePlacement,setAlternatePlacement]=useState(false);
 const [parleyChoice,setParleyChoice]=useState<WarParleyChoice>('none');
 const [parleyTerms,setParleyTerms]=useState('');
 const [localSaveStatus,setLocalSaveStatus]=useState('');
 const [lastSavedSnapshot,setLastSavedSnapshot]=useState('');
 const archiveScope=playerSandbox?'player' as const:'narrator' as const;
 const [archives,setArchives]=useState<readonly GotArchiveEntry[]>(()=>typeof window==='undefined'?
  []:listGotArchives(window.localStorage,archiveScope));
 const [archiveLabel,setArchiveLabel]=useState('');
 const [selectedArchive,setSelectedArchive]=useState('');
 const [weather,setWeather]=useState<WarWeather>('clear');
 const [visibility,setVisibility]=useState<WarVisibility>('clear');
 const [advanced,setAdvanced]=useState(false);
 const [strictSightline,setStrictSightline]=useState(true);
 const [hiddenModelSide,setHiddenModelSide]=useState<'none'|WarSide>('none');
 const [tiles,setTiles]=useState<WarTerrainTile[]>([]);
 const terrainLookup=useMemo(()=>new Map(tiles.map(t=>
  [t.x+':'+t.y,t.terrain] as const)),[tiles]);
 const [mapSize,setMapSize]=useState({width:12,height:7});
 const [mapImportStatus,setMapImportStatus]=useState('');
 const [terrainPaint,setTerrainPaint]=useState<WarTerrainId>('plain');
 const [formation,setFormation]=useState<WarFormation>('battle');
 const [facing,setFacing]=useState<WarFacing>('north');
 const [siegeEnabled,setSiegeEnabled]=useState(false);
 const [siegeCount,setSiegeCount]=useState(1);
 const [selectedSiegeIds,setSelectedSiegeIds]=useState<string[]>([]);
 const [modelFieldEquipment,setModelFieldEquipment]=useState<'none'|WarFieldEquipmentId>('none');
 const [heroesEnabled,setHeroesEnabled]=useState(false);
 const [modelMelee,setModelMelee]=useState<WarPersonalWeaponId>('longsword');
 const [modelRanged,setModelRanged]=useState<WarPersonalWeaponId>('longbow');
 const [modelOffhand,setModelOffhand]=useState<'none'|WarPersonalWeaponId>('none');
 const [modelOneHandUnavailable,setModelOneHandUnavailable]=useState(false);
 const [modelHealingRank,setModelHealingRank]=useState(3);
 const [modelMountEnabled,setModelMountEnabled]=useState(false);
 const [modelStrengthBonus,setModelStrengthBonus]=useState(2);
 const [manualMitigation,setManualMitigation]=useState(false);
 const [mitigationKind,setMitigationKind]=useState<PersonalMitigationChoice['kind']>('none');
 const [mitigationWounds,setMitigationWounds]=useState(1);
 const [heroId,setHeroId]=useState('');
 const [fateHeroId,setFateHeroId]=useState('');
 const [fateKind,setFateKind]=useState<WarFateAction['kind']>('spend-bonus');
 const [fateOutcome,setFateOutcome]=useState<'unconscious'|'captured'|'death'>('unconscious');
 const [recoveryHeroId,setRecoveryHeroId]=useState('');
 const [recoveryInterval,setRecoveryInterval]=useState<RecoveryInterval>('daily-wound');
 const [recoveryActivity,setRecoveryActivity]=useState<RecoveryActivity>('rest');
 const [recoveryHealer,setRecoveryHealer]=useState(false);
 const [recoveryHealerRank,setRecoveryHealerRank]=useState(4);
 const [heroAction,setHeroAction]=useState<WarHeroAction['kind']|'personal-attack-unit'>('join');
 const [heroUnitId,setHeroUnitId]=useState('');
 const [heroTargetId,setHeroTargetId]=useState('');
 const [splitSecondTargetId,setSplitSecondTargetId]=useState('');
 const [healTargetId,setHealTargetId]=useState('');
 const [splitFirstRank,setSplitFirstRank]=useState(1);
 const [splitFirstBonus,setSplitFirstBonus]=useState(0);
 const [splitSecondBonus,setSplitSecondBonus]=useState(0);
 const [heroTryGrapple,setHeroTryGrapple]=useState(false);
 const [heroRanged,setHeroRanged]=useState(false);
 const [heroGripTwoHands,setHeroGripTwoHands]=useState(false);
 const [heroStunHit,setHeroStunHit]=useState(false);
 const [heroPowerBonus,setHeroPowerBonus]=useState(0);
 const [counterAgainstCharge,setCounterAgainstCharge]=useState(false);
 const [mountEscapeSkill,setMountEscapeSkill]=useState<'athletics'|'agility'>('athletics');
 const [heroTargetUnitId,setHeroTargetUnitId]=useState('');
 const [squadUnitId,setSquadUnitId]=useState('');
 const [attackHeroWithUnit,setAttackHeroWithUnit]=useState(false);
 const [unitTargetHeroId,setUnitTargetHeroId]=useState('');
 const [heroMetres,setHeroMetres]=useState({x:25,y:55});
 const [forts,setForts]=useState<readonly WarMapFort[]>([]);
 const [presetId,setPresetId]=useState('open');
 const [siegeKind,setSiegeKind]=useState<WarSiegeKind>('catapult-small');
 const [siegeAmmo,setSiegeAmmo]=useState<WarSiegeAmmo>('stone');
 const [siegeTargetMode,setSiegeTargetMode]=useState<'unit'|'fort'|'hero'>('unit');
 const [siegeHeroId,setSiegeHeroId]=useState('');
 const [siegeFortId,setSiegeFortId]=useState('');
 const [resourceScenario,setResourceScenario]=useState<WarResourceScenario>({
  occupiedDomain:false,garrisonHeldForThreeMonths:false,
  capturedLandValue:0,survivingFortDefenseValue:0,
  domainHasCommunityOrFort:false,transferredWealthInvestments:0,
 });
 const [officialBySlot,setOfficialBySlot]=useState<Partial<Record<Slot,WarUnit>>>({});
 const [selected,setSelected]=useState('');
 const [target,setTarget]=useState('');
 const [advancedSecondTarget,setAdvancedSecondTarget]=useState('');
 const [advancedFirstDice,setAdvancedFirstDice]=useState(1);
 const [advancedAllyId,setAdvancedAllyId]=useState('');
 const [pincerFirstWarfare,setPincerFirstWarfare]=useState(1);
 const [wallDifficulty,setWallDifficulty]=useState(12);
 const [scorchedDomain,setScorchedDomain]=useState('');
 const [kind,setKind]=useState<WarOrderKind>('attack');
 const [ranged,setRanged]=useState(false);
 const [readyTrigger,setReadyTrigger]=useState<'enemy-adjacent'|'enemy-routed'>('enemy-adjacent');
 const [readyReaction,setReadyReaction]=useState<'attack'|'move'>('attack');
 const [sprint,setSprint]=useState(false);
 const [coord,setCoord]=useState({x:4,y:3});
 const [error,setError]=useState('');
 const [mapExpanded,setMapExpanded]=useState(false);
 const [eventFilter,setEventFilter]=useState<'all'|'attacker'|'defender'|'dice'>('all');
 const [aftermathSide,setAftermathSide]=useState<'all'|WarSide>('all');
 const [masterOfArmsSides,setMasterOfArmsSides]=useState<Record<WarSide,boolean>>({
  attacker:false,defender:false,
 });
 // Comando tático: ordem escolhida nos botões, efeitos do tabuleiro e oponente automático.
 const [quickId,setQuickId]=useState('');
 /** Desligado por padrão: um toque no mapa já executa a ordem. */
 const [confirmFirst,setConfirmFirst]=useState(false);
 const [aiSide,setAiSide]=useState<WarSide|'none'>('defender');
 // Casas do cadastro público do site: só nome, região, cores e brasão.
 const [houses,setHouses]=useState<readonly PublicWarHouse[]>([]);
 /** Casas de cada lado: a primeira é a principal, as demais são aliadas. */
 const [armies,setArmies]=useState<Readonly<Record<WarSide,readonly ArmySlot[]>>>({
  attacker:[EMPTY_SLOT],defender:[EMPTY_SLOT]});
 useEffect(()=>{
  let alive=true;
  // Mesmo download do acervo usado pelo Atlas e pela Nobreza.
  loadArchiveScript().then(text=>{
   if(alive&&text)setHouses(parsePublicWarHouseScript(text));
  }).catch(()=>{/* sem cadastro: seguem os exércitos-modelo */});
  return()=>{alive=false;};
 },[]);
 const slotBanner=(side:WarSide,slot:ArmySlot)=>
  houseWarBanner(houses.find(h=>h.id===slot.houseId)??null,side);
 const setupBanners=useMemo(()=>contrastWarBanners(
  slotBanner('attacker',armies.attacker[0]!),slotBanner('defender',armies.defender[0]!)),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [houses,armies]);
 /** Bandeira da Casa na posição i de um lado (a principal já vem com o contraste aplicado). */
 const armyBanner=(side:WarSide,i:number)=>{
  const slot=armies[side][i];
  return i===0||!slot||!slot.houseId?setupBanners[side]:slotBanner(side,slot);
 };
 const houseRegions=useMemo(()=>[...new Set(houses.map(h=>h.region))],[houses]);
 const [lastAction,setLastAction]=useState<BoardAction|null>(null);
 const [commandResult,setCommandResult]=useState<CommandResult|null>(null);
 const actionSeq=useRef(0);
 /** Convocação oficial: só o Narrador pode marcar; libera o lançamento nas fichas ao final. */
 const [officialMode,setOfficialMode]=useState(false);
 const [forces,setForces]=useState<Readonly<Record<WarSide,WarAlliedForce>>|null>(null);
 const [trainingById,setTrainingById]=useState<Readonly<Record<string,WarUnit['training']>>>({});
 const inForce=(row:{id:string;side:WarSide})=>!forces||
  Number(row.id.split('-')[1])<=forces[row.side].units.length;
 /** Monta os dois exércitos sempre que uma Casa, um aliado ou o Poder muda. */
 const applyArmies=(next:Readonly<Record<WarSide,readonly ArmySlot[]>>)=>{
  setArmies(next);
  try{
   const any=[...next.attacker,...next.defender].some(slot=>slot.power!==null);
   if(!any){setForces(null);setTrainingById({});setExtraUnitsPerSide(0);setDeploymentPositions({});return;}
   const built={
    attacker:buildAlliedWarForce(next.attacker.map(slot=>slot.power??38)),
    defender:buildAlliedWarForce(next.defender.map(slot=>slot.power??38))};
   const nextTypes:Record<string,TypeId>={},nextTraining:Record<string,WarUnit['training']>={};
   for(const side of ['attacker','defender'] as const)built[side].units.forEach((unit,i)=>{
    nextTypes[side+'-'+(i+1)]=unit.typeId;nextTraining[side+'-'+(i+1)]=unit.training;
   });
   setForces(built);setTypes(current=>({...current,...nextTypes}));setTrainingById(nextTraining);
   setWarfare({attacker:built.attacker.warfare,defender:built.defender.warfare});
   setExtraUnitsPerSide(Math.max(built.attacker.units.length,built.defender.units.length)-2);
   setDeploymentPositions({});setAlternatePlacement(false);setError('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível montar os exércitos.');}
 };
 const editSlot=(side:WarSide,index:number,patch:Partial<ArmySlot>)=>applyArmies({...armies,
  [side]:armies[side].map((slot,i)=>i===index?{...slot,...patch}:slot)});
 const chooseHouse=(side:WarSide,index:number,id:string)=>{
  const house=houses.find(h=>h.id===id);
  // Porte sugerido pela hierarquia pública da Casa; o Poder continua editável.
  editSlot(side,index,{houseId:id,...(house?{region:house.region,
   power:WAR_FORCE_TIERS.find(t=>t.id===house.tier)?.power??38}:{})});
 };
 const draft:WarMapDraft={width:mapSize.width,height:mapSize.height,tiles,forts};
 const applyDraft=(next:WarMapDraft)=>{
  if(next.width!==mapSize.width||next.height!==mapSize.height)
   setMapSize({width:next.width,height:next.height});
  setTiles([...next.tiles]);setForts(next.forts);setDeploymentPositions({});setError('');
 };
 const choosePreset=(id:string,width=mapSize.width,height=mapSize.height)=>{
  const preset=WAR_MAP_PRESETS.find(p=>p.id===id)??WAR_MAP_PRESETS[0]!;
  setPresetId(preset.id);applyDraft(preset.build(width,height));
 };
 const build=():WarBattle|null=>{
  try{
   const prepared=positionedWarLabDeployments(extraUnitsPerSide,deploymentPositions,
    mapSize.width,mapSize.height);
   if(!playerSandbox&&siegeEnabled&&officialBySlot['attacker-2']&&
    officialBySlot['attacker-2'].typeId!=='engineers')
    throw new Error('O segundo espaço do atacante deve ter engenheiros para operar o cerco.');
   const fielded=prepared.filter(inForce);
   const typeOf=(id:string):TypeId=>siegeEnabled&&id==='attacker-2'?'engineers':types[id]??'infantry';
   const ownerOf=(row:{id:string;side:WarSide}):number=>
    forces?.[row.side].units[Number(row.id.split('-')[1])-1]?.owner??0;
   const named=forces?bannerUnitNames(fielded.map(row=>({id:row.id,side:row.side,
    typeLabel:OPTIONS.find(o=>o.id===typeOf(row.id))?.label??'Tropa',
    ...(ownerOf(row)>0?{banner:armyBanner(row.side,ownerOf(row))}:{})})),setupBanners):{};
   // O mapa decide onde cada tropa começa: guarnição nas construções, ninguém sobre rio ou muralha.
   const spots=autoDeployWarUnits(fielded.map(row=>({id:row.id,side:row.side,position:row.position,
    typeId:(playerSandbox?undefined:officialBySlot[row.id as Slot])?.typeId??typeOf(row.id)})),draft,
    Object.keys(deploymentPositions).length>0);
   const units=fielded.map(found=>{
    const row={...found,position:spots[found.id]??found.position};
    const imported=playerSandbox?undefined:officialBySlot[row.id as Slot];
    const model=imported?{...imported,side:row.side,position:row.position}:
     modelWarUnit({...row,name:named[row.id]??row.name,training:trainingById[row.id]??training,
      typeId:siegeEnabled&&row.id==='attacker-2'?'engineers':types[row.id]??'infantry'});
    const equipped=row.id==='attacker-1'&&modelFieldEquipment!=='none'?
     {...model,fieldEquipment:modelFieldEquipment}:model;
    // Opção exclusiva da simulação, não altera fichas importadas.
    return hiddenModelSide===row.side&&row.id===row.side+'-1'?
     {...equipped,hidden:true}:equipped;
   });
   const engineer=units.find(u=>u.side==='attacker'&&u.typeId==='engineers');
   if(siegeEnabled&&!engineer)throw new Error('Cerco exige unidade de engenheiros.');
   const siege=siegeEnabled&&engineer?
    Array.from({length:siegeCount},(_,i)=>makeModelSiege({
     id:'siege-attacker-'+(i+1),kind:siegeKind,side:'attacker',
     position:{x:1,y:3+i},engineerId:engineer.id,
     ammo:siegeKind.startsWith('catapult')?siegeAmmo:
      siegeKind==='fire-pot'?(siegeAmmo==='wildfire'?'wildfire':'oil'):'stone',
    })):[];
   if(modelOneHandUnavailable&&modelOffhand!=='none')
    throw new Error('Não é possível usar arma secundária com uma mão indisponível.');
   const hasHouse=Boolean(setupBanners.attacker.houseId||setupBanners.defender.houseId);
   const created=createWarBattle({id:'book-lab-'+seed,
    name:hasHouse&&name==='Escaramuça de treinamento'?
     setupBanners.attacker.houseName+' × '+setupBanners.defender.houseName:name,seed,
    width:mapSize.width,height:mapSize.height,
    strictLineOfSight:strictSightline,
    units,siege,
    heroes:heroesEnabled?[
     {...equipModelWarOffhand(equipModelWarHero(makeModelWarHero({
      id:'hero-attacker',name:'Herói atacante',side:'attacker',
      position:{x:2,y:5}}),{melee:modelMelee,ranged:modelRanged}),
      modelOffhand==='none'?null:modelOffhand),healing:modelHealingRank,
      oneHandUnavailable:modelOneHandUnavailable,
      strengthBonusDice:modelStrengthBonus,
      ...(modelMountEnabled?{mount:makeModelWarMount({id:'horse-attacker',
       name:'Corcel atacante',trainedForWar:true})}:{})},
     {...equipModelWarOffhand(equipModelWarHero(makeModelWarHero({
      id:'hero-defender',name:'Herói defensor',side:'defender',
      position:{x:mapSize.width-3,y:5}}),{melee:modelMelee,ranged:modelRanged}),
      modelOffhand==='none'?null:modelOffhand),healing:modelHealingRank,
      strengthBonusDice:modelStrengthBonus,
      ...(modelMountEnabled?{mount:makeModelWarMount({id:'horse-defender',
       name:'Corcel defensor',trainedForWar:true})}:{})},
    ]:[],
    fortifications:forts.map(fort=>makeWarFortification({
     id:fort.id,name:WAR_FORT_PROFILES[fort.kind].label,side:fort.side,kind:fort.kind,
     cells:fort.cells,engineerBuilt:false,hoursBuilt:fort.kind==='temporary'?6:24})),
    commanders:modelWarCommanders(warfare),tiles,weather,visibility,advancedFormations:advanced,
    manualMitigation,
   });
   setSelected('');setTarget('');setError('');
   setQuickId('');setLastAction(null);setCommandResult(null);
   const allied:Record<string,WarBanner>={};
   for(const row of fielded)if(ownerOf(row)>0)allied[row.id]=armyBanner(row.side,ownerOf(row));
   return {...recordWarParley(created,parleyChoice,parleyTerms),banners:setupBanners,
    ...(Object.keys(allied).length?{unitBanners:allied}:{})};
  }catch(e){setError(e instanceof Error?e.message:'Falha ao preparar a batalha.');return null;}
 };
 const rootRef=useRef<HTMLElement|null>(null);
 /** Ao começar, a tela volta para o topo: no celular o botão fica no fim da preparação. */
 const toTop=()=>{
  const node=rootRef.current;
  if(node&&typeof node.scrollIntoView==='function')node.scrollIntoView({block:'start'});
 };
 const start=()=>{const created=build();if(created){setBattle(created);toTop();}};
 /** Monta a batalha e deixa o comando automático jogar os dois lados até o fim. */
 const startResolved=()=>{
  const created=build();
  if(!created)return;
  const done=autoResolveWarBattle(created);
  setBattle(done.battle);toTop();
  if(!done.finished)setError('Depois de 30 rodadas ninguém venceu: o impasse continua. Siga pelas ordens ou encerre a batalha.');
 };
 const commander=battle?.commanders.find(c=>c.side===battle.turn&&c.role==='commander'&&c.active);
 const activeUnits=battle?.units.filter(u=>u.side===battle.turn&&
  !['destroyed','escaped','surrendered'].includes(u.condition))??[];
 const selectedUnit=activeUnits.find(u=>u.id===selected)??activeUnits[0];
 const enemy=battle?.units.filter(u=>u.side!==battle.turn&&
  !['destroyed','escaped','surrendered'].includes(u.condition))??[];
 const selectedTarget=enemy.find(u=>u.id===target)??enemy[0];
 const legalKind:WarOrderKind=selectedUnit?.condition==='routed'?'revive':kind;
 const selectedHero=battle?.heroes.find(h=>h.id===heroId)??battle?.heroes.find(h=>h.active);
 const orderPreview=battle?.phase==='orders'&&selectedUnit?
  previewWarOrderDifficulty(battle,selectedUnit,{
   kind:legalKind,
   ...(legalKind==='formation'?{formation}:{}),
  }):null;
 const order=()=>{
  if(!battle||!commander||!selectedUnit){setError('Selecione um comandante e uma unidade.');return;}
  try{
   if(legalKind==='surrender'&&!window.confirm('Confirmar rendição geral de todo este exército na simulação?'))return;
   if(legalKind==='pincer'){
    if(!selectedTarget)throw new Error('Selecione inimigo para a Pinça.');
    const other=advancedAllyId||activeUnits.find(u=>u.id!==selectedUnit.id)?.id||'';
    const outcome=issueWarPincer(battle,{commanderId:commander.id,
     firstUnitId:selectedUnit.id,secondUnitId:other,
     targetId:selectedTarget.id,firstWarfareDice:pincerFirstWarfare});
    setBattle(outcome.battle);setError('');return;
   }
   const command:WarOrder={
    kind:legalKind,
    ...(legalKind==='attack'&&attackHeroWithUnit?
     {targetHeroId:unitTargetHeroId||battle.heroes.find(h=>h.side!==battle.turn&&h.active)?.id||''}:{ }),
    ...(['attack','charge','aggressive-retreat','suppress','probe','ambush','push','envelop','hammer-anvil','fire-special','dislodge-ladders'].includes(legalKind)&&selectedTarget&&
     !(legalKind==='attack'&&attackHeroWithUnit)?
     {targetId:selectedTarget.id}:{}),
    ...(legalKind==='join'?{targetId:activeUnits.find(u=>u.id!==selectedUnit.id)?.id??''}:{}),
    ...(legalKind==='sabotage'?{fortId:battle.fortifications.find(x=>x.side!==battle.turn)?.id??''}:{}),
    ...(legalKind==='breach-gate'?{
     fortId:siegeFortId||(battle.fortifications.find(x=>x.side!==battle.turn&&!x.breached)?.id??''),
     wallDifficulty,
    }:{}),
    ...(legalKind==='move'?{to:coord,sprint:sprint&&!selectedUnit?.naval}:{}),
    ...(['lightning-attack','trample'].includes(legalKind)?{to:coord}:{}),
    ...(legalKind==='split-attack'?{
     targetIds:[selectedTarget?.id??'',
      advancedSecondTarget||enemy.find(u=>u.id!==selectedTarget?.id)?.id||''],
     testRanks:[advancedFirstDice,
      (ranged?selectedUnit.ability.marksmanship:selectedUnit.ability.fighting)-
       advancedFirstDice],
     bonusRanks:[0,0],ranged,
    }:{}),
    ...(legalKind==='scorched-earth'?{targetDomainId:scorchedDomain.trim()}:{}),
    ...(legalKind==='hammer-anvil'?{auxiliaryUnitId:
     advancedAllyId||activeUnits.find(u=>u.id!==selectedUnit.id)?.id||''}:{}),
    ...(legalKind==='climb-walls'?{
     fortId:battle.fortifications.find(f=>f.side!==battle.turn&&!f.breached)?.id??'',
     wallDifficulty,
    }:{}),
    ...(legalKind==='ready'?{ready:{
     trigger:readyTrigger,reaction:readyReaction,
     ...(readyReaction==='move'?{to:coord}:{ranged}),
    }}:{}),
    ...(legalKind==='formation'?{formation}:{}),
    ...(legalKind==='turn'?{facing}:{}),
    ...(['attack','aggressive-retreat','ambush'].includes(legalKind)?{ranged}:{}),
   };
   const result=issueWarOrder(battle,{commanderId:commander.id,unitId:selectedUnit.id,order:command});
   setBattle(result.battle);setSelected('');setTarget('');setError('');
  }catch(e){setError(e instanceof Error?e.message:'Ordem não executada.');}
 };
 const siegeAction=(fire:boolean)=>{
  if(!battle||battle.phase!=='siege')return;
  try{
   const activeWeapons=battle.siege.filter(w=>w.side===battle.turn&&w.health>0);
   const leader=battle.commanders.find(x=>x.side===battle.turn&&x.role==='commander'&&x.active);
   const availableTargets=battle.units.filter(u=>u.side!==battle.turn&&
    !['destroyed','escaped','surrendered'].includes(u.condition));
   const selected=availableTargets.find(u=>u.id===target)??availableTargets[0];
   const fort=battle.fortifications.find(f=>f.id===siegeFortId&&
    f.side!==battle.turn&&!f.breached)??battle.fortifications.find(f=>
    f.side!==battle.turn&&!f.breached);
   if(fire&&leader&&activeWeapons.length){
    const selectedWeapons=selectedSiegeIds.length?
     activeWeapons.filter(w=>selectedSiegeIds.includes(w.id)):activeWeapons.slice(0,1);
    if(!selectedWeapons.length)throw new Error('Selecione pelo menos uma arma de cerco.');
    if(selectedWeapons.length>leader.warfare)
     throw new Error('Uma salva não pode exceder a graduação Guerra do comandante.');
    if(siegeTargetMode==='unit'&&!selected)
     throw new Error('Selecione uma unidade inimiga.');
    if(siegeTargetMode==='fort'&&!fort)
     throw new Error('Não existe fortificação inimiga íntegra.');
    const hero=battle.heroes.find(h=>h.id===siegeHeroId&&h.active&&
     h.side!==battle.turn&&!h.unitId)??battle.heroes.find(h=>h.active&&
     h.side!==battle.turn&&!h.unitId);
    if(siegeTargetMode==='hero'&&!hero)
     throw new Error('Selecione personagem inimigo para o escorpião.');
    setBattle(fireWarSiegeVolley(battle,{commanderId:leader.id,
     weaponIds:selectedWeapons.map(w=>w.id),
     ...(siegeTargetMode==='fort'?{fortId:fort!.id}:
      siegeTargetMode==='hero'?{targetHeroId:hero!.id}:{targetId:selected!.id}),
    }));
   }else setBattle(skipWarSiege(battle));
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Disparo não executado.');}
 };
 const heroDo=()=>{
  if(!battle)return;
  const hero=battle.heroes.find(h=>h.id===heroId)??battle.heroes.find(h=>h.active);
  if(!hero){setError('Não há herói ativo.');return;}
  try{
   const candidate=battle.units.find(u=>u.id===heroUnitId&&u.side===hero.side);
   const matching=battle.units.find(u=>u.side===hero.side&&u.condition==='organized'&&
    Math.max(Math.abs(u.position.x-hero.position.x),Math.abs(u.position.y-hero.position.y))<=1);
   if(heroAction==='personal-attack-unit'){
    const victim=battle.units.find(u=>u.id===heroTargetUnitId&&u.side!==hero.side)??
     battle.units.find(u=>u.side!==hero.side&&
      !['destroyed','surrendered','escaped'].includes(u.condition));
    if(!victim)throw new Error('Selecione uma unidade inimiga.');
    setBattle(executeWarHeroAttackUnit(battle,{heroId:hero.id,unitId:victim.id,
     ranged:heroRanged,
     ...(!heroRanged?{twoHandedGrip:heroGripTwoHands}:{}),
     ...(!heroRanged||hero.rangedWeapon?.powerful?{powerBonusDice:heroPowerBonus}:{}) ,
    }));setError('');return;
   }
   const action:WarHeroAction={
    kind:heroAction,
    ...(['join','rally','revive'].includes(heroAction)?
     {unitId:candidate?.id??matching?.id??''}:{}),
    ...(['personal-attack','personal-charge','personal-attack-mount',
     'personal-cautious-attack','personal-reckless-attack',
     'personal-dual-attack'].includes(heroAction)?
     {targetHeroId:heroTargetId||battle.heroes.find(h=>h.side!==hero.side&&h.active)?.id||''}:{}),
    ...(['personal-move','personal-trample','personal-control-mount'].includes(heroAction)?{toMetres:heroMetres}:{}),
    ...(heroAction==='personal-heal-remove-impale'?{targetHeroId:healTargetId}:{}),
    ...(['personal-free-mount','personal-escape-entangle'].includes(heroAction)?
     {escapeUsing:mountEscapeSkill}:{}),
    ...(['personal-split-attack','personal-combined-attack'].includes(heroAction)?{
     splitTargets:[heroTargetId||battle.heroes.find(h=>h.side!==hero.side&&h.active)?.id||'',
      splitSecondTargetId],
     splitRanks:[splitFirstRank,hero.fighting-splitFirstRank],
     splitBonuses:[splitFirstBonus,splitSecondBonus],
    }:{}),
    ...(['personal-attack','personal-cautious-attack','personal-charge'].includes(heroAction)&&
     !heroRanged&&hero.meleeWeapon?.grapple?{grappleHit:heroTryGrapple}:{}),
    ...(['personal-attack','personal-cautious-attack','personal-attack-mount'].includes(heroAction)?{ranged:heroRanged}:{}),
    ...(heroAction==='personal-counterattack'?{
     ranged:heroRanged,vsCharge:counterAgainstCharge,
    }:{}),
    ...(['personal-attack','personal-cautious-attack',
      'personal-reckless-attack','personal-charge'].includes(heroAction)&&
      (!heroRanged||['personal-reckless-attack','personal-charge'].includes(heroAction))&&
      hero.meleeWeapon?.stunning?{stunHit:heroStunHit}:{}),
    ...(['personal-attack','personal-cautious-attack',
      'personal-reckless-attack','personal-charge'].includes(heroAction)&&
      (!heroRanged||['personal-reckless-attack','personal-charge'].includes(heroAction))?
      {twoHandedGrip:heroGripTwoHands,powerBonusDice:heroPowerBonus}:
      ['personal-attack','personal-cautious-attack'].includes(heroAction)&&
      hero.rangedWeapon?.powerful?{powerBonusDice:heroPowerBonus}:{}),
   };
   setBattle(executeWarHeroAction(battle,{heroId:hero.id,action}));
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível agir com o herói.');}
 };
 const resolveDamage=()=>{
  if(!battle?.pendingPersonalDamage)return;
  try{setBattle(resolvePendingPersonalDamage(battle,{
   kind:mitigationKind,...(mitigationKind==='wounds'?{woundCount:mitigationWounds}:{}),
  }));setMitigationKind('none');setMitigationWounds(1);setError('');}
  catch(e){setError(e instanceof Error?e.message:'Falha ao mitigar o dano.');}
 };
 const squadDeploy=()=>{
  if(!battle)return;
  try{
   const unit=battle.units.find(u=>u.id===squadUnitId)??battle.units.find(u=>
    u.condition==='organized'||u.condition==='disorganized');
   if(!unit)throw new Error('Selecione uma unidade ativa para destacar soldados.');
   const id='destacamento-'+unit.id+'-'+battle.round+'-'+(battle.squads?.length??0);
   setBattle(deployWarSquad(battle,{unitId:unit.id,squadId:id}));setError('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível destacar o esquadrão.');}
 };
 const fateDo=()=>{
  if(!battle)return;
  const h=battle.heroes.find(x=>x.id===fateHeroId&&!x.squadId)??
   battle.heroes.find(x=>!x.squadId);
  if(!h){setError('Escolha um personagem importante.');return;}
  try{setBattle(applyWarFate(battle,{heroId:h.id,kind:fateKind,
   ...(fateKind==='burn-choose-defeat'?{outcome:fateOutcome}:{})}));
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Destino não executado.');}
 };
 const fateRefill=()=>{
  if(!battle)return;
  const h=battle.heroes.find(x=>x.id===fateHeroId&&!x.squadId)??
   battle.heroes.find(x=>!x.squadId);
  if(!h)return;
  try{setBattle(restoreSpentFate(battle,h.id));setError('');}
  catch(e){setError(e instanceof Error?e.message:'Recarga não executada.');}
 };
 const recoveryDo=()=>{
  if(!battle)return;
  const h=battle.heroes.find(x=>x.id===recoveryHeroId&&!x.squadId)??
   battle.heroes.find(x=>!x.squadId);
  if(!h){setError('Selecione um personagem.');return;}
  try{setBattle(resolveLabRecovery(battle,{heroId:h.id,
   interval:recoveryInterval,activity:recoveryActivity,
   ...(recoveryHealer?{healer:{rank:recoveryHealerRank,hours:4}}:{})}));
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Recuperação não executada.');}
 };
 const restoreNormalDamage=()=>{
  if(!battle)return;
  try{setBattle(restoreOrdinaryDamageAfterBattle(battle));setError('');}
  catch(e){setError(e instanceof Error?e.message:'Dano não restaurado.');}
 };
 const heroDelay=()=>{
  if(!battle)return;
  try{
   const id=heroId||personalTurnHeroId(battle)||'';
   setBattle(delayPersonalTurn(battle,id));setError('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível atrasar.');}
 };
 const heroInitiative=()=>{
  if(!battle)return;
  try{setBattle(beginPersonalInitiative(battle));setError('');}
  catch(e){setError(e instanceof Error?e.message:'Falha na iniciativa pessoal.');}
 };
 const heroFinish=()=>{
  if(!battle)return;
  try{setBattle(completeWarHeroPhase(battle));setError('');}
  catch(e){setError(e instanceof Error?e.message:'Erro ao concluir a fase de heróis.');}
 };
 const endRound=()=>{
  if(!battle)return;
  try{setBattle(advanceWarRound(battle));setSelected('');setTarget('');setError('');}
  catch(e){setError(e instanceof Error?e.message:'Erro ao concluir rodada.');}
 };
 useEffect(()=>{
  if(!resumeFromLibrary)return;
  try{
   const raw=window.localStorage.getItem(saveKey);
   if(!raw){setLocalSaveStatus('Nenhuma batalha GOT salva neste navegador.');return;}
   const loaded=decodeGotLabSave(raw);
   setBattle(loaded);setSelected('');setTarget('');setLastSavedSnapshot(raw);setAiSide('none');
   setLocalSaveStatus('Batalha retomada · rodada '+loaded.round+'.');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível retomar GOT.');}
 },[resumeFromLibrary,saveKey]);
 const leaveBattle=()=>{
  if(battle&&JSON.stringify(battle)!==lastSavedSnapshot&&
    !window.confirm('Há alterações não salvas na batalha Game of Thrones. Deseja sair?'))return;
  onBack();
 };
 const storeNamedBattle=()=>{
  if(!battle)return;
  try{
   const next=saveGotArchive(window.localStorage,archiveScope,archiveLabel||battle.name,battle);
   setArchives(listGotArchives(window.localStorage,archiveScope));
   setSelectedArchive(next.id);setArchiveLabel('');
   setLastSavedSnapshot(encodeGotLabSave(battle));
   setLocalSaveStatus('Cópia nomeada salva neste navegador: '+next.label+'.');
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Erro ao criar cópia nomeada.');}
 };
 const restoreNamedBattle=()=>{
  try{
   const loaded=loadGotArchive(window.localStorage,archiveScope,selectedArchive);
   if(battle&&JSON.stringify(battle)!==lastSavedSnapshot&&
    !window.confirm('A batalha atual tem mudanças não salvas. Substituí-la pela cópia escolhida?'))return;
   setBattle(loaded);setLastSavedSnapshot(encodeGotLabSave(loaded));
   setSelected('');setTarget('');setError('');setAiSide('none');
   setLocalSaveStatus('Cópia nomeada retomada: '+loaded.name+'.');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível abrir a cópia.');}
 };
 const removeNamedBattle=()=>{
  if(!selectedArchive||!window.confirm('Excluir esta cópia nomeada deste navegador?'))return;
  try{
   deleteGotArchive(window.localStorage,archiveScope,selectedArchive);
   const next=listGotArchives(window.localStorage,archiveScope);
   setArchives(next);setSelectedArchive(next[0]?.id??'');
   setLocalSaveStatus('Cópia nomeada excluída. A batalha aberta não foi alterada.');
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Erro ao excluir a cópia.');}
 };
 const saveLocalBattle=()=>{
  if(!battle)return;
  try{
   const snapshot=encodeGotLabSave(battle);
   window.localStorage.setItem(saveKey,snapshot);
   setLastSavedSnapshot(snapshot);
   setLocalSaveStatus('Simulação salva somente neste navegador.');
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível salvar localmente.');}
 };
 const loadLocalBattle=()=>{
  try{
   const saved=window.localStorage.getItem(saveKey);
   if(!saved)throw new Error('Nenhuma simulação local foi encontrada neste navegador.');
   if(battle&&!window.confirm('Substituir a simulação atual pela versão salva?'))return;
   const loaded=decodeGotLabSave(saved);
   setBattle(loaded);setSelected('');setTarget('');setLastSavedSnapshot(saved);setError('');setAiSide('none');
   setLocalSaveStatus('Simulação retomada. Rodada '+loaded.round+'.');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível retomar a simulação.');}
 };
 const clearLocalBattle=()=>{
  if(!window.confirm('Apagar a cópia local desta simulação? A batalha aberta não será alterada.'))return;
  try{window.localStorage.removeItem(saveKey);
   setLastSavedSnapshot('');
   setLocalSaveStatus('Cópia local apagada.');setError('');
  }catch{setError('Não foi possível apagar a cópia local.');}
 };
 const preparedDeployments=modelWarLabDeployments(extraUnitsPerSide,mapSize.width,mapSize.height)
  .filter(inForce);
 const nextDeploymentSide=alternatePlacement?nextWarLabDeploymentSide(
  extraUnitsPerSide,deploymentPositions,mapSize.width,mapSize.height):null;
 const deploymentChoices=alternatePlacement?
  preparedDeployments.filter(u=>u.side===nextDeploymentSide&&
   deploymentPositions[u.id]===undefined):preparedDeployments;
 const activeDeploymentId=deploymentChoices.some(u=>u.id===deploymentSelected)?
  deploymentSelected:deploymentChoices[0]?.id??'';
 const aftermath=battle?.phase==='finished'?previewWarAftermath(battle,{
  masterOfArmsBonus:Object.fromEntries(battle.units.filter(u=>masterOfArmsSides[u.side])
   .map(u=>[u.id,1 as const])),
 }):null;
 const projectedResources=battle?.phase==='finished'?
  previewWarResourceConsequences(battle,resourceScenario.occupiedDomain?
   resourceScenario:{...resourceScenario,capturedLandValue:0,
    survivingFortDefenseValue:0,transferredWealthInvestments:0,
    garrisonHeldForThreeMonths:false}):null;
 const exportCampaignReview=()=>{
  if(!battle||!aftermath||!projectedResources)return;
  try{
   const payload=serializeWarAftermathReview(battle,aftermath,projectedResources);
   const blob=new Blob([payload],{type:'application/json'});
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;
   link.download='cormyr-revisao-pos-batalha-'+
    battle.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'.json';
   link.click();URL.revokeObjectURL(url);
   setLocalSaveStatus('Relatório exportado para revisão. Nenhuma Casa foi alterada.');
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível exportar o relatório.');}
 };
 const movePreview=battle&&selectedUnit&&battle.phase==='orders'?
  previewWarMovement(battle,selectedUnit.id,coord,sprint):null;
 const pathSquares=new Set(legalKind==='move'&&movePreview?.legal?
  movePreview.path.map(p=>p.x+':'+p.y):[]);
 const inspectedTile=battle?terrainAt(battle.tiles,coord):null;
 const inspectedEffect=inspectedTile?terrainEffect(inspectedTile):null;
 const siegeTargetUnit=battle?.phase==='siege'&&siegeTargetMode==='unit'?
  battle.units.find(u=>u.id===target&&u.side!==battle.turn&&
   !['destroyed','escaped','surrendered'].includes(u.condition))??
  battle.units.find(u=>u.side!==battle.turn&&
   !['destroyed','escaped','surrendered'].includes(u.condition)):null;
 const siegeTargetFort=battle?.phase==='siege'&&siegeTargetMode==='fort'?
  battle.fortifications.find(f=>f.id===siegeFortId&&f.side!==battle.turn&&!f.breached)??
  battle.fortifications.find(f=>f.side!==battle.turn&&!f.breached):null;
 const siegeTargetHero=battle?.phase==='siege'&&siegeTargetMode==='hero'?
  battle.heroes.find(h=>h.id===siegeHeroId&&h.active&&h.side!==battle.turn&&!h.unitId)??
  battle.heroes.find(h=>h.active&&h.side!==battle.turn&&!h.unitId):null;
 const siegeHeroPosition=siegeTargetHero?personalPosition(siegeTargetHero):null;
 const siegeAim= siegeTargetMode==='unit'?siegeTargetUnit?.position??null:
  siegeTargetMode==='fort'?siegeTargetFort?.cells[0]??null:
  siegeHeroPosition?{x:Math.floor(siegeHeroPosition.x/10),
   y:Math.floor(siegeHeroPosition.y/10)}:null;
 const siegeReadiness=battle?.phase==='siege'?
  previewWarSiegeReadiness(battle,battle.turn,siegeAim,{
   targetHidden:Boolean(siegeTargetUnit?.hidden&&siegeTargetMode==='unit'),
  }):[];
 // ----- Comando tático: tropa → ordem → alvo, com as chances reais do motor -----
 const ordering=battle?.phase==='orders';
 /** Tropa escolhida de propósito (o formulário avançado usa a primeira como padrão). */
 const chosenUnit=activeUnits.find(u=>u.id===selected)??null;
 const quickOrders:readonly WarQuickOrder[]=ordering&&chosenUnit?quickWarOrders(chosenUnit):[];
 const quick=quickOrders.find(o=>o.id===quickId)??null;
 const selectedUnitId=chosenUnit?.id??'';
 const aiTurn=Boolean(battle&&ordering&&aiSide!=='none'&&battle.turn===aiSide);
 /** Modo automático: sem ordem escolhida, o mapa oferece mover e atacar ao mesmo tempo. */
 const smart=Boolean(ordering&&chosenUnit&&!quick&&!aiTurn&&chosenUnit.condition!=='routed');
 const reachableKeys=useMemo(()=>new Set(battle&&ordering&&selectedUnitId&&
  (quick?quick.needs==='cell':smart)?
  reachableWarCells(battle,selectedUnitId,Boolean(quick?.sprint)).map(c=>c.x+':'+c.y):[]),
  [battle,ordering,quick,smart,selectedUnitId]);
 /** Para cada inimigo, o melhor ataque disponível: Luta se adjacente, Pontaria se alcança, Carga se não. */
 const smartAttacks=useMemo(()=>{
  const found=new Map<string,{option:WarTargetOption;mode:'melee'|'ranged'|'charge'}>();
  if(!battle||!smart||!chosenUnit)return found;
  const modes:('melee'|'ranged'|'charge')[]=['melee',
   ...(chosenUnit.range!=='none'?['ranged' as const]:[]),
   ...(chosenUnit.range==='none'&&!chosenUnit.naval&&chosenUnit.condition==='organized'?['charge' as const]:[])];
  for(const mode of modes)for(const option of attackableWarTargets(battle,chosenUnit.id,mode))
   if(!found.has(option.unitId))found.set(option.unitId,{option,mode});
  return found;
 },[battle,smart,chosenUnit]);
 const targetOptions=useMemo(()=>smart?new Map([...smartAttacks].map(([id,v])=>[id,v.option] as const)):
  new Map(battle&&ordering&&quick?.needs==='enemy'&&selectedUnitId?
  attackableWarTargets(battle,selectedUnitId,quick.kind==='charge'?'charge':
   quick.ranged?'ranged':'melee').map(t=>[t.unitId,t] as const):[]),
  [battle,ordering,quick,smart,smartAttacks,selectedUnitId]);
 /** Ordem que o toque no mapa dispara agora, já com rótulo de mesa. */
 const mapCommand=(targetId:string,to:WarPosition):{command:WarOrder;label:string}|null=>{
  if(quick){
   if(quick.needs==='enemy'&&!targetOptions.has(targetId))return null;
   if(quick.needs==='cell'&&!reachableKeys.has(to.x+':'+to.y))return null;
   return {label:quick.label,command:{kind:quick.kind,
    ...(quick.needs==='enemy'?{targetId}:{}),
    ...(quick.kind==='attack'?{ranged:Boolean(quick.ranged)}:{}),
    ...(quick.needs==='cell'?{to,sprint:Boolean(quick.sprint)}:{})}};
  }
  if(!smart)return null;
  const hit=smartAttacks.get(targetId);
  if(hit)return hit.mode==='charge'?{label:'Carga',command:{kind:'charge',targetId}}:
   {label:hit.mode==='ranged'?'Atirar':'Atacar',
    command:{kind:'attack',targetId,ranged:hit.mode==='ranged'}};
  return reachableKeys.has(to.x+':'+to.y)?{label:'Mover',command:{kind:'move',to,sprint:false}}:null;
 };
 const pendingCommand=ordering&&chosenUnit?mapCommand(target,coord):null;
 const commandPreview=battle&&ordering&&commander&&chosenUnit?
  warCommandOdds(battle,commander,chosenUnit,{kind:quick?.kind??pendingCommand?.command.kind??'attack'}):null;
 const ordersLeftTotal=battle?Object.values(battle.ordersRemaining).reduce((a,b)=>a+b,0):0;
 const aiDecision=useMemo(()=>battle&&aiSide!=='none'?chooseWarAiOrder(battle,aiSide):null,
  [battle,aiSide]);
 /** Resolve uma ordem no motor e traduz o resultado em efeitos e texto simples. */
 const runOrder=(state:WarBattle,commanderId:string,unit:WarUnit,command:WarOrder,
  label:string,byAi=false)=>{
  const path=command.kind==='move'&&command.to?
   previewWarMovement(state,unit.id,command.to,Boolean(command.sprint)).path:[];
  const chargeStop=command.kind==='charge'&&command.targetId?
   previewWarChargeReach(state,unit.id,command.targetId).destination:null;
  const result=issueWarOrder(state,{commanderId,unitId:unit.id,order:command});
  const after=result.battle.units.find(u=>u.id===unit.id);
  const moved=Boolean(after&&(after.position.x!==unit.position.x||after.position.y!==unit.position.y));
  const fresh=result.battle.events.slice(state.events.length);
  const roll=fresh.find(e=>e.kind==='command')?.roll;
  const story=fresh.filter(e=>e.kind!=='command').map(e=>e.text).slice(0,3).join(' ');
  actionSeq.current+=1;
  setBattle(result.battle);
  setLastAction(result.passed?{seq:actionSeq.current,actorId:unit.id,
   ...(command.targetId?{targetId:command.targetId}:{}),
   kind:command.kind==='attack'?(command.ranged?'shoot':'attack'):
    command.kind==='charge'?'charge':command.kind==='move'?'move':'other',
   ...(moved&&path.length?{path:[unit.position,...path]}:
    moved&&chargeStop?{path:[unit.position,chargeStop]}:{}),
  }:null);
  setCommandResult({seq:actionSeq.current,
   tone:result.passed?'success':result.critical?'critical':'failure',
   title:(byAi?'Adversário · ':'')+label+' · '+unit.name+(result.passed?': a tropa obedeceu':
    result.critical?': falha crítica':': a tropa não obedeceu'),
   detail:result.passed?(story||'Ordem cumprida.'):result.critical?
    'A ordem se perdeu e a tropa não age nesta rodada.':
    'Sem nova ordem, a tropa mantém a ordem contínua anterior, se tiver uma.',
   ...(roll?{dice:roll}:{}),total:result.test,difficulty:result.difficulty});
  setSelected('');setTarget('');setQuickId('');setError('');
  setKind('attack');setRanged(false);setSprint(false);
 };
 const issueQuick=(override:{targetId?:string;to?:WarPosition;order?:WarQuickOrder}={})=>{
  if(!battle||!commander||!chosenUnit||aiTurn)return;
  try{
   const direct=override.order??(quick?.needs==='none'?quick:null);
   const chosen=direct?{label:direct.label,command:{kind:direct.kind} as WarOrder}:
    mapCommand(override.targetId??target,override.to??coord);
   if(!chosen)throw new Error('Toque em um inimigo em vermelho ou em um quadrado verde.');
   runOrder(battle,commander.id,chosenUnit,chosen.command,chosen.label);
  }catch(e){setError(e instanceof Error?e.message:'Ordem não executada.');}
 };
 const pickQuickOrder=(choice:WarQuickOrder|null)=>{
  setTarget('');setError('');
  if(!choice){setQuickId('');setKind('attack');setRanged(false);setSprint(false);return;}
  // Ordens sem alvo (Defender, Reagrupar, Retirada) saem no mesmo toque.
  if(choice.needs==='none'&&!confirmFirst){issueQuick({order:choice});return;}
  setQuickId(choice.id);setKind(choice.kind);setRanged(Boolean(choice.ranged));
  setSprint(Boolean(choice.sprint));
 };
 const resolveToEnd=()=>{
  if(!battle||battle.phase!=='orders')return;
  try{
   const done=autoResolveWarBattle(battle);
   setBattle(done.battle);setSelected('');setTarget('');setQuickId('');
   setLastAction(null);setCommandResult(null);
   setError(done.finished?'':'Depois de 30 rodadas ninguém venceu: o impasse continua. Siga pelas ordens ou encerre a batalha.');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível resolver a batalha.');}
 };
 const selectMapCell=(x:number,y:number)=>{
  if(!battle)return;
  setCoord({x,y});
  const unit=battle.units.find(u=>u.position.x===x&&u.position.y===y&&
   !['destroyed','escaped','surrendered'].includes(u.condition));
  if(unit&&unit.side===battle.turn){
   if(unit.id!==chosenUnit?.id){setQuickId('');setTarget('');}
   setSelected(unit.id);
   return;
  }
  if(unit){
   setTarget(unit.id);
   if(!confirmFirst&&ordering&&chosenUnit&&targetOptions.has(unit.id))issueQuick({targetId:unit.id});
   return;
  }
  setTarget('');
  if(!confirmFirst&&ordering&&chosenUnit&&reachableKeys.has(x+':'+y))issueQuick({targetId:'',to:{x,y}});
 };
 const roundReady=Boolean(ordering&&(ordersLeftTotal===0||(aiTurn&&!aiDecision)));
 // Menos cliques: a próxima tropa sem ordem já fica escolhida na vez do jogador.
 const eventCount=battle?.events.length??0;
 useEffect(()=>{
  if(!battle||!ordering||aiTurn||roundReady||chosenUnit)return;
  if(!commander||(battle.ordersRemaining[commander.id]??0)<1)return;
  const next=activeUnits.find(u=>u.issuedThisRound===0&&u.condition!=='routed')??
   activeUnits.find(u=>u.issuedThisRound===0)??activeUnits[0];
  if(next)setSelected(next.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[eventCount,ordering,aiTurn,roundReady,battle?.turn]);
 // Sem ordens restantes, a rodada vira sozinha depois de uma pausa curta.
 useEffect(()=>{
  if(!roundReady)return undefined;
  const timer=window.setTimeout(()=>{setQuickId('');setLastAction(null);endRound();},1400);
  return()=>window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[roundReady,eventCount]);
 // Oponente automático: uma ordem por vez, com pausa para o jogador acompanhar.
 useEffect(()=>{
  if(!battle||!aiTurn||!aiDecision)return undefined;
  const timer=window.setTimeout(()=>{
   const unit=battle.units.find(u=>u.id===aiDecision.unitId);
   if(!unit)return;
   try{
    runOrder(battle,aiDecision.commanderId,unit,aiDecision.order,
     ORDER_LABEL[aiDecision.order.kind],true);
   }catch(e){
    setAiSide('none');
    setError('Oponente automático desligado: '+(e instanceof Error?e.message:'ordem recusada.'));
   }
  },1100);
  return()=>window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[battle,aiTurn,aiDecision]);
 const banners=readWarBanners(battle);
 const unitBanners=readUnitBanners(battle);
 const battleEvents=battle?.events.filter(e=>eventFilter==='all'||
  (eventFilter==='dice'?Boolean(e.roll):e.side===eventFilter)).slice(-30)??[];
 return <section className="battle-got" ref={rootRef} data-phase={battle?.phase??'setup'}
  aria-label="Batalha pelas regras de Guerra dos Tronos RPG">
  <div className="battle-got-toolbar">
   <Button variant="outline" size="sm" onClick={leaveBattle}>Voltar ao módulo</Button>
  </div>
   {playerSandbox&&<p className="battle-note" role="status">Modo de treino do jogador: nada é gravado nas fichas das Casas.</p>}
  {!battle?<section className="battle-surface got-config" aria-label="Preparar campo de guerra">
   <div className="got-versus" role="group" aria-label="Casas em confronto">
    {(['attacker','defender'] as const).map(side=><div key={side}
     className={'got-versus-side '+side} style={bannerStyle(setupBanners[side])}>
     <WarFlag banner={setupBanners[side]} size="lg"/>
     <div className="got-versus-fields">
      <span className="got-versus-role">{SIDE[side]}</span>
      {armies[side].map((slot,index)=>{
       const tag=SIDE[side]+(index?' · aliado '+index:'');
       return <div key={index} className={'got-versus-slot'+(index?' is-ally':'')}
        style={index?bannerStyle(armyBanner(side,index)):undefined}>
        {index>0&&<WarFlag banner={armyBanner(side,index)} size="sm"/>}
        {houses.length>0?<>
         <select aria-label={'Região · '+tag} value={slot.region}
          onChange={e=>editSlot(side,index,{region:e.target.value,houseId:''})}>
          <option value="">Região…</option>
          {houseRegions.map(region=><option key={region} value={region}>{region}</option>)}
         </select>
         <select className="got-versus-house" aria-label={'Casa · '+tag} value={slot.houseId}
          disabled={!slot.region} onChange={e=>chooseHouse(side,index,e.target.value)}>
          <option value="">{slot.region?'Casa…':'Escolha a região'}</option>
          {houses.filter(h=>h.region===slot.region).map(h=>
           <option key={h.id} value={h.id}>{h.name}</option>)}
         </select>
        </>:<strong className="got-versus-house">Exército-modelo</strong>}
        <label className="got-versus-power">Poder
         <input type="number" min={0} max={200} aria-label={'Poder · '+tag}
          placeholder="livre" value={slot.power??''}
          onChange={e=>editSlot(side,index,{power:e.target.value===''?null:
           Math.max(0,Math.min(200,Math.trunc(Number(e.target.value))||0))})}/>
        </label>
        {index>0&&<button type="button" className="got-versus-remove"
         aria-label={'Remover aliado '+index+' do '+SIDE[side]}
         onClick={()=>applyArmies({...armies,[side]:armies[side].filter((_,i)=>i!==index)})}>✕</button>}
       </div>;
      })}
      <div className="got-versus-foot">
       <small>{forces?forces[side].units.length+' tropas · Guerra '+forces[side].warfare:
        (2+extraUnitsPerSide)+' tropas'}</small>
       {armies[side].length<3&&<button type="button" className="got-versus-add"
        onClick={()=>applyArmies({...armies,[side]:[...armies[side],EMPTY_SLOT]})}>+ Casa aliada</button>}
      </div>
     </div>
    </div>)}
    <span className="got-versus-mark" aria-hidden="true">×</span>
   </div>
   <div className="got-field" role="group" aria-label="Campo de batalha">
    <div className="got-field-row">
     <label>Campo de batalha
      <select aria-label="Cenário do campo" value={presetId} onChange={e=>choosePreset(e.target.value)}>
       {WAR_MAP_PRESETS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
       {presetId==='custom'&&<option value="custom">Mapa personalizado</option>}
      </select>
     </label>
     <label>Tamanho
      <select aria-label="Tamanho do campo" value={WAR_FIELD_SIZES.find(z=>z.width===mapSize.width&&
       z.height===mapSize.height)?.id??'other'}
       onChange={e=>{
        const size=WAR_FIELD_SIZES.find(z=>z.id===e.target.value);
        if(size)choosePreset(presetId==='custom'?'open':presetId,size.width,size.height);
       }}>
       {WAR_FIELD_SIZES.map(z=><option key={z.id} value={z.id}>{z.label}</option>)}
       {!WAR_FIELD_SIZES.some(z=>z.width===mapSize.width&&z.height===mapSize.height)&&
        <option value="other">{mapSize.width} × {mapSize.height}</option>}
      </select>
     </label>
    </div>
    <p className="battle-note">{WAR_MAP_PRESETS.find(p=>p.id===presetId)?.hint??
     'Mapa montado por você.'} Tiro de longo alcance: 200 m; curto: 20 m (cada quadrado tem 10 m).</p>
    {mapRuleSummary(draft).length>0&&<ul aria-label="Regras deste mapa">
     {mapRuleSummary(draft).map(line=><li key={line}>{line}</li>)}</ul>}
    <details>
     <summary>Montar o mapa: terrenos e construções</summary>
     <BattleGotMapBuilder draft={draft} onChange={next=>{setPresetId('custom');applyDraft(next);}}/>
    </details>
   </div>
   <div className="got-launch">
    <div className="got-seg" role="group" aria-label="Quem você comanda">
     <span>Você comanda</span>
     {([['defender','Atacante'],['attacker','Defensor'],['none','Os dois']] as const).map(([ai,label])=>
      <button type="button" key={ai} aria-pressed={aiSide===ai}
       className={aiSide===ai?'is-selected':''} onClick={()=>setAiSide(ai)}>{label}</button>)}
    </div>
    <div className="battle-simple-launch" aria-label="Início rápido Game of Thrones">
     <Button onClick={start}>Batalhar agora</Button>
     <Button variant="outline" onClick={startResolved}
      title="O comando automático joga os dois lados e mostra o resultado.">
      Resolver automaticamente</Button>
    </div>
   </div>
   {!playerSandbox&&<label className={'got-check got-official-toggle'+(officialMode?' is-on':'')}>
    <input type="checkbox" checked={officialMode} onChange={e=>setOfficialMode(e.target.checked)}/>
    <span><strong>Convocação oficial</strong> · ao terminar, você confirma e as baixas e o
     treinamento vão para as fichas das unidades oficiais. Desmarcado, é simulação.</span>
   </label>}
   {error&&<p role="alert" className="got-error">{error}</p>}
   <details className="battle-advanced-config">
    <summary>Personalizar tropas, heróis e mapa</summary>
   {forces&&<div className="got-force-builder" aria-label="Exércitos por Poder da Casa">
    <div className="got-force-grid">
     {(['attacker','defender'] as const).map(side=><div key={side} className={'got-force-card '+side}>
      <h4>{setupBanners[side].houseName}{armies[side].length>1?' e aliados':''} · {forces[side].spent} de {forces[side].power} de Poder</h4>
      <ul className="got-force-list">
       {forces[side].units.map((u,i)=><li key={i}>
        {OPTIONS.find(o=>o.id===u.typeId)?.label} · {TRAINING_LABEL[u.training]} ({u.cost})
        {u.owner>0?' · '+armyBanner(side,u.owner).houseName:''}</li>)}
      </ul>
     </div>)}
    </div>
    <Button variant="outline" onClick={()=>{applyArmies({attacker:[EMPTY_SLOT],defender:[EMPTY_SLOT]});
     setLocalSaveStatus('Voltou à escaramuça padrão de duas unidades por lado.');}}>
     Voltar à escaramuça padrão</Button>
   </div>}
   <BattleGotGuide phase="preparation" onQuickPreset={()=>{
    setSiegeEnabled(false);setForts([]);setHeroesEnabled(false);
    setAdvanced(false);setWeather('clear');setVisibility('clear');
    setStrictSightline(false);setExtraUnitsPerSide(0);
    setError('');setLocalSaveStatus('Configuração rápida aplicada. Confira tropas e mapa antes de iniciar.');
   }}/>
   <h3 id="got-prep-forces">Preparar confronto conforme a escala do livro</h3>
   <label>Nome da batalha <input value={name} onChange={e=>setName(e.target.value)} maxLength={100}/></label>
   <label>Semente reprodutível <input value={seed} onChange={e=>setSeed(e.target.value)} maxLength={100}/></label>
   <div className="got-config-grid">
    {(['attacker','defender'] as const).map(side=><div key={side}>
     <h4>{SIDE[side]}</h4>
     <label>Guerra do comandante
      <select value={warfare[side]} onChange={e=>setWarfare(v=>({...v,[side]:Number(e.target.value)}))}>
       {[2,3,4,5,6].map(rank=><option key={rank} value={rank}>{rank}</option>)}
      </select>
     </label>
     {Array.from({length:2+extraUnitsPerSide},(_,i)=>i+1).map(n=>{
      const id=side+'-'+n;
      return <label key={id}>Unidade {n}
       <select value={types[id]??'infantry'} onChange={e=>setTypes(v=>({...v,[id]:e.target.value as TypeId}))}>
        {OPTIONS.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}
       </select>
      </label>;
     })}
    </div>)}
   </div>
   <label>Unidades adicionais por lado (tropas-modelo, sem modificar Casas)
    <select value={extraUnitsPerSide}
     onChange={e=>{setExtraUnitsPerSide(Number(e.target.value));setForces(null);setTrainingById({});}}>
     {Array.from({length:13},(_,n)=>n).map(n=><option key={n} value={n}>
      {n===0?'Duas unidades por lado':(2+n)+' unidades por lado · '+(4+2*n)+' totais'}
     </option>)}
    </select>
   </label>
   <h4 id="got-prep-conditions">Condições, heróis e cerco</h4>
   <label>Equipamento especial da vanguarda atacante (somente laboratório)
    <select value={modelFieldEquipment}
     onChange={e=>setModelFieldEquipment(e.target.value as 'none'|WarFieldEquipmentId)}>
     <option value="none">Nenhum equipamento especial</option>
     {Object.values(WAR_FIELD_EQUIPMENT).map(item=>
      <option key={item.id} value={item.id}>{item.label}</option>)}
    </select>
   </label>
   <label>Treinamento das tropas-modelo
    <select value={training} onChange={e=>setTraining(e.target.value as WarUnit['training'])}>
     <option value="green">Verde</option><option value="trained">Treinada</option>
     <option value="veteran">Veterana</option><option value="elite">Elite</option>
    </select>
   </label>
   <div className="got-config-grid">
    <label>Clima
     <select value={weather} onChange={e=>setWeather(e.target.value as WarWeather)}>
      <option value="clear">Tempo aberto</option><option value="light-rain">Chuva leve</option>
      <option value="heavy-rain">Chuva forte</option><option value="light-snow">Neve leve</option>
      <option value="heavy-snow">Neve forte</option>
     </select>
    </label>
    <label>Visibilidade
     <select value={visibility} onChange={e=>setVisibility(e.target.value as WarVisibility)}>
      <option value="clear">Clara</option><option value="dim">Penumbra</option>
      <option value="dark">Escura</option>
     </select>
    </label>
   </div>
   <label className="got-check"><input type="checkbox" checked={manualMitigation}
    onChange={e=>setManualMitigation(e.target.checked)}/>
    Escolha de ferimentos/lesões após ser atingido (laboratório, sem alterar fichas)</label>
   <label className="got-check"><input type="checkbox" checked={heroesEnabled}
    onChange={e=>setHeroesEnabled(e.target.checked)}/>
    Dois heróis-modelo e fases individuais (Passos 6 e 8)</label>
   {heroesEnabled&&<label className="got-check">
    <input type="checkbox" checked={modelMountEnabled}
     onChange={e=>setModelMountEnabled(e.target.checked)}/>
    Disponibilizar cavalos treinados para os heróis-modelo (combate montado)</label>}
   {heroesEnabled&&<div className="got-config-grid">
    <label>Arma de Luta dos heróis-modelo
     <select value={modelMelee} onChange={e=>setModelMelee(e.target.value as WarPersonalWeaponId)}>
      {Object.values(WAR_PERSONAL_WEAPONS).filter(w=>w.family==='melee').map(w=>
       <option key={w.id} value={w.id}>{w.label}</option>)}
     </select>
    </label>
    <label>Arma secundária / escudo Defensivo
     <select value={modelOffhand} onChange={e=>setModelOffhand(e.target.value as 'none'|WarPersonalWeaponId)}>
      <option value="none">Nenhuma</option>
      {Object.values(WAR_PERSONAL_WEAPONS).filter(w=>w.family==='melee'&&
       Boolean(w.offhandDamageBonus||w.defensiveOffhandBonus)).
       map(w=><option key={w.id} value={w.id}>{w.label} ·
        +{w.offhandDamageBonus??0} dano /
        +{w.defensiveOffhandBonus??0} Defesa
       </option>)}
     </select>
    </label>
    <label className="got-check">
     <input type="checkbox" checked={modelOneHandUnavailable}
      onChange={e=>setModelOneHandUnavailable(e.target.checked)}/>
     Uma mão indisponível (−2D com arma de Duas Mãos; incompatível com secundária)
    </label>
    <label>Graduação em Cura (heróis-modelo)
     <input type="number" min={1} max={15} value={modelHealingRank}
      onChange={e=>setModelHealingRank(Math.max(1,Math.min(15,Number(e.target.value))))}/>
    </label>
    <label>Dados bônus de Força (heróis-modelo)
     <input type="number" min={0} max={5} value={modelStrengthBonus}
      onChange={e=>setModelStrengthBonus(Math.max(0,Math.min(5,Number(e.target.value))))}/>
    </label>
    <label>Arma de Pontaria dos heróis-modelo
     <select value={modelRanged} onChange={e=>setModelRanged(e.target.value as WarPersonalWeaponId)}>
      {Object.values(WAR_PERSONAL_WEAPONS).filter(w=>w.family==='ranged').map(w=>
       <option key={w.id} value={w.id}>{w.label}</option>)}
     </select>
    </label>
   </div>}
   <label className="got-check"><input type="checkbox" checked={siegeEnabled}
    onChange={e=>setSiegeEnabled(e.target.checked)}/>
    Preparar arma de cerco do atacante (troca o apoio atacante por engenheiros)</label>
   {siegeEnabled&&<div className="got-config-grid">
    <label>Quantidade de máquinas (até quatro por unidade de engenheiros)
     <select value={siegeCount} onChange={e=>setSiegeCount(Number(e.target.value))}>
      {[1,2,3,4].map(n=><option key={n} value={n}>{n} máquina(s)</option>)}
     </select>
    </label>
    <label>Arma de cerco
     <select value={siegeKind} onChange={e=>{
      const chosen=e.target.value as WarSiegeKind;
      setSiegeKind(chosen);
      if(chosen==='fire-pot')setSiegeAmmo('oil');
    }}>
      {Object.values(WAR_SIEGE_CATALOG).map(row=><option key={row.kind} value={row.kind}>
       {row.label} · alcance {row.rangeMetres} m</option>)}
     </select>
    </label>
    {(siegeKind.startsWith('catapult')||siegeKind==='fire-pot')&&<label>Munição
     <select value={siegeAmmo} onChange={e=>setSiegeAmmo(e.target.value as WarSiegeAmmo)}>
      {siegeKind!=='fire-pot'&&<option value="stone">Pedra</option>}
      <option value="oil">Óleo (ignora VA)</option>
      <option value="wildfire">Fogo selvagem (ignora VA + 2d6 rodadas)</option>
     </select>
    </label>}
   </div>}
   <label className="got-check"><input type="checkbox" checked={advanced}
    onChange={e=>setAdvanced(e.target.checked)}/> Usar formações e ângulo frontal (opcional no livro)</label>
   <label className="got-check"><input type="checkbox" checked={strictSightline}
    onChange={e=>setStrictSightline(e.target.checked)}/>
    Bloquear tiros através de muralhas e montanhas (adaptação digital opcional)
   </label>
   <label>Emboscada de treinamento (primeira unidade escondida)
     <select value={hiddenModelSide}
      onChange={e=>setHiddenModelSide(e.target.value as 'none'|WarSide)}>
      <option value="none">Nenhuma unidade escondida</option>
      <option value="attacker">Atacante · unidade 1</option>
      <option value="defender">Defensor · unidade 1</option>
     </select>
    </label>
    <h4 id="got-prep-map">Mapa quadrado reutilizável</h4>
   <div className="got-config-grid">
    <label>Importar mapa quadrado compartilhado
     <input type="file" accept=".json,application/json"
      aria-label="Importar mapa quadrado GOT" onChange={e=>{
       const file=e.target.files?.[0];e.target.value='';
       if(!file)return;
       if(file.size>100000){setError('Mapa compartilhado excede 100 KB.');return;}
       void file.text().then(json=>{
        const map=parseSharedSquareMap(json);
        setMapSize({width:map.width,height:map.height});
        setTiles(sharedToGotTiles(map));setDeploymentPositions({});
        setMapImportStatus('Mapa importado em quadrados · '+map.width+' × '+map.height);
        setError('');
       }).catch(err=>setError(err instanceof Error?err.message:'Mapa inválido.'));
      }}/>
    </label>
   </div>
   <Button variant="outline" onClick={()=>{
    try{
     if(mapSize.width!==11&&mapSize.width!==15)
      throw new Error('Para compartilhar, selecione 11 × 9 ou 15 × 11 quadrados.');
     const common=sharedFromGotTiles(mapSize.width,
      mapSize.width===11?9:11,tiles,name);
     const blob=new Blob([serializeSharedSquareMap(common)],{type:'application/json'});
     const url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='mapa-cormyr-quadrado.json';a.click();URL.revokeObjectURL(url);
     setMapImportStatus('Mapa quadrado exportado para os três modos.');
     setError('');
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível exportar o mapa.');}
   }}>Exportar mapa para outros modos</Button>
   {mapImportStatus&&<p role="status">{mapImportStatus}</p>}
   <p className="battle-note">O mapa compartilhado transporta terrenos e dimensões,
    não regras. Cobertura e movimentação continuam próprias de cada sistema.
    Terrenos especiais do GOT exigem conversão manual.</p>
   <h4>Terreno e posicionamento inicial</h4>
   <div className="got-config-grid">
    <label>Editar mapa
     <select value={deploymentMode}
      onChange={e=>setDeploymentMode(e.target.value as 'paint'|'deploy')}>
      <option value="paint">Pintar o terreno</option>
      <option value="deploy">Posicionar unidades</option>
     </select>
    </label>
    {deploymentMode==='deploy'&&<label>Tropa selecionada para posicionar
     <select value={activeDeploymentId} disabled={!deploymentChoices.length}
      onChange={e=>setDeploymentSelected(e.target.value)}>
      {deploymentChoices.map(u=><option key={u.id} value={u.id}>
       {u.name} · {SIDE[u.side]}</option>)}
     </select>
    </label>}
   </div>
   {deploymentMode==='deploy'&&<>
    <label className="got-check">
     <input type="checkbox" checked={alternatePlacement} onChange={e=>{
      setAlternatePlacement(e.target.checked);
      setDeploymentPositions({});
      setDeploymentSelected('defender-1');
      setError('');
     }}/>
     Posicionamento alternado (Defensor / Atacante)
    </label>
    {alternatePlacement&&<p className="battle-note" role="status">
     {nextDeploymentSide?
      'Próxima colocação: '+SIDE[nextDeploymentSide]+'. Selecione uma tropa deste lado.':
      'Todas as tropas foram posicionadas. Para alterar a sequência, restaure as posições.'}
     {' '}Ativar ou desativar este modo reinicia apenas as posições manuais.
    </p>}
    <p className="battle-note">Selecione uma tropa e toque no quadrado de destino.
     Não é permitido sobrepor unidades. O tabuleiro usa {mapSize.width} × {mapSize.height} quadrados.</p>
    <Button variant="outline" onClick={()=>{setDeploymentPositions({});setError('');}}>
     Restaurar posições iniciais</Button>
   </>}
   <h4>Terreno do campo</h4>
   <label>Pintar quadrados com
    <select value={terrainPaint} onChange={e=>setTerrainPaint(e.target.value as WarTerrainId)}>
     {Object.keys(WAR_TERRAIN).map(id=><option key={id} value={id}>{id}</option>)}
    </select></label>
   <div className="got-map got-paint" style={{gridTemplateColumns:'repeat('+mapSize.width+',minmax(0,1fr))'}}>
    {Array.from({length:mapSize.width*mapSize.height},(_,i)=>{
     const x=i%mapSize.width,y=Math.floor(i/mapSize.width),terrain=terrainLookup.get(x+':'+y)??'plain';
     const occupant=preparedDeployments.find(u=>{
      const p=deploymentPositions[u.id]??u.position;
      return p.x===x&&p.y===y;
     });
     return <button type="button" key={i} data-terrain={terrain}
      style={!occupant?{backgroundColor:WAR_TERRAIN_COLORS[terrain]}:undefined}
      className={'got-cell'+(terrain!=='plain'?' got-terrain':'')+(occupant?' got-deployed '+occupant.side:'')}
      title={occupant?.name??terrain}
      aria-label={'Quadrado '+x+','+y+' · '+(occupant?.name??terrain)}
      onClick={()=>{
       if(deploymentMode==='paint'){
        setTiles(prev=>[...prev.filter(t=>t.x!==x||t.y!==y),{x,y,terrain:terrainPaint}]);
       }else{
        try{
         if(!activeDeploymentId)throw new Error('Todas as tropas já foram posicionadas.');
         setDeploymentPositions(positionWarLabUnit(extraUnitsPerSide,
          deploymentPositions,activeDeploymentId,{x,y},mapSize.width,mapSize.height));
         setError('');
        }catch(e){setError(e instanceof Error?e.message:'Posição inválida.');}
       }
      }}>
      {occupant?<><span className="got-token-frame">
       {militaryUnitSymbolSrc(types[occupant.id]??'infantry')?
        <img className="got-token-art" src={militaryUnitSymbolSrc(types[occupant.id]??'infantry')}
         alt="" loading="lazy"/>:
        <strong>{occupant.side==='attacker'?'A':'D'}</strong>}
       </span><small>{occupant.id.split('-').at(-1)}</small></>:
       terrain==='plain'?'·':'▥'}
     </button>;
    })}
   </div>
   <BattleSquareLegend showActions={false}/>
   <p className="battle-note">Pinte o terreno antes de iniciar; cada quadrado tem 10 metros. Campos com obstáculos não são automaticamente removidos quando contêm tropas.</p>
   {!playerSandbox&&<BattleGotSourcePicker chosenSlots={officialBySlot} onChoose={(slot,unit)=>
    setOfficialBySlot(current=>{
     const next={...current};
     if(unit)next[slot]=unit;
     else delete next[slot];
     return next;
    })}/>}
   <details className="got-parley-setup">
    <summary>Parlamento antes da batalha (opcional)</summary>
    <label>Proposta diplomática
     <select value={parleyChoice}
      onChange={e=>setParleyChoice(e.target.value as WarParleyChoice)}>
      <option value="none">Sem parlamento</option>
      <option value="truce-proposal">Proposta de trégua</option>
      <option value="surrender-proposal">Proposta de rendição</option>
      <option value="betrayal-report">Ataque durante parlamento (Narrador)</option>
     </select>
    </label>
    <label>Termos resumidos
     <input maxLength={250} value={parleyTerms}
      onChange={e=>setParleyTerms(e.target.value)}
      placeholder="Termos ou observações do Narrador"/>
    </label>
    <p className="battle-note">Este registro fica no histórico da simulação.
     Rendição, trégua e eventual perda de Influência são julgadas pelo Narrador,
     sem alteração automática das Casas.</p>
   </details>
   <Button onClick={start}>Iniciar simulação pelo livro</Button>
   </details>
  </section>:<>
   <section className="got-status got-hud" aria-label="Estado da guerra" aria-live="polite">
    <div className="got-hud-versus">
     {(['attacker','defender'] as const).map(side=><span key={side} className={'got-hud-army '+side+
      (battle.phase==='orders'&&battle.turn===side?' is-turn':'')} style={bannerStyle(banners[side])}>
      <WarBannerTitle banner={banners[side]} detail={battle.units.filter(u=>u.side===side&&
       (u.condition==='organized'||u.condition==='disorganized')).length+' de '+
       battle.units.filter(u=>u.side===side).length+' tropas em combate'}/>
     </span>)}
    </div>
    <h3 className={battle.name===banners.attacker.houseName+' × '+banners.defender.houseName?
     'got-hud-name is-repeated':'got-hud-name'}>{battle.name}</h3>
    <span className="got-hud-chip">
     {battle.phase==='finished'?'Combate encerrado':
      battle.phase==='siege'?'Armas de cerco':
      battle.phase==='heroes-first'||battle.phase==='heroes-second'?'Ações dos heróis':
      <>Rodada <b>{battle.round}</b></>}
    </span>
    <span className={'got-hud-chip got-hud-mode'+(officialMode&&!playerSandbox?' is-official':'')}>
     {officialMode&&!playerSandbox?'Convocação oficial':'Simulação'}</span>
    <span className="got-quick-save">
     {battle.phase!=='finished'&&<Button variant="outline" size="sm" onClick={saveLocalBattle}>Salvar batalha</Button>}
     <Button variant="outline" size="sm" onClick={()=>setBattle(null)}>Nova batalha</Button>
    </span>
   </section>
   <BattleGotPhaseDock phase={battle.phase}
    hasSiege={battle.siege.some(w=>w.health>0)}
    hasHeroes={battle.heroes.some(h=>h.active)}/>
   {battle.heroes.some(h=>!h.squadId)&&
    <section className="battle-surface got-heroes" aria-label="Pontos de Destino dos heróis">
     <h3>Destino do capítulo 5 · simulação local</h3>
     <div className="got-config-grid">
      <label>Personagem importante
       <select value={fateHeroId}
        onChange={e=>setFateHeroId(e.target.value)}>
        <option value="">Selecione um herói</option>
        {battle.heroes.filter(h=>!h.squadId).map(h=>
         <option key={h.id} value={h.id}>{h.name} ·
          {fateAvailable(h)} disponível(is), {h.fateSpent??0} gasto(s),
          {h.fateBurned??0} queimado(s)</option>)}
       </select>
      </label>
      <label>Efeito de Destino
       <select value={fateKind} onChange={e=>setFateKind(e.target.value as WarFateAction['kind'])}>
        <option value="spend-bonus">Gastar · +1B no próximo teste</option>
        <option value="spend-reduce-penalty">Gastar · remover −1D no próximo teste</option>
        <option value="burn-clear-damage">Queimar · restaurar Saúde e ferimentos</option>
        <option value="burn-choose-defeat">Queimar · escolher consequência da derrota</option>
        <option value="burn-avoid-death">Queimar · evitar morte certa, sair da história</option>
       </select>
      </label>
      {fateKind==='burn-choose-defeat'&&
       <label>Consequência
        <select value={fateOutcome}
         onChange={e=>setFateOutcome(e.target.value as typeof fateOutcome)}>
         <option value="unconscious">Inconsciência</option>
         <option value="captured">Captura</option>
         <option value="death">Morte</option>
        </select>
       </label>}
     </div>
     <p className="battle-note">Gastos só retornam após um marco narrativo.
      Pontos queimados não retornam. A simulação não atualiza a ficha oficial.</p>
     <Button onClick={fateDo} disabled={Boolean(battle.pendingPersonalDamage)}>
      Usar Ponto de Destino
     </Button>
     {battle.phase==='finished'&&
      <Button variant="outline" onClick={fateRefill}>
       Simular marco narrativo · devolver apenas os pontos gastos
      </Button>}
    </section>}
   {battle.phase==='finished'&&battle.heroes.some(h=>!h.squadId)&&
    <section className="battle-surface got-heroes" aria-label="Recuperação de personagens">
     <h3>Convalescença · capítulo 9</h3>
     <p className="battle-note">Cada execução representa um dia (ferimento)
      ou uma semana (lesão) já decorridos. Não altera o Hub Temporal.</p>
     <div className="got-config-grid">
      <label>Personagem
       <select value={recoveryHeroId} onChange={e=>setRecoveryHeroId(e.target.value)}>
        <option value="">Selecione um herói</option>
        {battle.heroes.filter(h=>!h.squadId).map(h=>
         <option key={h.id} value={h.id}>{h.name} · {h.wounds??0} ferimento(s),
          {h.injuries??0} lesão(ões)</option>)}
       </select>
      </label>
      <label>Intervalo
       <select value={recoveryInterval}
        onChange={e=>setRecoveryInterval(e.target.value as RecoveryInterval)}>
        <option value="daily-wound">Diário · ferimento</option>
        <option value="weekly-injury">Semanal · lesão</option>
       </select>
      </label>
      <label>Atividade
       <select value={recoveryActivity}
        onChange={e=>setRecoveryActivity(e.target.value as RecoveryActivity)}>
        <option value="rest">Repouso</option>
        <option value="light">Atividade leve</option>
        <option value="strenuous">Atividade cansativa</option>
       </select>
      </label>
      <label className="got-check">
       <input type="checkbox" checked={recoveryHealer}
        onChange={e=>setRecoveryHealer(e.target.checked)}/>
       Curandeiro presente (mínimo 4 horas)
      </label>
      {recoveryHealer&&<label>Graduação em Cura
       <input type="number" min={1} max={15} value={recoveryHealerRank}
        onChange={e=>setRecoveryHealerRank(Number(e.target.value))}/>
      </label>}
     </div>
     <div className="got-config-grid">
      <Button onClick={recoveryDo}>Resolver teste de recuperação</Button>
      <Button variant="outline" onClick={restoreNormalDamage}>
       Restaurar dano comum dos sobreviventes
      </Button>
     </div>
    </section>}
   {battle.pendingPersonalDamage&&
    <section className="battle-surface got-heroes" aria-label="Resolver dano pessoal pendente">
     <h3>Escolha de redução de dano · capítulo 9</h3>
     <p><strong>{battle.heroes.find(h=>h.id===battle.pendingPersonalDamage?.targetHeroId)?.name}</strong>
      {' '}sofrerá {battle.pendingPersonalDamage.damage} pontos de dano de
      {' '}{battle.pendingPersonalDamage.actorName}.</p>
     <p className="battle-note">Ferimento: reduz o dano em Vigor e impõe −1
      a resultados futuros. Lesão: cancela todo o dano deste ataque, mas
      impõe −1D e pode causar morte no limite de Vigor.</p>
     <label>Mitigação
      <select value={mitigationKind}
       onChange={e=>setMitigationKind(e.target.value as PersonalMitigationChoice['kind'])}>
       <option value="none">Não reduzir dano</option>
       <option value="wounds">Aceitar ferimentos</option>
       <option value="injury">Aceitar uma lesão</option>
      </select>
     </label>
     {mitigationKind==='wounds'&&<label>Quantidade de ferimentos
      <input type="number" min={1} max={15} value={mitigationWounds}
       onChange={e=>setMitigationWounds(Number(e.target.value))}/>
     </label>}
     <Button onClick={resolveDamage}>Confirmar decisão de dano</Button>
    </section>}
   {(battle.phase==='heroes-first'||battle.phase==='heroes-second')&&
    <section id="got-personal-actions" className="battle-surface got-heroes" aria-label="Ações individuais dos heróis">
     <h3>{battle.phase==='heroes-first'?'Passo 6 · Primeiras ações dos heróis':
      'Passo 8 · Segundas ações dos heróis'}</h3>
     <p className="battle-note">Cada fase equivale a cinco rodadas de 6 segundos.
      Combate pessoal usa posições de 1 metro, Luta/Pontaria contra Defesa,
      dano por grau de sucesso menos armadura e ações menores/maiores.
      Especialidades, equipamentos oficiais, iniciativa pessoal e ferimentos
      continuam em desenvolvimento; nenhuma baixa altera fichas da Casa.</p>
     <div className="got-config-grid">
      <label>Destacar dez soldados de
       <select value={squadUnitId}
        onChange={e=>setSquadUnitId(e.target.value)}>
        <option value="">Escolha uma unidade</option>
        {battle.units.filter(u=>u.condition==='organized'||u.condition==='disorganized')
         .map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
       </select>
      </label>
      <Button variant="outline" onClick={squadDeploy}
       disabled={Boolean(battle.personalInitiative?.phase===battle.phase)}>
       Destacar esquadrão de 10 (cap. 10)
      </Button>
     </div>
     {(battle.squads?.length??0)>0&&<p className="battle-note">
      Esquadrões: {battle.squads?.map(s=>s.id+' · '+
       s.memberIds.filter(id=>battle.heroes.find(h=>h.id===id&&!h.active)).length+
       '/10 derrotados'+(s.casualtyRecorded?' · 1 Saúde consolidada':'')).join(' | ')}
     </p>}
     <div className="got-config-grid">
      <label>Herói
       <select value={heroId||battle.heroes[0]?.id||''}
        onChange={e=>{setHeroId(e.target.value);
         const h=battle.heroes.find(row=>row.id===e.target.value);
         if(h)setHeroMetres(h.personalPosition??{
          x:h.position.x*10+5,y:h.position.y*10+5});
        }}>
        {battle.heroes.map(h=><option key={h.id} value={h.id}>
         {h.name} · Saúde {h.health}/{h.maxHealth} · {h.usedActions}/5 rodadas
        </option>)}
       </select>
      </label>
      <label>Ação
       <select value={heroAction} onChange={e=>setHeroAction(e.target.value as WarHeroAction['kind']|'personal-attack-unit')}>
        <option value="join">Entrar em unidade</option>
        {battle.phase==='heroes-second'&&<option value="leave">Sair de unidade</option>}
        <option value="rally">Reorganizar tropa</option>
        <option value="revive">Reanimar tropa</option>
        <option value="abdicate">Abdicar do comando</option>
        <option value="assume">Assumir comando vago</option>
        <option value="personal-attack">Combate pessoal · atacar (menor)</option>
        <option value="personal-aim">Combate pessoal · mirar (+1B, menor)</option>
        <option value="personal-split-attack">Ataque Dividido · vários alvos (maior)</option>
        <option value="personal-dual-attack">Ataque com Duas Armas · secundária aumenta dano (maior)</option>
        <option value="personal-combined-attack">Ataque Combinado · dividido + Mão Inábil (maior)</option>
        <option value="personal-pin-grapple">Imobilizar · agarrado em chão (maior)</option>
        <option value="personal-escape-pin">Imobilizado · escapar (maior)</option>
        <option value="personal-pin-impale">Empalar · prender ao cenário (maior)</option>
        <option value="personal-heal-remove-impale">Cura · aliado remove arma empalada (maior)</option>
        <option value="personal-escape-grapple">Agarrar · escapar (menor)</option>
        <option value="personal-release-grapple">Agarrar · soltar (livre)</option>
        <option value="personal-escape-entangle">Enredar · escapar (maior)</option>
        <option value="personal-release-impale">Empalar · puxar arma do alvo (menor)</option>
        <option value="personal-remove-impale">Empalar · remover arma do corpo (maior)</option>
        <option value="personal-cautious-attack">Ataque Cauteloso (−1D; Defesa +3, menor)</option>
        <option value="personal-reckless-attack">Ataque Imprudente (+1D Luta; Defesa −5, maior)</option>
        <option value="personal-charge">Combate pessoal · carga (maior)</option>
        <option value="personal-attack-unit">Herói atacar unidade inteira · Defesa +20</option>
        <option value="personal-move">Combate pessoal · mover (menor)</option>
        <option value="personal-dodge">Combate pessoal · esquiva (maior)</option>
        <option value="personal-counterattack">Combate pessoal · contra-ataque preparado (maior)</option>
        <option value="personal-reload">Combate pessoal · recarregar arma</option>
        <option value="personal-attack-mount">Combate pessoal · atacar montaria inimiga</option>
        <option value="personal-trample">Montaria · atropelar em linha reta (maior)</option>
        <option value="personal-free-mount">Montaria · libertar-se do cavalo caído (maior)</option>
        <option value="personal-stand">Combate pessoal · levantar-se após queda</option>
        <option value="personal-mount">Montaria · montar (menor)</option>
        <option value="personal-dismount">Montaria · desmontar (menor)</option>
        <option value="personal-control-mount">Montaria · controlar (menor ou maior)</option>
        <option value="personal-recover">Combate pessoal · recuperar o fôlego (maior)</option>
        <option value="personal-pass">Combate pessoal · passar (maior)</option>
        <option value="personal-end-turn">Combate pessoal · encerrar turno</option>
        <option value="personal-surrender">Combate pessoal · render-se (maior)</option>
       </select>
      </label>
      {['personal-attack','personal-charge','personal-attack-mount',
       'personal-cautious-attack','personal-reckless-attack','personal-split-attack',
       'personal-dual-attack','personal-combined-attack'].includes(heroAction)&&
       <label>{heroAction==='personal-attack-mount'?'Cavaleiro da montaria adversária':'Herói adversário'}
        <select value={heroTargetId||battle.heroes.find(h=>h.side!==
         (battle.heroes.find(x=>x.id===heroId)??battle.heroes[0])?.side&&h.active)?.id||''}
         onChange={e=>setHeroTargetId(e.target.value)}>
         {battle.heroes.filter(h=>h.side!==
          (battle.heroes.find(x=>x.id===heroId)??battle.heroes[0])?.side&&h.active&&
          (heroAction!=='personal-attack-mount'||Boolean(h.mount&&h.mount.health>0)))
          .map(h=><option key={h.id} value={h.id}>{h.name}
           {heroAction==='personal-attack-mount'?' · '+h.mount?.name:''}</option>)}
        </select>
       </label>}
      {['personal-split-attack','personal-combined-attack'].includes(heroAction)&&<>
       <label>Segundo alvo distinto
        <select value={splitSecondTargetId}
         onChange={e=>setSplitSecondTargetId(e.target.value)}>
         <option value="">Selecione outro inimigo</option>
         {battle.heroes.filter(h=>h.active&&!h.unitId&&h.side!==
          (battle.heroes.find(x=>x.id===heroId)??battle.heroes[0])?.side&&
          h.id!==heroTargetId).map(h=><option key={h.id} value={h.id}>
           {h.name}</option>)}
        </select>
       </label>
       <label>Dados Luta do primeiro alvo (restante para o segundo)
        <input type="number" min={1}
         max={Math.max(1,(battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.fighting??3)-1}
         value={splitFirstRank}
         onChange={e=>setSplitFirstRank(Number(e.target.value))}/>
       </label>
       <label>Dados bônus do primeiro alvo
        <input type="number" min={0} value={splitFirstBonus}
         onChange={e=>setSplitFirstBonus(Number(e.target.value))}/>
       </label>
       <label>Dados bônus do segundo alvo
        <input type="number" min={0} value={splitSecondBonus}
         onChange={e=>setSplitSecondBonus(Number(e.target.value))}/>
       </label>
      </>}
      {heroAction==='personal-heal-remove-impale'&&<label>Aliado empalado
       <select value={healTargetId} onChange={e=>setHealTargetId(e.target.value)}>
        <option value="">Selecione o aliado</option>
        {battle.heroes.filter(h=>h.active&&h.impaledBy&&h.id!==heroId&&
         h.side===(battle.heroes.find(x=>x.id===heroId)??battle.heroes[0])?.side)
         .map(h=><option value={h.id} key={h.id}>{h.name}</option>)}
       </select>
      </label>}
      {heroAction==='personal-attack-unit'&&<label>Unidade adversária
       <select value={heroTargetUnitId}
        onChange={e=>setHeroTargetUnitId(e.target.value)}>
        <option value="">Escolha uma unidade</option>
        {battle.units.filter(u=>u.side!==
         (battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.side&&
          !['destroyed','surrendered','escaped'].includes(u.condition)).map(u=>
         <option key={u.id} value={u.id}>{u.name}</option>)}
       </select>
      </label>}
      {['personal-attack','personal-cautious-attack','personal-charge'].includes(heroAction)&&
       !heroRanged&&(battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.meleeWeapon?.grapple&&
       <label className="got-check"><input type="checkbox"
        checked={heroTryGrapple} onChange={e=>setHeroTryGrapple(e.target.checked)}/>
        Agarrar ao acertar (Luta vs Atletismo passivo)
       </label>}
      {heroAction==='personal-counterattack'&&
       <label className="got-check"><input type="checkbox" checked={counterAgainstCharge}
        onChange={e=>setCounterAgainstCharge(e.target.checked)}/>
        Preparar contra carga (arma de Luta, +2 dano básico quando o ataque for uma carga)
       </label>}
      {['personal-attack','personal-attack-unit','personal-counterattack',
       'personal-attack-mount','personal-cautious-attack'].includes(heroAction)&&<label className="got-check">
       <input type="checkbox" checked={heroRanged} onChange={e=>setHeroRanged(e.target.checked)}/>
       Atacar usando Pontaria (distâncias pessoais em metros)</label>}
      {['personal-attack','personal-cautious-attack',
       'personal-reckless-attack','personal-charge','personal-attack-unit'].includes(heroAction)&&
       (!heroRanged||['personal-reckless-attack','personal-charge'].includes(heroAction))&&
       (battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.meleeWeapon?.adaptable&&
       <label className="got-check"><input type="checkbox" checked={heroGripTwoHands}
        onChange={e=>setHeroGripTwoHands(e.target.checked)}/>
        Adaptável · usar as duas mãos (+1 dano básico)
       </label>}
      {['personal-attack','personal-cautious-attack',
       'personal-reckless-attack','personal-charge','personal-attack-unit'].includes(heroAction)&&
       (heroRanged&&!['personal-charge','personal-reckless-attack'].includes(heroAction)?
        (battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.rangedWeapon?.powerful:
        (battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.meleeWeapon?.powerful)&&
       <label>Dados bônus investidos em Força (Poderosa)
        <input type="number" min={0}
         max={(battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.strengthBonusDice??0}
         value={heroPowerBonus}
         onChange={e=>setHeroPowerBonus(Math.max(0,Math.min(
          (battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.strengthBonusDice??0,
          Number(e.target.value))))}/>
       </label>}
      {['personal-attack','personal-cautious-attack',
       'personal-reckless-attack','personal-charge'].includes(heroAction)&&
       (!heroRanged||['personal-reckless-attack','personal-charge'].includes(heroAction))&&
       (battle.heroes.find(h=>h.id===heroId)??battle.heroes[0])?.meleeWeapon?.stunning&&
       <label className="got-check"><input type="checkbox" checked={heroStunHit}
        onChange={e=>setHeroStunHit(e.target.checked)}/>
        Atordoante · sacrificar 1 grau de sucesso para bloquear a próxima ação maior
       </label>}
      {['personal-move','personal-trample','personal-control-mount'].includes(heroAction)&&<>
       <label>X em metros (quadrados de 1 m)
        <input type="number" min={0} max={battle.width*10-1} value={heroMetres.x}
         onChange={e=>setHeroMetres(v=>({...v,x:Number(e.target.value)}))}/></label>
       <label>Y em metros
        <input type="number" min={0} max={battle.height*10-1} value={heroMetres.y}
         onChange={e=>setHeroMetres(v=>({...v,y:Number(e.target.value)}))}/></label>
      </>}
      {['personal-free-mount','personal-escape-entangle'].includes(heroAction)&&<label>Habilidade para se libertar
       <select value={mountEscapeSkill}
        onChange={e=>setMountEscapeSkill(e.target.value as 'athletics'|'agility')}>
        <option value="athletics">Atletismo</option>
        <option value="agility">Agilidade</option>
       </select>
      </label>}
      {heroAction==='join'&&<p className="battle-note" role="status">
       {selectedHero?.role!=='hero'?
        'Comandante ativo não pode entrar em uma unidade. Primeiro, use Abdicar do comando, se houver sucessor.' :
        'Entrar na unidade encerra as ações individuais nesta fase. A unidade recebe −3 em Disciplina e +1D em Luta/Pontaria.'}
      </p>}
      {['join','rally','revive'].includes(heroAction)&&<label>Unidade aliada
       <select value={heroUnitId} onChange={e=>setHeroUnitId(e.target.value)}>
        <option value="">Escolha uma unidade</option>
        {battle.units.filter(u=>u.side===(battle.heroes.find(h=>h.id===heroId)??
         battle.heroes[0])?.side).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
       </select>
      </label>}
     </div>
     {battle.personalInitiative?.phase===battle.phase&&
      <p role="status">Iniciativa pessoal · rodada {Math.min(5,battle.personalInitiative.roundIndex+1)}/5 ·
       {personalTurnHeroId(battle)?' Vez de '+battle.heroes.find(h=>h.id===personalTurnHeroId(battle))?.name:
        ' ações da janela concluídas'}
      </p>}
     <p className="battle-note">Montarias e armas: {battle.heroes.filter(h=>!h.squadId).map(h=>
       h.name+': '+(h.mounted?'montado em '+h.mount?.name:
        h.mount?.health===0?'cavalo morto':h.mount?'cavalo disponível':'a pé')+
       (h.mount?' · cavalo '+h.mount.health+'/'+h.mount.maxHealth+' Saúde':'')+
       (h.pinnedByMount?' · PRESO sob montaria':'')+
       (h.prone?' · caído':'')+
       (h.rangedWeapon?.reload?' · '+(h.rangedLoaded===false?'recarregar':'arma carregada'):'')+
       (h.counterattackReady?' · contra-ataque preparado':'')+
       (h.stunnedNextTurn?' · ATORDOADO':'')+
       (h.meleeWeaponBroken?' · ARMA DE LUTA QUEBRADA':'')+
       (h.grabbedBy?' · AGARRADO':'')+
       (h.grapplingTargetId?' · AGARRANDO':'')+
       (h.entangledBy?' · ENREDADO':'')+
       (h.impaledBy?' · EMPALADO':'')+
       (h.impalingTargetId?' · EMPALANDO':'')+
       (h.meleeWeaponDisarmed?' · DESARMADO':'')+
       (h.pinnedByHero?' · IMOBILIZADO':'')+
       (h.pinningTargetId?' · MANTÉM IMOBILIZAÇÃO':'')+
       (h.impalePinnedBy?' · PRESO POR EMPALAR':'')+
       (h.offhandWeapon?' · secundária '+h.offhandWeapon.label+
        (h.offhandDefenseSuppressed?' (Defesa suspensa)':' (Defesa ativa)'):'')).join(' | ')}</p>
     <p className="battle-note">Posições individuais: {battle.heroes.map(h=>
      h.name+' ('+(h.personalPosition?.x??h.position.x*10+5)+','+
      (h.personalPosition?.y??h.position.y*10+5)+' m; '+
      h.usedActions+'/5 rodadas; '+(h.minorActionsUsed??0)+'/2 menores)').join(' · ')}</p>
     <div className="got-config-grid">
      <Button variant="outline" onClick={heroInitiative}
       disabled={Boolean(battle.personalInitiative?.phase===battle.phase)}>
       Rolar iniciativa pessoal (Agilidade + Rapidez)
      </Button>
      {battle.personalInitiative?.phase===battle.phase&&
       <Button variant="outline" onClick={heroDelay}
        disabled={Boolean(battle.pendingPersonalDamage)||!personalTurnHeroId(battle)}>
        Atrasar turno pessoal
       </Button>}
      <Button onClick={heroDo} disabled={Boolean(battle.pendingPersonalDamage)||
       (heroAction==='join'&&selectedHero?.role!=='hero')}>Executar ação individual</Button>
      <Button variant="outline" onClick={heroFinish} disabled={Boolean(battle.pendingPersonalDamage)}>Concluir cinco rodadas · avançar</Button>
     </div>
    </section>}
   {battle.phase==='finished'&&<section id="got-after-action" className="battle-surface got-after" aria-label="Prévia de sobreviventes">
    <div className={'got-result-card'+(battle.winner?'':' is-draw')}
     style={bannerStyle(banners[battle.winner??'attacker'])}>
     {battle.winner&&<WarFlag banner={banners[battle.winner]} size="lg"/>}
     <div>
      <span>{battle.winner?'Vitória de':'Confronto'}</span>
      <strong>{battle.winner?banners[battle.winner].houseName:'sem vencedor'}</strong>
      <small>Rodada {battle.round}{aftermath?' · Glória '+aftermath.glory.attacker+' a '+
       aftermath.glory.defender:''}</small>
     </div>
    </div>
    {aftermath&&<div className="got-result-armies">
     {(['attacker','defender'] as const).map(side=><div key={side} style={bannerStyle(banners[side])}>
      <h4><WarBannerTitle banner={banners[side]} detail={SIDE[side]}/></h4>
      <ul><li className="got-result-head" aria-hidden="true">
       <span>Tropa</span><small>No campo</small><b>Depois da batalha</b></li>
       {aftermath.survivors.filter(row=>row.side===side).map(row=>
       <li key={row.unitId} data-fate={row.proposedTraining==='destroyed'?'lost':
        row.proposedTraining===row.training?'same':'changed'}>
        <span>{row.unitName}</span>
        <small>{SURVIVOR_LABEL[row.condition]}</small>
        <b>{row.proposedTraining==='destroyed'?'Perdida':
         row.proposedTraining===row.training?TRAINING_LABEL[row.training]:
         TRAINING_LABEL[row.training]+' → '+TRAINING_LABEL[row.proposedTraining]}</b>
       </li>)}</ul>
     </div>)}
    </div>}
    {!playerSandbox&&aftermath&&(officialMode?
     <Suspense fallback={<p role="status">Carregando convocação…</p>}>
      <BattleGotConvocation battle={battle} aftermath={aftermath}/>
     </Suspense>:
     battle.units.some(u=>u.source.kind==='house-readonly')&&<div className="got-convocation">
      <h4>Esta batalha foi uma simulação</h4>
      <p>Nenhuma ficha foi alterada. Se este confronto valeu para a campanha, você pode
       convertê-lo em convocação oficial e lançar o resultado nas fichas das Casas.</p>
      <Button variant="outline" onClick={()=>setOfficialMode(true)}>
       Tratar como convocação oficial</Button>
     </div>)}
    <details className="got-advanced-panel got-result-more">
    <summary>Detalhes da Tabela 10-6, Glória e consequências</summary>
    <h3>Resultado pós-batalha · somente projeção</h3>
    <p className="battle-note">A tabela de sobreviventes é calculada com dados auditáveis. Nenhuma perda,
     glória ou mudança de treinamento é aplicada às fichas oficiais das Casas.</p>
    <BattleOutcomeSummary
     title={battle.winner?'Vitória do '+SIDE[battle.winner]:'Confronto sem vencedor'}
     round={battle.round}
     losses={aftermath?[
      {label:'Atacante',count:aftermath.summary.attacker.destroyedInBattle,
       unit:'unidades destruídas'},
      {label:'Defensor',count:aftermath.summary.defender.destroyedInBattle,
       unit:'unidades destruídas'},
     ]:[]}/>
    <Button variant="outline" onClick={exportCampaignReview}
     disabled={!aftermath||!projectedResources}>
     Exportar relatório para revisão da campanha
    </Button>
    <p className="battle-note">Exportação local em JSON: requer avaliação e aprovação
     explícita do Narrador antes de qualquer transcrição nas Casas. Não aplica
     automaticamente Glória, sobreviventes ou mudanças econômicas.</p>
    {aftermath&&<div className="got-after-summary">
     {(['attacker','defender'] as const).map(side=><div className="got-unit" key={side}>
      <strong>{SIDE[side]} · balanço militar</strong>
      <span>Início: {aftermath.summary[side].originalUnits} · Organizadas: {aftermath.summary[side].organized}
       · Desorganizadas: {aftermath.summary[side].disorganized}</span>
      <span>Debandadas/retiradas: {aftermath.summary[side].routedOrEscaped}
       · Rendidas: {aftermath.summary[side].surrendered}
       · Destruídas: {aftermath.summary[side].destroyedInBattle}</span>
      <span>Proposta: {aftermath.summary[side].proposedDestroyed} destruições ·
       {aftermath.summary[side].trainingAdvanced} melhorias ·
       {aftermath.summary[side].trainingReduced} reduções</span>
      <span>Glória: {aftermath.gloryBreakdown[side].victory} vitória +
       {aftermath.gloryBreakdown[side].outnumberedBonus} desvantagem numérica +
       {aftermath.gloryBreakdown[side].defeatConsolation} consolação =
       {aftermath.glory[side]}</span>
     </div>)}
    </div>}
    <fieldset className="got-after-modifiers">
     <legend>Mestre de Armas · bônus condicional na Tabela 10-6</legend>
     <p className="battle-note">Ative +1 apenas se a Casa tiver a posse correspondente.
      Esta escolha vale somente para o relatório da simulação.</p>
     {(['attacker','defender'] as const).map(side=><label className="got-check" key={side}>
      <input type="checkbox" checked={masterOfArmsSides[side]}
       onChange={e=>setMasterOfArmsSides(prev=>({...prev,[side]:e.target.checked}))}/>
      Mestre de Armas confirmado: {SIDE[side]} (+1)
     </label>)}
    </fieldset>
    <label>Filtrar resultados das tropas
     <select value={aftermathSide}
      onChange={e=>setAftermathSide(e.target.value as 'all'|WarSide)}>
      <option value="all">Ambos os exércitos</option>
      <option value="attacker">Atacante</option>
      <option value="defender">Defensor</option>
     </select>
    </label>
    <div className="got-roster">
     {(aftermath?.survivors??[]).filter(row=>aftermathSide==='all'||row.side===aftermathSide).map(row=><div className="got-unit" key={row.unitId}>
      <strong>{row.unitName}</strong><span>Condição: {SURVIVOR_LABEL[row.condition]} · 1d6 = {row.die}
       · resultado ajustado {row.adjusted}</span>
      <span>Cálculo: d6 {row.die} + Mestre de Armas {row.masterOfArmsBonus}
       − Desorganizações adicionais {row.disorganizationPenalty} =
       {row.adjusted} (limitado a 0–6)</span>
      <span>Treinamento: {row.steps==='destroyed'?'proposta de destruição':
       row.steps===0?'inalterado':row.steps>0?'+'+row.steps+' graduação(ões)':
       row.steps+' graduação(ões)'}</span>
      <span>Proposta: {TRAINING_LABEL[row.training]} → {row.proposedTraining==='destroyed'?
       'Destruída':TRAINING_LABEL[row.proposedTraining]} · decisão pendente do Narrador
       {row.extraRanksAfterElite>0?' · '+row.extraRanksAfterElite+' graduação(ões) extras após Elite':''}</span>
     </div>)}
    </div>
    <h4>Recursos e domínio · proposta do passo 11</h4>
    {Boolean(battle.scorchedPreview?.length)&&<div className="got-roster">
     <h4>Terra Arrasada · proprietário dos domínios</h4>
     <p className="battle-note">Sem dono declarado, perdas de recursos não são atribuídas.</p>
     {[...new Set((battle.scorchedPreview??[]).map(row=>row.domainId))].map(domain=>
      <label key={domain}>{domain}
       <select value={resourceScenario.scorchedDomainOwners?.[domain]??''}
        onChange={e=>setResourceScenario(s=>{
         const owners={...s.scorchedDomainOwners};
         if(!e.target.value)delete owners[domain];
         else owners[domain]=e.target.value as WarSide;
         return {...s,scorchedDomainOwners:owners};
        })}>
        <option value="">Atribuição pendente</option>
        <option value="attacker">Atacante</option>
        <option value="defender">Defensor</option>
       </select>
      </label>)}
    </div>}
    <p className="battle-note">Aproximação digital das consequências do livro.
     Não altera saldos, posses ou a situação oficial de nenhuma Casa.</p>
    <div className="got-config-grid">
     <label className="got-check"><input type="checkbox"
      checked={resourceScenario.occupiedDomain}
      onChange={e=>setResourceScenario(s=>({...s,occupiedDomain:e.target.checked}))}/>
      O vencedor ocupou um domínio do derrotado
     </label>
     {resourceScenario.occupiedDomain&&<>
      <label className="got-check"><input type="checkbox"
       checked={resourceScenario.garrisonHeldForThreeMonths}
       onChange={e=>setResourceScenario(s=>({...s,
        garrisonHeldForThreeMonths:e.target.checked}))}/>
       A guarnição manteve o domínio por três meses
      </label>
      <label className="got-check"><input type="checkbox"
       checked={resourceScenario.domainHasCommunityOrFort}
       onChange={e=>setResourceScenario(s=>({...s,
        domainHasCommunityOrFort:e.target.checked}))}/>
       O domínio contém comunidade ou fortaleza
      </label>
      <label>Investimento em Terras transferido
       <input type="number" min={0} max={10000}
        value={resourceScenario.capturedLandValue}
        onChange={e=>setResourceScenario(s=>({...s,
         capturedLandValue:Math.max(0,Math.trunc(Number(e.target.value)||0))}))}/>
      </label>
      <label>Defesa da fortaleza sobrevivente
       <input type="number" min={0} max={10000}
        value={resourceScenario.survivingFortDefenseValue}
        onChange={e=>setResourceScenario(s=>({...s,
         survivingFortDefenseValue:Math.max(0,Math.trunc(Number(e.target.value)||0))}))}/>
      </label>
      <label>Investimentos em Riqueza transferidos
       <input type="number" min={0} max={10000}
        value={resourceScenario.transferredWealthInvestments}
        onChange={e=>setResourceScenario(s=>({...s,
         transferredWealthInvestments:Math.max(0,Math.trunc(Number(e.target.value)||0))}))}/>
      </label>
     </>}
    </div>
    {projectedResources&&<div className="got-roster">
     {(['attacker','defender'] as const).map(side=>{
      const delta=projectedResources[side];
      return <div className="got-unit" key={side}>
       <strong>{SIDE[side]} · variação proposta</strong>
       <span>Lei {delta.law>=0?'+':''}{delta.law} ·
        População {delta.population>=0?'+':''}{delta.population}</span>
       <span>Riqueza {delta.wealth>=0?'+':''}{delta.wealth} ·
        Terras {delta.land>=0?'+':''}{delta.land} ·
        Defesa {delta.defense>=0?'+':''}{delta.defense}</span>
      </div>;
     })}
     <p>Prisioneiros: {projectedResources.captured.length?
      projectedResources.captured.map(h=>h.name+' (Status '+h.status+
       ', resgate proposto '+h.ransomWealth+' Riqueza)').join(' · '):
      'nenhum registrado'}.</p>
     <p className="battle-note">{projectedResources.notes.join(' ')}</p>
     <div className="got-unit">
      <strong>Ocupação · {projectedResources.occupationReview.status==='secured'?
       'três meses informados':'não consolidada'}</strong>
      <span>Terras {projectedResources.occupationReview.land} ·
       Defesa {projectedResources.occupationReview.defense} ·
       Riqueza investida {projectedResources.occupationReview.wealth}</span>
      <span>Proposta pendente de autorização do Narrador; nenhum valor lançado.</span>
     </div>
     <details className="got-resource-rolls">
      <summary>Auditoria dos dados de consequências ({projectedResources.rollLedger.length})</summary>
      {projectedResources.rollLedger.map(roll=><p key={roll.reason}>
       {roll.reason}: [{roll.dice.join(', ')}] = {roll.total}</p>)}
     </details>
     {projectedResources.approvalItems.length>0&&<div className="got-review-tasks">
      <strong>Decisões pendentes do Narrador</strong>
      <ul>{projectedResources.approvalItems.map((item,i)=><li key={i}>{item}</li>)}</ul>
     </div>}
     {projectedResources.provisionalOccupationTransfer?
      <p role="status" className="got-review-alert">Ocupação não consolidada: Terras e Defesa condicionais.</p>:null}
     {projectedResources.unresolvedScorchedDomains.length>0?
      <p role="status" className="got-review-alert">Terra Arrasada sem proprietário:
       {projectedResources.unresolvedScorchedDomains.join(', ')}.</p>:null}
    </div>}
    </details>
   </section>}
   <div className={'got-columns'+(mapExpanded?' got-wide':'')}>
    <div className="got-main-column">
    <section className="battle-surface got-map-panel" aria-label="Mapa em quadrados">
     <div className="got-map-header">
      <p className="battle-note">{battle.weather!=='clear'||battle.visibility!=='clear'||battle.advancedFormations?
       'Clima: '+WEATHER_LABEL[battle.weather]+' · Visibilidade: '+VISIBILITY_LABEL[battle.visibility]+
       (battle.advancedFormations?' · Formações e ângulo frontal ativos':''):'Cada quadrado tem 10 metros.'}</p>
      <Button variant="outline" size="sm" onClick={()=>setMapExpanded(x=>!x)}>
       {mapExpanded?'Restaurar painel lado a lado':'Ampliar o mapa de batalha'}
      </Button>
     </div>
     <BattleGotBoard battle={battle} banners={unitBanners} terrainColors={WAR_TERRAIN_COLORS}
       shotRange={ordering&&!aiTurn&&chosenUnit&&chosenUnit.range!=='none'&&(smart||quick?.ranged)?
        {from:chosenUnit.position,cells:chosenUnit.range==='long'?20:2}:null}
       selectedId={ordering&&!aiTurn?chosenUnit?.id??null:null}
       targetId={targetOptions.has(target)?target:null}
       destination={confirmFirst||pathSquares.size>0?coord:{x:-1,y:-1}}
       routeKeys={pathSquares} reachable={reachableKeys}
       targets={targetOptions} needs={ordering&&!aiTurn?quick?.needs??(smart?'smart':null):null}
       lastAction={lastAction} conditionNames={CONDITION} onCell={selectMapCell}/>
     <details className="got-advanced-panel got-map-more">
      <summary>Legenda e terreno</summary>
      <BattleSquareLegend/>
      {inspectedTile&&inspectedEffect&&<>
      <div className="got-map-inspector" aria-live="polite">
      <strong>Quadrado {coord.x},{coord.y} · {inspectedTile.terrain}</strong>
      <span>Redução de Movimento do terreno: {movementSlow(inspectedTile,battle.visibility,battle.weather)*10} m por ordem
       · Cobertura ao Defender: +{terrainCoverBonus(inspectedTile,true,true)} Defesa
       · {inspectedEffect.blocked?'Obstáculo terrestre (navios podem navegar por água)':'Terreno transitável'}</span>
      <span>Clima/visibilidade: penalidade de {visibilityPenalty(battle.visibility,battle.weather,true)} dado(s) para Pontaria
       · ajuste no resultado: {weatherAttackModifier(battle.weather)}</span>
      {legalKind==='move'&&movePreview&&<span className={movePreview.legal?'got-legal':'got-illegal'}>
       {movePreview.legal?'Rota disponível: '+movePreview.distanceMetres+
        ' m percorridos, '+movePreview.costMetres+' / '+movePreview.budgetMetres+
        ' m de orçamento':'Destino indisponível: '+movePreview.reason}
      </span>}
      </div>
      </>}
     </details>
    </section>
    <section className="battle-surface" aria-label="Exércitos em campo">
     <div className="got-army">
      {(['attacker','defender'] as const).map(side=><section key={side} style={bannerStyle(banners[side])}>
       <h4 className={side}>
        <WarBannerTitle banner={banners[side]} detail={SIDE[side]}/></h4>
       {battle.units.filter(u=>u.side===side).map(u=>{
        const out=['destroyed','escaped','surrendered'].includes(u.condition);
        const ratio=u.maxHealth?u.health/u.maxHealth:0;
        return <button type="button" key={u.id} disabled={out}
         style={unitBanners[u.id]?bannerStyle(unitBanners[u.id]!):undefined}
         className={'got-army-unit'+(out?' is-out':'')}
         onClick={()=>selectMapCell(u.position.x,u.position.y)}>
         <MilitaryUnitSymbol typeId={u.typeId} size="small"/>
         <span><strong>{u.name}</strong>
          <small>{CONDITION[u.condition]} · Saúde {u.health}/{u.maxHealth}</small></span>
         <span className="got-army-bar"><i style={{width:Math.round(ratio*100)+'%'}}
          data-level={ratio>0.6?'high':ratio>0.3?'mid':'low'}/></span>
        </button>;
       })}
      </section>)}
     </div>
    </section>
    </div>
    <div className="got-side-column">
    {battle.phase==='orders'&&<div id="got-battle-orders">
     <BattleGotCommandBar battle={battle} banners={banners} commander={commander??null}
      ordersLeft={commander?battle.ordersRemaining[commander.id]??0:0}
      unit={chosenUnit} orders={quickOrders} activeOrderId={quick?quickId:''}
      commandOdds={commandPreview?.odds??null}
      commandDifficulty={commandPreview?.difficulty??null}
      target={targetOptions.get(target)??null}
      targetUnit={targetOptions.has(target)?battle.units.find(u=>u.id===target)??null:null}
      pendingLabel={confirmFirst?(quick?.needs==='none'?quick.label:pendingCommand?.label??null):null}
      canConfirm={Boolean(quick?.needs==='none'||pendingCommand)}
      confirmFirst={confirmFirst} aiSide={aiSide} aiThinking={Boolean(aiDecision)}
      result={commandResult} roundReady={roundReady}
      smartMoves={smart?reachableKeys.size:0} smartTargets={smart?smartAttacks.size:0}
      canAutoResolve={!battle.heroes.some(h=>h.active)&&!battle.pendingPersonalDamage}
      onPickOrder={pickQuickOrder} onConfirm={()=>issueQuick()}
      onCancel={()=>{setQuickId('');setTarget('');setError('');}}
      onEndRound={()=>{setQuickId('');setCommandResult(null);setLastAction(null);endRound();}}
      onToggleConfirm={setConfirmFirst} onAiSide={setAiSide} onAutoResolve={resolveToEnd}/>
     {error&&<p role="alert" className="got-error">{error}</p>}
    </div>}
    <section id={battle.phase==='orders'?'got-order-form':'got-battle-orders'}
     className="battle-surface got-order-panel" aria-label="Dar ordem de guerra">
     <h3>{battle.phase==='orders'?'Ordens avançadas e fichas':'Comando e Disciplina'}</h3>
     {battle.phase==='siege'&&<div className="got-order-fields">
      <p>Passo 5 · Armas de cerco. Uma ordem dispara até Guerra máquinas;
       cada unidade de engenheiros opera até quatro. A arma precisa pular a rodada seguinte
       para recarregar.</p>
      {battle.siege.filter(w=>w.side===battle.turn&&w.health>0).map(w=>
       <label className="got-check" key={w.id}>
        <input type="checkbox" checked={selectedSiegeIds.includes(w.id)}
         onChange={e=>setSelectedSiegeIds(current=>e.target.checked?
          [...current,w.id]:current.filter(id=>id!==w.id))}/>
        <span><strong>{w.name} · {w.id}</strong> · munição {w.ammo}
         · alcance {WAR_SIEGE_CATALOG[w.kind].rangeMetres} m
         {warSiegeReloadRemaining(w,battle.round)>0?
          ' · recarregando por '+warSiegeReloadRemaining(w,battle.round)+' rodada(s)':
          ' · pronta para disparar'}</span>
       </label>)}
      <p className="battle-note">Selecione até Guerra máquinas para uma salva.
       Sem seleção, dispara a primeira disponível. Todas as máquinas escolhidas
       consomem recarga mesmo que o alvo seja neutralizado.</p>
      <details className="got-siege-inspector" open>
       <summary>Diagnóstico de cerco · {siegeReadiness.filter(w=>w.available).length}
        /{siegeReadiness.length} máquinas prontas para o alvo</summary>
       <p className="battle-note">Leitura preventiva: não consome ordem ou recarga.
        O motor verifica novamente todas as condições ao disparar.</p>
       {siegeReadiness.map(w=><div className="got-unit" key={w.weaponId}>
        <strong>{w.weaponName} · {w.weaponId} · {w.available?'Pronta':'Bloqueada'}</strong>
        <span>Engenheiros: {w.engineerName??'não encontrados'} · Vida da máquina {w.remainingHealth}
         · {w.ammo} · alvo a {w.distanceMetres??'—'} m / alcance {w.rangeMetres} m</span>
        <span>{w.blockers.length?w.blockers.join(' '):'Sem bloqueios identificados.'}</span>
       </div>)}
      </details>
      {battle.siege.some(w=>w.side===battle.turn&&w.health>0)&&
       <label>Tipo de alvo
        <select value={siegeTargetMode}
         onChange={e=>setSiegeTargetMode(e.target.value as 'unit'|'fort'|'hero')}>
         <option value="unit">Unidade militar</option>
         <option value="fort">Fortificação / muralha</option>
         <option value="hero">Personagem (apenas escorpião)</option>
        </select>
       </label>}
      {siegeTargetMode==='fort'&&
       <label>Fortificação inimiga
        <select value={siegeFortId}
         onChange={e=>setSiegeFortId(e.target.value)}>
         <option value="">Selecionar fortificação</option>
         {battle.fortifications.filter(f=>f.side!==battle.turn&&!f.breached)
          .map(f=><option key={f.id} value={f.id}>{f.name} · integridade {
           f.structuralHealth??'padrão do modelo'}</option>)}
        </select>
       </label>}
      {siegeTargetMode==='hero'&&<label>Personagem inimigo
       <select value={siegeHeroId} onChange={e=>setSiegeHeroId(e.target.value)}>
        <option value="">Selecionar personagem</option>
        {battle.heroes.filter(h=>h.active&&h.side!==battle.turn&&!h.unitId)
         .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
       </select>
      </label>}
      {siegeTargetMode==='unit'&&battle.siege.some(w=>w.side===battle.turn&&w.health>0)&&<label>Alvo da arma de cerco
       <select aria-label="Alvo de cerco" value={selectedTarget?.id??''}
        onChange={e=>setTarget(e.target.value)}>
        {enemy.map(u=><option key={u.id} value={u.id}>{u.name} · Saúde {u.health}/{u.maxHealth}</option>)}
       </select></label>}
      {battle.siege.some(w=>w.side===battle.turn&&w.health>0)&&
       <Button onClick={()=>siegeAction(true)}>Disparar arma de cerco</Button>}
      <Button variant="outline" onClick={()=>siegeAction(false)}>Sem disparos · prosseguir</Button>
     </div>}
     {battle.phase==='orders'&&<details className="got-advanced-panel">
      <summary>Todas as ordens do livro (formulário completo)</summary>
      <p className="battle-note">Use este formulário para manobras avançadas, prontidão,
       formações, heróis como alvo e ordens de cerco.</p>
     {commander&&selectedUnit?<div className="got-order-fields">
      <p><strong>{commander.name}</strong> · Guerra {commander.warfare} ·
       {battle.ordersRemaining[commander.id]??0} ordem(ns) disponível(is)</p>
      <label>Unidade comandada
       <select aria-label="Unidade comandada" value={selectedUnit.id}
        onChange={e=>setSelected(e.target.value)}>
        {activeUnits.map(u=><option key={u.id} value={u.id}>{u.name} · {CONDITION[u.condition]}</option>)}
       </select>
      </label>
      <p>Disciplina atual: <strong>{warUnitSummary(selectedUnit).discipline+
       selectedUnit.issuedThisRound*3}</strong> ·
       {selectedUnit.issuedThisRound} ordem(ns) recebida(s) nesta rodada</p>
      <label>Ordem
       <select aria-label="Ordem do livro" value={legalKind}
        onChange={e=>setKind(e.target.value as WarOrderKind)}>
        {Object.entries(ORDER_LABEL).filter(([id])=>selectedUnit.condition==='routed'?
         id==='revive':id!=='revive'&&(id!=='reorganize'||selectedUnit.condition==='disorganized'))
         .filter(([id])=>battle.advancedFormations||
          !['formation','turn','reverse','suppress','probe','counter-charge','sabotage','ambush','join','push','split-attack','lightning-attack','trample','envelop','scorched-earth','pincer','hammer-anvil','climb-walls'].includes(id))
         .map(([id,label])=><option key={id} value={id}>{label}</option>)}
       </select>
      </label>
      {orderPreview&&<section className="got-order-preview" aria-label="Prévia do teste da ordem" role="status">
       <strong>Guerra: {commander.warfare}D · Dificuldade {orderPreview.difficulty}</strong>
       <span>{orderPreview.parts.map(part=>
        part.label+': '+(part.value>0?'+':'')+part.value).join(' · ')}</span>
       <small>Prévia da regra real. Nenhum dado rolado e nenhuma ordem consumida.</small>
      </section>}
      {legalKind==='ready'&&<div className="got-config-grid">
       <label>Disparar prontidão quando
        <select aria-label="Condição da prontidão" value={readyTrigger}
         onChange={e=>setReadyTrigger(e.target.value as typeof readyTrigger)}>
         <option value="enemy-adjacent">Inimigo entrar em quadrado adjacente</option>
         <option value="enemy-routed">Unidade inimiga debandar</option>
        </select>
       </label>
       <label>Reação preparada
        <select aria-label="Reação da prontidão" value={readyReaction}
         onChange={e=>setReadyReaction(e.target.value as typeof readyReaction)}>
         <option value="attack">Atacar</option><option value="move">Mover</option>
        </select>
       </label>
       {readyReaction==='attack'&&<label className="got-check">
        <input type="checkbox" checked={ranged}
         onChange={e=>setRanged(e.target.checked)}/>
        Ataque de Pontaria (quando equipada)</label>}
      </div>}
      {legalKind==='attack'&&battle.heroes.some(h=>h.side!==battle.turn&&h.active&&!h.unitId)&&
       <label className="got-check">
        <input type="checkbox" checked={attackHeroWithUnit}
         onChange={e=>setAttackHeroWithUnit(e.target.checked)}/>
        Alvejar herói individual (+2D para a unidade)
       </label>}
      {legalKind==='attack'&&attackHeroWithUnit&&<label>Herói adversário
       <select value={unitTargetHeroId} onChange={e=>setUnitTargetHeroId(e.target.value)}>
        <option value="">Selecione um herói</option>
        {battle.heroes.filter(h=>h.side!==battle.turn&&h.active&&!h.unitId)
         .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
       </select>
      </label>}
      {['attack','charge','aggressive-retreat','suppress','probe','ambush','push','envelop','split-attack','pincer','hammer-anvil','fire-special','dislodge-ladders'].includes(legalKind)&&
       !(legalKind==='attack'&&attackHeroWithUnit)&&<>
       <label>Alvo
        <select aria-label="Alvo da ordem" value={selectedTarget?.id??''}
         onChange={e=>setTarget(e.target.value)}>
         {enemy.map(u=><option key={u.id} value={u.id}>{u.name} · {warUnitSummary(u).health}</option>)}
        </select>
       </label>
       {['attack','aggressive-retreat','ambush','split-attack'].includes(legalKind)&&<label className="got-check">
        <input type="checkbox" checked={ranged} onChange={e=>setRanged(e.target.checked)}/>
        Usar Pontaria (quando houver arma à distância)</label>}
      </>}
      {legalKind==='split-attack'&&<>
       <label>Segundo inimigo
        <select aria-label="Segundo alvo dividido" value={advancedSecondTarget}
         onChange={e=>setAdvancedSecondTarget(e.target.value)}>
         <option value="">Selecione</option>
         {enemy.filter(u=>u.id!==selectedTarget?.id).map(u=>
          <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
       </label>
       <label>Dados de teste do primeiro alvo (restante para segundo)
        <input type="number" min={1}
         max={Math.max(1,(ranged?selectedUnit.ability.marksmanship:selectedUnit.ability.fighting)-1)}
         value={advancedFirstDice} onChange={e=>setAdvancedFirstDice(Number(e.target.value))}/>
       </label>
       <p className="battle-note">Distribuição exata das graduações; dados de bônus ficam zerados
        neste controle inicial. Cada inimigo exige alcance válido.</p>
      </>}
      {['pincer','hammer-anvil'].includes(legalKind)&&<>
       <label>Segunda unidade aliada
        <select aria-label="Unidade aliada da manobra" value={advancedAllyId}
         onChange={e=>setAdvancedAllyId(e.target.value)}>
         <option value="">Selecionar automaticamente</option>
         {activeUnits.filter(u=>u.id!==selectedUnit.id).map(u=>
          <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
       </label>
       {legalKind==='pincer'&&<label>Dados de Guerra do primeiro comando
        <input type="number" min={1} max={Math.max(1,commander.warfare-1)}
         value={pincerFirstWarfare}
         onChange={e=>setPincerFirstWarfare(Number(e.target.value))}/>
       </label>}
      </>}
      {legalKind==='climb-walls'&&<label>Dificuldade de escalada (Narrador)
       <input type="number" min={3} max={30} value={wallDifficulty}
        onChange={e=>setWallDifficulty(Number(e.target.value))}/>
      </label>}
      {legalKind==='scorched-earth'&&<label>Domínio afetado (apenas prévia)
       <input value={scorchedDomain} placeholder="Nome ou identificador do domínio"
        onChange={e=>setScorchedDomain(e.target.value)}/>
      </label>}
      {legalKind==='breach-gate'&&<>
       <label>Portão de fortificação inimiga
        <select value={siegeFortId} onChange={e=>setSiegeFortId(e.target.value)}>
         <option value="">Selecionar fortificação</option>
         {battle.fortifications.filter(f=>f.side!==battle.turn&&!f.breached)
          .map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
       </label>
       <label>Dificuldade de Atletismo para arrombar
        <input type="number" min={1} max={30} value={wallDifficulty}
         onChange={e=>setWallDifficulty(Number(e.target.value))}/>
       </label>
      </>}
      {legalKind==='sabotage'&&<label>Fortificação inimiga
       <select value={battle.fortifications.find(f=>f.side!==battle.turn)?.id??''}
        disabled aria-label="Fortificação alvo da sabotagem">
        {battle.fortifications.filter(f=>f.side!==battle.turn).map(f=>
         <option key={f.id} value={f.id}>{f.name}</option>)}
       </select>
      </label>}
      {legalKind==='dislodge-ladders'&&<p className="battle-note">
       Exige defensor na fortificação e inimigo adjacente com escadas posicionadas.
       A tropa defensora fica com −5 Defesa contra Pontaria nesta rodada.
      </p>}
      {legalKind==='join'&&<p className="battle-note">
       Junção: o segundo agrupamento aliado será escolhido automaticamente entre as
       unidades disponíveis. Ambas devem estar feridas e adjacentes.</p>}
      {battle.advancedFormations&&legalKind==='formation'&&<label>Formação
       <select value={formation} onChange={e=>setFormation(e.target.value as WarFormation)}>
        {Object.keys(WAR_FORMATIONS).map(id=><option key={id} value={id}>{id}</option>)}
       </select></label>}
      {battle.advancedFormations&&legalKind==='turn'&&<label>Direção
       <select value={facing} onChange={e=>setFacing(e.target.value as WarFacing)}>
        <option value="north">Norte</option><option value="east">Leste</option>
        <option value="south">Sul</option><option value="west">Oeste</option>
       </select></label>}
      {(legalKind==='move'||legalKind==='lightning-attack'||legalKind==='trample'||
       (legalKind==='ready'&&readyReaction==='move'))&&<>
       <label>Coluna X <input type="number" min={0} max={battle.width-1} value={coord.x}
        onChange={e=>setCoord(v=>({...v,x:Number(e.target.value)}))}/></label>
       <label>Linha Y <input type="number" min={0} max={battle.height-1} value={coord.y}
        onChange={e=>setCoord(v=>({...v,y:Number(e.target.value)}))}/></label>
       {legalKind==='move'&&<label className="got-check"><input type="checkbox"
        checked={sprint&&!selectedUnit?.naval} disabled={Boolean(selectedUnit?.naval)}
        onChange={e=>setSprint(e.target.checked)}/>
        {selectedUnit?.naval?'Navios de guerra não podem correr (Cap. 10)':'Correr (linha reta)'}
       </label>}
      </>}
      <Button onClick={order} disabled={(battle.ordersRemaining[commander.id]??0)<1}>
       Emitir ordem · testar Guerra
      </Button>
     </div>:<p>As ordens terminaram ou a batalha está concluída.</p>}
     <Button variant="outline" onClick={endRound}>
      Concluir rodada · ordens contínuas
     </Button>
     </details>}
     {battle.phase==='finished'&&<p>A batalha está concluída. Veja o resultado abaixo.</p>}
     {battle.fortifications.length>0&&<section className="got-fort-preview"
      aria-label="Estado das fortificações">
      <h4>Fortificações e integridade</h4>
      <p className="battle-note">Saúde estrutural e VA são parâmetros de simulação digital,
       não valores oficiais definidos pela tabela do livro.</p>
      {battle.fortifications.map(f=><div className="got-unit" key={f.id}>
       <strong>{f.name} · {WAR_FORT_PROFILES[f.kind].label}</strong>
       <span>{SIDE[f.side]} · capacidade {WAR_FORT_PROFILES[f.kind].capacity}
        · Defesa atual +{fortDefense(f)}</span>
       <span>Integridade {f.structuralHealth??WAR_FORT_DIGITAL_DURABILITY[f.kind].health}
        /{WAR_FORT_DIGITAL_DURABILITY[f.kind].health}
        · VA estrutural {f.structuralArmor??WAR_FORT_DIGITAL_DURABILITY[f.kind].armor}
        · sabotagem {f.sabotage}</span>
       <span>{f.breached||f.structuralHealth===0?'Brecha aberta · bônus de Defesa eliminado':
        'Estrutura íntegra ou parcialmente danificada'}</span>
      </div>)}
     </section>}
     {battle.heroes.length>0&&<details className="got-hero-overview">
      <summary>Heróis e esquadrões · {battle.heroes.filter(h=>h.active).length} ativos,
       {battle.squads?.length??0} destacamentos</summary>
      <p className="battle-note">Ações individuais e baixas de esquadrão são mantidas
       no estado da batalha, separadas da ficha militar real.</p>
      {battle.heroes.filter(h=>!h.squadId).map(h=><div className="got-unit" key={h.id}>
       <strong>{h.name} · {SIDE[h.side]}</strong>
       <span>{h.active?'Ativo':'Incapacitado'} · Saúde {h.health}/{h.maxHealth}
        · Defesa {h.defense} · VA {h.armor}</span>
       <span>Luta {h.fighting}d6 · Pontaria {h.marksmanship}d6
        · ferimentos {h.wounds??0} · lesões {h.injuries??0}</span>
      </div>)}
      {(battle.squads??[]).map(squad=>{
       const disabled=squad.memberIds.filter(id=>
        !battle.heroes.find(h=>h.id===id)?.active).length;
       return <div className="got-unit" key={squad.id}>
        <strong>{squad.id}</strong>
        <span>Unidade: {battle.units.find(u=>u.id===squad.unitId)?.name??squad.unitId}
         · incapacitados {disabled}/10
         · baixa coletiva {squad.casualtyRecorded?'consolidada':'pendente'}</span>
       </div>;
      })}
     </details>}
     <details className="got-advanced-panel">
     <summary>Fichas completas das tropas</summary>
     <div className="got-roster">{battle.units.map(u=><div className="got-unit" key={u.id}>
      <div className="got-roster-head"><MilitaryUnitSymbol typeId={u.typeId} size="small"/>
       <div><strong>{u.name}</strong><span>{SIDE[u.side]} · {CONDITION[u.condition]}</span></div>
      </div>
      <span>Saúde {u.health}/{u.maxHealth} · Defesa {u.defendRoll??u.defense} · VA {u.armor}</span>
      <span>Disciplina {warUnitSummary(u).discipline} · Desorganizações {u.disorganizations}</span>
      <span>Atributos: Agilidade {u.ability.agility} · Atletismo {u.ability.athletics} ·
       Percepção {u.ability.awareness} · Vigor {u.ability.endurance} ·
       Luta {u.ability.fighting} · Pontaria {u.ability.marksmanship} ·
       Guerra {u.ability.warfare??'—'}</span>
      <span>Saúde máxima: Vigor {u.ability.endurance} × 3 = {u.maxHealth}
       · Dados de Luta {u.ability.fighting}d6 · Dados de Pontaria {u.ability.marksmanship}d6</span>
      {u.hidden&&<span>Posição oculta · disponível para emboscada</span>}
      {u.fieldEquipment&&<span>Equipamento: {WAR_FIELD_EQUIPMENT[u.fieldEquipment].label}
       {u.fieldEquipmentConsumed?' · usado/abandonado':''}</span>}
      {u.burning&&<span>Incendiada · {u.burning.damagePerRound} dano/rodada por
       {u.burning.remainingRounds} rodada(s) restante(s)</span>}
      {battle.advancedFormations&&<span>Formação {u.formation} · Direção {u.facing}</span>}
     </div>)}</div>
     </details>
    </section>
    </div>
   </div>
   <details className="battle-surface got-help-drawer">
    <summary>Guia das fases, regras e última jogada</summary>
    <BattleGotGuide phase={battle.phase}
     hasSiege={battle.siege.some(w=>w.health>0)}
     hasHeroes={battle.heroes.some(h=>h.active)}/>
    {battle.events.length>0&&<BattleActionFeedback
     round={battle.events[battle.events.length-1]!.round}
     label={battle.events[battle.events.length-1]!.text}/>}
    <BattleTurnCue system="got" round={battle.round} phase={battle.phase}
     activeUnit={battle.phase==='orders'?SIDE[battle.turn]:'Fase do livro'}
     canAct={battle.phase!=='finished'}
     hint={battle.phase==='siege'?'Resolva a etapa de cerco antes de emitir ordens.':
      battle.phase==='orders'?'Selecione uma unidade, escolha a ordem legal e confirme o teste de Guerra.':
      battle.phase==='finished'?'Confira as projeções de perdas e Glória; simulações não alteram as Casas.':
      'Resolva as ações dos heróis e avance a fase quando estiver pronta.'}/>
   </details>
   <details className="battle-surface got-events" aria-label="Histórico de rolagens">
    <summary>Registro da batalha · {battle.events.length} lançamentos</summary>
    <label>Filtrar histórico
     <select value={eventFilter} onChange={e=>setEventFilter(e.target.value as typeof eventFilter)}>
      <option value="all">Todas as ações</option>
      <option value="attacker">Somente atacante</option>
      <option value="defender">Somente defensor</option>
      <option value="dice">Somente ações com dados</option>
     </select>
    </label>
    <p className="battle-note">Mostrando as últimas {battleEvents.length} ações do filtro selecionado,
     em ordem de resolução. O histórico integral permanece no salvamento local.</p>
    <ol>{battleEvents.map(event=><li key={event.seq}>
     <strong>#{event.seq} · R{event.round}</strong> {event.text}
     {event.roll&&<small> · Dados [{event.roll.join(', ')}]</small>}
    </li>)}</ol>
   </details>
  </>}
  <details className="battle-surface got-save-panel" aria-label="Salvar e retomar teste local">
   <summary>Salvar ou retomar</summary>
   <BattleSaveScope system="got"/>
   <div className="got-save-actions">
    {battle&&<Button variant="outline" onClick={saveLocalBattle}>Salvar simulação neste navegador</Button>}
    <Button variant="outline" onClick={loadLocalBattle}>Retomar simulação salva</Button>
    <Button variant="outline" onClick={clearLocalBattle}>Apagar cópia salva</Button>
   </div>
   <p className="battle-note">Salvamento manual, exclusivo deste navegador. Não publica
    resultados, não grava em contas nem modifica exércitos ou recursos oficiais.</p>
   <div className="got-save-actions" role="group" aria-label="Cópias nomeadas Game of Thrones">
    {battle&&<>
     <label>Nome da cópia
      <input aria-label="Nome da cópia GOT" maxLength={80} value={archiveLabel}
       placeholder={battle.name} onChange={event=>setArchiveLabel(event.target.value)}/>
     </label>
     <Button variant="outline" onClick={storeNamedBattle}>
      Salvar cópia nomeada</Button>
    </>}
    {archives.length>0&&<>
     <label>Cópia disponível
      <select aria-label="Escolher cópia GOT" value={selectedArchive}
       onChange={event=>setSelectedArchive(event.target.value)}>
       <option value="">Escolher uma cópia</option>
       {archives.map(item=><option value={item.id} key={item.id}>
        {item.label} · rodada {item.round} · {new Date(item.updatedAt).toLocaleDateString('pt-BR')}
       </option>)}
      </select>
     </label>
     <Button variant="outline" disabled={!selectedArchive} onClick={restoreNamedBattle}>Retomar cópia nomeada</Button>
     <Button variant="outline" disabled={!selectedArchive} onClick={removeNamedBattle}>Excluir cópia nomeada</Button>
    </>}
   </div>
   <p className="battle-note">Até oito cópias nomeadas por perfil, separadas das
    simulações do jogador e do Narrador. Não substitui backup entre dispositivos.</p>
   {localSaveStatus&&<p role="status">{localSaveStatus}</p>}
  </details>
  {error&&battle&&battle.phase!=='orders'&&<p role="alert" className="got-error">{error}</p>}
 </section>;
}
