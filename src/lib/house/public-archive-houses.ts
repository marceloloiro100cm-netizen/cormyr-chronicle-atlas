import {useQuery} from '@tanstack/react-query';
import type {VassalHouse} from './vassal-links';

/**
 * Cadastro PÚBLICO das Casas do site (public/cormyr/data.js): nome, região,
 * sede, titular e brasão. Serve só de apresentação quando a lista oficial
 * da sessão não traz a Casa (no Firebase o jogador só recebe a própria Casa).
 * Nunca lê fichas, recursos ou dados privados.
 */
// Leitura e validação vêm do leitor único do acervo.
import {archiveHouseKey,archiveHouseRows,loadArchiveScript,readArchiveScript} from '../public-archive';
export {archiveHouseKey};

export function parseArchiveHouses(source:string):VassalHouse[]{
 return archiveHouseRows(readArchiveScript(source)).map(h=>({id:h.id,name:h.name,
  region:h.region||null,crest:h.crest,castle:h.castle||null,lord_name:h.leader||null}));
}

export function usePublicArchiveHouses(enabled=true){
 return useQuery({
  queryKey:['public-archive-houses'],enabled,staleTime:60*60*1000,retry:1,
  queryFn:async()=>parseArchiveHouses(await loadArchiveScript()),
 });
}

/** Casa oficial da sessão, completada pelo cadastro público (id, depois nome). */
export function resolveVassalHouse(houseId:string,name:string,official:readonly VassalHouse[],
 archive:readonly VassalHouse[]):VassalHouse|undefined{
 const own=official.find(h=>h.id===houseId);
 const key=archiveHouseKey(own?.name??name);
 const fromArchive=archive.find(h=>h.id===houseId)??archive.find(h=>archiveHouseKey(h.name)===key);
 if(!own)return fromArchive;
 return {...fromArchive,...own,
  region:own.region||fromArchive?.region||null,
  crest:own.crest?.trim()||fromArchive?.crest||null,
  castle:own.castle?.trim()||fromArchive?.castle||null,
  lord_name:own.lord_name?.trim()||fromArchive?.lord_name||null};
}
