import {LordHeader} from '@/components/character-v2/lord-header'
import {heraldicHouseKey} from '@/lib/house/heraldry'
import {Plus} from 'lucide-react'
import {useTranslation} from '@/lib/i18n/context';
import type { ReactNode } from "react";
import { isNarrativeNpc, isArchivedCourtNpc } from "@/lib/house/narrative-npc";
import { lazy, useState } from "react";
import { urlLinkProps, useUrlParam } from "@/lib/navigation/url-state";
import {useQuery} from '@tanstack/react-query';
import {useServerFn} from '@/lib/visual-preview/server-fn';
import {loadHouseHub} from '@/lib/house/house.functions';
import {balances,maxHouseStatus} from '@/lib/house/engine';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {parseChronicleSheet} from '@/lib/house/character-sheet';
import { NobleHouseHub } from "@/components/house/hub";
import { Button } from "@/components/ui/button";
import { CampaignContent } from "@/components/campaign-content";
import { FichaCasaCard, portraitPath } from "@/components/ficha";
import { isFichaCasa, isFichaPersonagem, parseFichaCasa } from "@/lib/ficha";
import type { RecordRow } from "./shared";
import type { Panel } from "./panel-data";
import { RecordEditor } from "./records";
import { FichaCasaForm } from "./ficha-form";
import {CharacterV2PlayerSheet,buildCharacterPlayerPreview} from '@/components/character-v2/player-sheet';

