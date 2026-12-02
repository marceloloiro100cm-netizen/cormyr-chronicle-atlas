/** Relações matrimoniais documentais de 1522 CV. Somente leitura; sem efeitos no jogo. */
export type MarriageStatus='current'|'historical'|'disputed';
export type DocumentaryMarriage={a:string;b:string;personA:string;personB:string;status:MarriageStatus;note:string};
export const documentaryMarriages:readonly DocumentaryMarriage[] = [
  {
    "a": "ashkar",
    "b": "qazir",
    "personA": "Kael Ashkar",
    "personB": "Samira Qazir",
    "status": "current",
    "note": "Ashkar e Qazir confirmam a união; Qasir é variante do nome."
  },
  {
    "a": "phelles",
    "b": "grandragon",
    "personA": "Musgrave Phelles",
    "personB": "Mordred Grandragon",
    "status": "current",
    "note": "Grandragon identifica Mordred, filha de Arthur, como Rainha Consorte de Musgrave."
  },
  {
    "a": "hawklin",
    "b": "thawnfaer",
    "personA": "Merisse Hawklin",
    "personB": "Clarissa Thawnfaer",
    "status": "current",
    "note": "Hawklin: casamento desde 1519 CV."
  },
  {
    "a": "lorelei",
    "b": "dawningdown",
    "personA": "Moriel Lorelei",
    "personB": "Sertan Dawningdown",
    "status": "current",
    "note": "Lorelei: Sertan, segundo filho de Dawningdown, casou-se com Moriel."
  },
  {
    "a": "hardcastle",
    "b": "thundersword",
    "personA": "Emma Hardcastle",
    "personB": "Godefroy Thundersword",
    "status": "current",
    "note": "Hardcastle: esposo Sir Godefroy Thundersword."
  },
  {
    "a": "huntinghorn",
    "b": "dauntinghorn",
    "personA": "Sylvia Huntinghorn",
    "personB": "Edgar Dauntinghorn",
    "status": "current",
    "note": "Huntinghorn: estado civil casada com Ser Edgar Dauntinghorn."
  },
  {
    "a": "rowanmantle",
    "b": "illance",
    "personA": "Eleno Rowanmantle",
    "personB": "Roselyn Illance",
    "status": "current",
    "note": "Rowanmantle: esposa nascida Illance; casamento em 1498 CV."
  },
  {
    "a": "ambruar",
    "b": "stonetower",
    "personA": "Cedric Ambruar",
    "personB": "Evelyne Stonetower",
    "status": "current",
    "note": "Ambruar: Lady Evelyne Stonetower, esposa de Lorde Cedric."
  },
  {
    "a": "thistle",
    "b": "harcourt",
    "personA": "Elira Thistle",
    "personB": "Reinhardt Harcourt",
    "status": "current",
    "note": "Thistle: estado civil casada com Ser Reinhardt Harcourt."
  },
  {
    "a": "wavegallant",
    "b": "goldfin",
    "personA": "Vorathis Wavegallant",
    "personB": "Akra Goldfin",
    "status": "current",
    "note": "Wavegallant: Akra nascida Goldfin, consorte de Vorathis."
  },
  {
    "a": "thundersword",
    "b": "rowanmantle",
    "personA": "Efran Thundersword",
    "personB": "Hafsa Rowanmantle",
    "status": "current",
    "note": "Thundersword: genealogia explicita casamento com Lady Hafsa Rowanmantle."
  },
  {
    "a": "ebonhawk",
    "b": "paertrover",
    "personA": "Leif Ebonhawk",
    "personB": "Marisa Paertrover",
    "status": "current",
    "note": "Ebonhawk e Paertrover registram a união."
  },
  {
    "a": "paertrover",
    "b": "buckfast",
    "personA": "Querido Paertrover",
    "personB": "Lena (Helena) Buckfast",
    "status": "current",
    "note": "Paertrover e Buckfast: Lena, irmã distinta de Helena, consorte de Querido."
  },
  {
    "a": "torith",
    "b": "alsevir",
    "personA": "Willam Torith",
    "personB": "Helena Alsevir",
    "status": "current",
    "note": "Alsevir identifica a sobrinha Helena como esposa de Willam; planilha confirma."
  },
  {
    "a": "drauthglas",
    "b": "haldoneir",
    "personA": "Aelar Drauthglas",
    "personB": "Seraphine Haldoneir",
    "status": "current",
    "note": "Drauthglas descreve a união com Seraphine; planilha registra Casado."
  },
  {
    "a": "aris",
    "b": "ebonhawk",
    "personA": "Cedric Aris",
    "personB": "Rowena Ebonhawk",
    "status": "current",
    "note": "Aris: Rowena é filha da Casa Ebonhawk e casou-se com Cedric."
  },
  {
    "a": "erdusking",
    "b": "darendaal",
    "personA": "Boremund Erdusking",
    "personB": "Elara Darendall",
    "status": "current",
    "note": "Erdusking: esposa Lady Elara Darendall; grafia canônica Darendaal."
  },
  {
    "a": "alsevir",
    "b": "buckfast",
    "personA": "Clarice Alsevir",
    "personB": "Tristan Buckfast",
    "status": "current",
    "note": "Alsevir e Buckfast: herdeira Clarice e Tristan em união matrilinear; ramo da família."
  },
  {
    "a": "crownsilver",
    "b": "alsevir",
    "personA": "Selene Crownsilver",
    "personB": "Caelen Alsevir",
    "status": "historical",
    "note": "Crownsilver e Alsevir: Caelen faleceu em 1519 CV; Selene permanece viúva."
  },
  {
    "a": "alsevir",
    "b": "paertrover",
    "personA": "Matilda Alsevir",
    "personB": "Roland Paertrover",
    "status": "historical",
    "note": "Alsevir: Matilda viúva desde 1511 CV."
  },
  {
    "a": "stonecastle",
    "b": "crownsilver",
    "personA": "Planchar Stonecastle",
    "personB": "Patricia Crownsilver",
    "status": "historical",
    "note": "Stonecastle: Planchar viúvo de Patricia."
  },
  {
    "a": "stonecastle",
    "b": "torchwinter",
    "personA": "Linda Stonecastle",
    "personB": "Clenci Torchwinter",
    "status": "historical",
    "note": "Stonecastle: ambos morreram em 1502 CV; ramo da família."
  },
  {
    "a": "buckfast",
    "b": "ebonhawk",
    "personA": "Helena Buckfast",
    "personB": "Henrik Ebonhawk",
    "status": "disputed",
    "note": "Buckfast e Ebonhawk e planilha indicam Henrik; Monthor afirma que Helena é casada com Olivier Monthor. Não ativar até conciliação."
  },
  {
    "a": "buckfast",
    "b": "monthor",
    "personA": "Helena Buckfast",
    "personB": "Olivier Monthor",
    "status": "disputed",
    "note": "Monthor descreve Olivier como cônjuge, mas Buckfast e planilha descrevem Olivier como mãe falecida. Não ativar."
  }
];
export const marriagePair=(a:string,b:string)=>[a,b].sort().join(':');
export function marriagesForHouse(id:string){return documentaryMarriages.filter(r=>r.a===id||r.b===id);}
type ExistingTie={source:{kind:string;id:string};target:{kind:string;id:string};tieType:string;status:string};
/** Read-only map projection. No write IDs are used. Existing formal marriages take precedence. */
export function documentaryMarriageTies(id:string,existing:readonly ExistingTie[],activeIds:ReadonlySet<string>){
 const used=new Set(existing.filter(t=>t.tieType==='political_marriage'&&t.status==='active'&&t.source.kind==='house'&&t.target.kind==='house').map(t=>marriagePair(t.source.id,t.target.id)));
 const groups=new Map<string,DocumentaryMarriage[]>();
 for(const r of marriagesForHouse(id)){
  if(r.status!=='current'||r.a===r.b||!activeIds.has(r.a)||!activeIds.has(r.b))continue;
  const key=marriagePair(r.a,r.b);if(used.has(key))continue;
  const group=groups.get(key)??[];group.push(r);groups.set(key,group);
 }
 return [...groups].map(([key,group])=>{const r=group[0]!;return {id:'documentary-marriage:'+key,source:{kind:'house' as const,id:r.a},target:{kind:'house' as const,id:r.b},tieType:'political_marriage',title:group.map(m=>m.personA+' × '+m.personB).join('; '),terms:group.map(m=>m.note).join('\\n')+'\\nRegistro documental; não representa tratado ratificado ou disposição política.',status:'active',version:0,reason:'Catálogo documental de nobreza, 1522 CV'};});
}
