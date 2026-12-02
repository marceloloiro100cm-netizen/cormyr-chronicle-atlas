import {lazy,Suspense,useEffect,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {PlayersArea} from '@/components/players/players-workspace';
import {activateFirebaseWorkspace, deactivateFirebaseWorkspaceSoon} from '@/lib/firebase-workspace/activate';
import type {VisualPreviewProfile} from '@/lib/visual-preview/state';
import {useUrlParam} from '@/lib/navigation/url-state';
const FirebaseRelationsAudienceLauncher=lazy(()=>
  import('@/components/relations/FirebaseRelationsAudience')
    .then(m=>({default:m.FirebaseRelationsAudienceLauncher})));
const FirebaseRelationsAudiencePanel=lazy(()=>
  import('@/components/relations/FirebaseRelationsAudience')
    .then(m=>({default:m.FirebaseRelationsAudiencePanel})));
const FirebaseRelationsMailShortcut=lazy(()=>
  import('@/components/relations/FirebaseRelationsMailShortcut')
    .then(m=>({default:m.FirebaseRelationsMailShortcut})));

/**
 * Área interna após o login Firebase ("Portões de Cormyr"): a mesma interface
 * original da segunda temporada (Conselho, Ficha, Espionagem, Hub Temporal,
 * Missivas, Galeria, Jornal e visão dos jogadores), sem o módulo de batalha.
 *
 * As telas consultam o acervo importado Firebase em modo de leitura.
 * A autorização é conferida no servidor a cada consulta, sem demonstrações.
 */
export default function FirebaseCampaignWorkspace({profile, memberHouseIds, onSignOut}: {
  profile: VisualPreviewProfile;
  memberHouseIds: readonly string[];
  onSignOut: () => void;
}) {
  const qc = useQueryClient();
  // Ativada durante a primeira renderização, antes de qualquer consulta dos filhos.
  useState(() => { activateFirebaseWorkspace(); return true; });
  // Kept in the address (?area=teia) so reload, links and Back keep the
  // player on Relações Diplomáticas. Only a screen preference, never access.
  const [playerArea,setPlayerArea]=useUrlParam('area','conselho');
  const relationsOpen=playerArea==='teia';
  const setRelationsOpen=(open:boolean)=>setPlayerArea(open?'teia':'conselho');
  const [narratorSection]=useUrlParam('secao','painel');
  const houseKey = memberHouseIds.join(',');
  useEffect(() => {
    activateFirebaseWorkspace();
    return () => {
      qc.clear();
      deactivateFirebaseWorkspaceSoon();
    };
  }, [profile, houseKey, qc]);
  return <>
    {profile==='jogador'&&<nav aria-label="Áreas do Conselho do Jogador"
      className="sticky top-0 z-[100] border-b-2 border-amber-700 bg-[#f8f2e7] px-3 py-2 text-stone-900 shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span className="mr-2 text-sm font-bold">Conselho da Casa</span>
        <button type="button" className={relationsOpen?
          'rounded border border-amber-900/30 px-3 py-2 text-sm font-semibold':
          'rounded bg-[#54336a] px-3 py-2 text-sm font-semibold text-white'}
          aria-current={!relationsOpen?'page':undefined}
          onClick={()=>setRelationsOpen(false)}>Conselho</button>
        <button type="button" className={relationsOpen?
          'rounded bg-[#54336a] px-3 py-2 text-sm font-semibold text-white':
          'rounded border border-amber-900/30 px-3 py-2 text-sm font-semibold'}
          aria-current={relationsOpen?'page':undefined}
          onClick={()=>setRelationsOpen(true)}>Relações Diplomáticas</button>
      </div>
    </nav>}
    <div hidden={profile==='jogador'&&relationsOpen}>
      <PlayersArea onSignOut={onSignOut} hideBattle/>
    </div>
    {profile==='jogador'&&relationsOpen&&
      <main className="min-h-screen bg-[#f8f2e7] px-3 py-5 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<p role="status">Carregando Relações Diplomáticas…</p>}>
            <FirebaseRelationsAudiencePanel/>
          </Suspense>
        </div>
      </main>}
    {profile==='narrador'&&narratorSection==='missivas'&&
      <Suspense fallback={null}>
        <FirebaseRelationsMailShortcut/>
      </Suspense>}
    {profile==='editor'&&
      <Suspense fallback={null}>
        <FirebaseRelationsAudienceLauncher profile={profile}/>
      </Suspense>}
  </>;
}
