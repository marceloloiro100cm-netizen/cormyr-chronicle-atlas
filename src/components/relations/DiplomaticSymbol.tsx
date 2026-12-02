const root='/assets/teia/';
export const entitySymbol:Record<string,string>={
 house:'03_entidades_nos/ente_casa_nobre.svg',merchant:'03_entidades_nos/ente_casa_mercantil.svg',
 npc:'03_entidades_nos/ente_npc_personalidade.svg',faction:'03_entidades_nos/ente_faccao_ordem.svg',
 crown_institution:'03_entidades_nos/ente_instituicao_coroa.svg',
};
export const tieSymbol:Record<string,string>={alliance:'rel_alianca_formal',treaty:'rel_negociacao',
 vassalage:'rel_vassalagem',truce:'rel_tregua_fragil',trade_contract:'rel_acordo_comercial',
 embargo:'rel_embargo_economico',rivalry:'rel_rivalidade_corte',political_marriage:'rel_pacto_matrimonial'};
export function DiplomaticSymbol({file,label}:{file:string;label?:string}){
 return <img src={root+file} width={28} height={28} alt={label??''} className="inline-block size-7 shrink-0 align-middle"/>;
}
export function EntitySymbol({kind,x,y,size}:{kind:string;x:number;y:number;size:number}){
 return <image href={root+(entitySymbol[kind]??entitySymbol['npc'])} x={x-size/2} y={y-size/2} width={size} height={size}/>;
}