const ChronicleCharacterEditor=lazy(()=>import('@/components/house/character-editor').then(m=>({default:m.ChronicleCharacterEditor})));
const ImportedEditor=lazy(()=>import('@/components/character-v2/imported-editor').then(m=>({default:m.ImportedEditor})));
export function FichaTab({
  current,
  records,
  canEdit,
  onSave,
  npcManager,
  playerId,
}: {
  npcManager?: ReactNode;
  playerId?:string|undefined;
  admin?:boolean;
  current: Panel["houses"][number];
  records: RecordRow[];
  canEdit: boolean;
  onSave: () => unknown;
}) {
  // Tipo de ficha no endereço (?ficha=personagem): cada uma abre em nova guia.
  const {t}=useTranslation();
  const [viewParam] = useUrlParam("ficha", "casa");
  const view = (viewParam === "personagem" ? "character" : "house") as
    "house" | "character" | "legacy";
  const [editingId,setEditingId]=useState<string|null>(null);
  const [creating,setCreating]=useState(false);
  const load=useServerFn(loadHouseHub);
  const {data:sheetData}=useQuery({queryKey:['noble-house',current.id],enabled:view==='character'&&canEdit,queryFn:()=>load({data:{houseId:current.id}})});
  const statusCap=sheetData?maxHouseStatus(balances(sheetData.state).total.influence):null;
  const {data:ages}=useQuery({
   queryKey:['house-character-ages',current.id],
   enabled:view==='character',
   queryFn:async()=>{
    const {data,error}=await workspaceDb.rpc('get_house_character_ages',{p_house:current.id});
    if(error)throw error;
    if(!Array.isArray(data))throw new Error('Resposta de idades da Casa inválida.');
    return data as {record_id:string;character_id:string;age:number|null;
     as_of_year:number;status:string;death_year:number|null}[];
   },refetchInterval:15000
  });
  const ageByRecord=new Map((ages??[]).map(a=>[a.record_id,a]));
  const ageLine=(id:string)=>{
   const age=ageByRecord.get(id);
   if(!age)return null;
   return <p className="house-caption" aria-label={t('workspace.player.ageLabel')}>
    {age.age!==null?t(age.status==='deceased'?'workspace.player.deceased':'workspace.player.age',{age:age.age})
     :t('workspace.player.unconfirmedAge')} · {age.as_of_year} CV
   </p>;
  };
  const structured=view!=='character'?[]:records.filter(r=>r.kind==="character"&&!isArchivedCourtNpc(r)).map(row=>({row,sheet:parseChronicleSheet(row.content)})).filter((x):x is {row:RecordRow;sheet:NonNullable<typeof x.sheet>}=>x.sheet!==null);
  const fichaCasa = view!=="legacy"?undefined:records.find((r) => isFichaCasa(r.title, r.content));
  const imported = view!=='character'?[]:records.filter((r) => !isArchivedCourtNpc(r)&&isFichaPersonagem(r.title, r.content)&&!parseChronicleSheet(r.content));
  const empty=!structured.length&&!imported.length;
  const houseProps={houseName:current.name,crest:current.crest,privatePath:sheetData?.state.identity.crestPath}
  const npcs = view!=='character'?[]:records.filter(
    (r) =>
      r.kind === "character" && !isArchivedCourtNpc(r) && !isFichaPersonagem(r.title, r.content) && !portraitPath(r.content),
  );
  return (
    <section>
      <nav className="campaign-tabs" aria-label="Tipo de ficha">
        <Button asChild variant={view === "house" ? "default" : "outline"}>
          <a {...urlLinkProps({ ficha: null, parte: null, espionagem: null })} aria-current={view === "house" ? "page" : undefined}>
            {t('ficha.houseSheet')}
          </a>
        </Button>
        <Button asChild variant={view === "character" ? "default" : "outline"}>
          <a {...urlLinkProps({ ficha: "personagem", parte: null, espionagem: null })} aria-current={view === "character" ? "page" : undefined}>
            {t('ficha.characterSheet')}
          </a>
        </Button>
      </nav>
      {view === "house" && (
        <NobleHouseHub
          npcManager={npcManager}
          house={current}
          records={records}
          canEdit={canEdit}
          npcs={records.filter(isNarrativeNpc).map((r) => ({ id: r.id, title: r.title }))}
          courtMembers={records.filter(isNarrativeNpc).map((r) => ({ id: r.id, title: r.title }))}
        />
      )}
      {view === "legacy" && (
        <>
          <h2>Ficha da casa — registro anterior</h2>
          {fichaCasa ? (
            <>
              <FichaCasaCard
                content={fichaCasa.content}
                crest={current.crest}
                houseName={current.name}
              />
              {canEdit && (
                <details className="campaign-add">
                  <summary>Editar ficha da casa</summary>
                  <FichaCasaForm
                    initialData={parseFichaCasa(fichaCasa.content)}
                    row={fichaCasa}
                    onSave={(newContent) => {
                      fichaCasa.content = newContent;
                      onSave();
                    }}
                    onCancel={() => {}}
                  />
                </details>
              )}
            </>
          ) : (
            <p className="campaign-empty">
              {t('workspace.player.noSheet')}
            </p>
          )}
        </>
      )}
      {view === "character" && (
        <>
          {!creating&&empty&&<div className="house-hub lord-shell" data-heraldry={heraldicHouseKey(current.name)??'default'}>
          <LordHeader {...houseProps} title={current.lord_name||t('lord.lord')} subtitle={t(canEdit?'lord.empty':'workspace.player.noCharacter')}
           actions={canEdit&&<Button onClick={()=>setCreating(true)}><Plus/>{t('lord.new')}</Button>}/>
          </div>}
          {!creating&&!empty&&!editingId&&canEdit&&<div className="lord-row"><h2>{t('workspace.player.characters')}</h2><Button variant="outline" onClick={()=>setCreating(true)}><Plus/>{t('lord.another')}</Button></div>}
          {canEdit&&creating&&<ChronicleCharacterEditor key={'create-'+current.id} suggestedName={empty?current.lord_name:null}
            houseId={current.id} {...houseProps} playerId={playerId}
            canEdit={canEdit} statusCap={statusCap} onCancel={()=>setCreating(false)} onSave={()=>{setCreating(false);onSave();}}/>}
          {!creating&&[...structured,...imported.map(row=>({row,sheet:null}))].filter(({row})=>!editingId||editingId===row.id).map(({row,sheet})=>{
            const close=()=>setEditingId(null)
            const saved=()=>{close();onSave()}
            const editable=canEdit&&!creating&&(!editingId||editingId===row.id)
            return <div key={row.id} className="my-4">
              {ageLine(row.id)}
              {editable&&editingId===row.id?
                sheet?<ChronicleCharacterEditor row={row} initial={sheet} houseId={current.id} {...houseProps}
                  playerId={playerId} canEdit={canEdit} statusCap={statusCap} onCancel={close} onSave={saved}/>:
                  <div className="house-hub lord-shell" data-heraldry={heraldicHouseKey(current.name)??'default'}><LordHeader {...houseProps} title={row.title}/><ImportedEditor row={row} onCancel={close} onSave={saved} cap={statusCap}/></div>:
                buildCharacterPlayerPreview(row,current.id)?
                  <CharacterV2PlayerSheet {...houseProps} record={row} houseId={current.id} canEdit={editable} onEdit={()=>setEditingId(row.id)}/>:
                  <RecordEditor key={row.version} row={row} canEdit={editable} onSave={onSave}/>}
            </div>
          })}
          <details className="campaign-add"><summary>Corte ({npcs.length})</summary>
          {npcs.length === 0 && (
            <p className="campaign-empty">
              {t('workspace.player.emptyCourt')}
            </p>
          )}
          {npcs.map((r) => (
            <details className="campaign-add" key={r.id}>
              <summary>{r.title}</summary>
              {ageLine(r.id)}
              <CampaignContent content={r.content} />
              {canEdit && <RecordEditor row={r} canEdit={canEdit} onSave={onSave} />}
            </details>
          ))}
          </details>
        </>
      )}
    </section>
  );
}
