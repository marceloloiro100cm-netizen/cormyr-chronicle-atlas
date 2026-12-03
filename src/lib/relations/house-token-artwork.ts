import {houseNameKey} from '../../../scripts/firebase/house-name-key.mjs';
/** Visual-only public image index, from the user-provided public Google Drive folder.
 * https://drive.google.com/drive/folders/1B6ToR_DOCCVNsTicSscnKfw84NP8ncAn
 * Not an authorization source or a record of existing/active noble houses.
 * The UI must fall back to an on-site crest when a thumbnail is unavailable.
 */
const PUBLIC_DRIVE_TOKEN_IDS: Readonly<Record<string,string>> = {
  alamber: '1hXXlq04etz-Z33i8KrwaQYg8xtt0K1A0',
  aldmore: '1aNmKjZDuviyD5uIf_tD7pT244cpDkSFx',
  alsevir: '1wZapXu9We1E1LWwDpGbTQLT2Ue9zX1NZ',
  ambershield: '16EuN8ydWucrJtXW-wzA_dNR0TQrbsDFu',
  ambrival: '1TI5COt0zBNSmmPLiVSrzVgbWuYbj0sjX',
  ambruar: '1pL4uKifIllaufdumTHM6g2fTsSQFPp8G',
  ammaeth: '1DGJaX7poqNujndn8-8RRARro2LelWrSY',
  arcantlet: '1_BX49CN0cQkTqvbZdUXkbssRMWAJeryN',
  aris: '1P5eCB0kXduhpnJHIHRec0-j5BHuSqlXb',
  ashkar: '1gku_eOD7m-rMT5qXWOT-xqgXWAIyzBvg',
  aunkspear: '1FZAkge19cAZI5ZlB0WywxE6uoBIqzkNU',
  axehand: '1mmZbcvlzZoZDYfqtXsRrWherpg6wqU1m',
  barelder: '1hpvK0ABAIDNOFHaxhAU1P07Y-0w_gBvn',
  battlebar: '1RfKalIlQErb1Hk5s4tw5q-oKhOOxz4sT',
  battlestar: '1uNnXD8GbCerdutjNOs4HrIrgAtu5MbMu',
  belorgan: '1JR3mq4C5kdl4rw3rOi1KZdKGro7w-dY0',
  blackgate: '19BqNuyghHATHauwDjpDDCD3Sr3_5C6Dp',
  blacksilver: '13mLGWO5t8CJwMyxu2QxifcPW_BCTK9fs',
  blackwinter: '12Se3IYfnnWPXiMoUL4o2Jmp1JZhTMnuX',
  blackwyrm: '1mxhjpGKyuz8TSuG4DTpbe8n4E8LrfmQU',
  blester: '1CsNVkeKmMkO7KjRSftoyoQ7gORl9TJjR',
  bleyshar: '1MNAiKc9XjCpf4GuJd6dy9PNz3cFFUacE',
  bracegauntlet: '1Oethrn3I-MybGB1a7jFqFTPeePmUpNLx',
  braerwinter: '1RaccFDLcR-ZKriVd3Ax6M0RHhvwb6Hvu',
  brassfinger: '1Vr0wQ0ujFvTkm0fH8WceOguTTOmA10AI',
  brealbane: '1w_3UsxhhYzaYZmdixnDEopbjiqa-3Zds',
  briarbroke: '1njH77q2A0dqYa6eIMcmkm0RPP_1vUNI3',
  brightaxe: '151YSTBdJpkcFQU10H-GJNSsa2w0tTT9u',
  bryarn: '1CGkrV5z8nW0lQfeYxaw_nJtmtA6iphfJ',
  buckfast: '1DMGLp2ABR1hqUtr-xk-DV3QI7ttWNQF7',
  burnig: '1Vrd0whWgK4qmHautQVl2LSF_OCW9tqMC',
  calantar: '1dVUIaS6RIWNCrb51uDdAa0XzuYrPa7f5',
  cordallar: '186U3YacxZNwB30QjKEzlneQu1wUBCjtQ',
  crakehall: '1t21P8cI7l1zp6rpk_CVNJ742tL5-ez4V',
  creth: '14ljxKFpYXqxLP4LtOCna3VlvxePq6qIK',
  crownrood: '1j6PztaaLnIAQrWqYPYxbtBrtz-Ju3YUg',
  crownsilver: '1x44S5SxP_t19QNY4nIzFqZGaZKlJRXsl',
  dagohnlar: '1Oyri_BUYPmxVp4dXEVcNxzr87negNCC_',
  darendall: '1a1tfCF8aI5F1LBhkoeV5G5o3agqIxz4_',
  darstan: '1JNKoqeyf-Uo-Ri5oggYz85SEl6BUzmSy',
  dautinghorn: '1Ml8F6TE3zxTi9l7DekRt4UTPuXZTTi8G',
  dawningdown: '11RwDdpSfbgkoOGH2hWXLpR3slmJMOcMu',
  dawninghunt: '1yvlzTjNX3lXjyF_y2PYeyublQU1UFRkb',
  downshield: '10IcCMGwaMUcdr8SBNcjydLp7Kvk12wu1',
  dracohorn: '1XlVuzusLHKOjiowevXQMIiamlZFK94ew',
  dragonwood: '137IYb2KeJJhAOca3XZLViNRfZ3oigSp-',
  drauthglas: '1Xz3C5kKgauLwdZGETZoU_JhjHiUgnv8t',
  ebonhawk: '1CxoDydrDY0S2pr1J0TxuHLr7n17MZVD8',
  eldroon: '1BR_bg4k7ZNgE3ypEuj7exNVgbirYfm3f',
  emmarask: '17FBGp7uuxnvaS7qQmkkozp9JWUnVYtmg',
  erdenor: '1qZ3HR-UM5MlfGsWMA13yXU5cVoFpV3VH',
  erdusking: '1KOlAnFFQvoHkEZY9Hb8WezsBDhrCioXy',
  evenhand: '1YUhkP10hpgLm7IikN3a_9L7EPTzall4k',
  eveningspire: '13bHyhOFthda22WW4ne5npGJQ6gqtd8DU',
  everet: '1vDvd5fHVinapCKvF06splS-9eor3m1aA',
  everlost: '1-sFN2Oi3RUdMMdrJkddvx5j4GEV7V_32',
  farrowbrace: '1iCzQqdA3MXA1d4qQpuv1auZbKagNlfiX',
  fewmerry: '1Wvu0WxMrYfAniOMcUoKnvU6vlyGAamnd',
  fiddlemantle: '131rHH5BCIOtkMM4Yjw3UyB25_6NWZav3',
  gauntweather: '1d12W8-p8wGYkyjUI8Jq6C5G8fInU7Ph3',
  goldfin: '1TG3zar-DwlLV0H3QXJvWkzOoUj8kub6R',
  grandragon: '1OYBrkJCpmtKlpW18IfDlOuXy6Nt-We1A',
  grandwillow: '1x2boksPZm3HF-ZjVEuhmBzjJmI52eH9Y',
  grantass: '1TtcCCQ1SVLNU8iksF8jGrp69CYfq1t3-',
  greatgaunt: '1GoBDIqIXKD2GqGStb22uXWCyAsVNa3Ft',
  greenhorn: '1jjONPRWaP3_GhoV1_0ZmesWJp8YQWawA',
  greenmantle: '1lxo81MwMPoxGSaNY6bn_NWB3UQ-BOQsT',
  gyrlond: '11H5XtxuD1uXda_XYjQ7PHiU69qWufl8Z',
  haelbroke: '1wh4TPlj4EuNLEFlt_wBGGDi_CL_lXMIL',
  haldoneir: '1FO74eYrGEPBLAqLVCdbA1hGGuffBIx46',
  halvaeron: '1pyFDPSbtr7_-NRweIc4YiYZ-A4zeZvcB',
  hammerfalling: '16gZIkzVeo6aT4lzE63Lnu7IKl76uxHVC',
  handragon: '1oMH7DlMxk8LQ_IE-m5cfvjxqX8vpxnse',
  harcourt: '1dmAuk2yb2FiaYtqqEJFvnAe-iNi1wdU3',
  hardcastle: '1OYcDR69DM8eVhulMOd0ey6Jm0nMu50eN',
  hardivyper: '1OtSz0XmcdDIqShIAlaUS8O3bejLOUzuK',
  harefollow: '1OI-7MTieqK00-_HJPelbn3G1JKXg8p2h',
  hargryphon: '1ltlHAIoyjEtWWohqHA5ErOgWEM-U0DRm',
  hartalan: '12QLzV6CXrAfQWvRkQgHTfVvD7Od6AXbN',
  hawklin: '1lUVKhI6mfLaZSX4MoGfRZ9NuM038GkOu',
  helmstone: '1CPQXR8Ge4ijKMVuXKy90vekFD-ap7XG8',
  helstallion: '1lr7Rcq1DQ7wusrbDjX998jlsS0nHa9VL',
  hethemer: '1_7xgO8loDxcDcOJNBLuCTd6x73UBs2Xg',
  hiloar: '1yBgpx4NrAfiUCK1iIcFqxyBp4LFn04yM',
  hinniven: '1vVrounlGgod_je10U7dcnoB0OSNLJj3o',
  hlombur: '1G9aCad2VC1gamGTgZCmu0zrDDAiikRhg',
  huntcrown: '1ZqWEHAWnzAw4ABSi-jJOF6CUjz9pNB65',
  huntingdown: '1qZtE1OCfn0tbuwvG4r8RRGvmpW9yo6w3',
  huntinghorn: '1Vw97lBb5HO9mkRTpkpjrLqGWK8HW_PyK',
  illance: '1CoIBt_p6Hoq4EMnid_ClrXlWYhzftDp3',
  imbranneth: '1MjnW53qPEUrDhz3BRlQqmRtzCMI6Ekje',
  immerdusk: '1-dXXdKNK1ExqV5xMzFGBtR2HLsOM_DWG',
  indesm: '1FmBg2TGvqX6VFVQycXSiYAe2_zLJNzq3',
  indimber: '1ZPw6PbE_8GRbMhAmhQ7FASFg7AIP48XS',
  indulshields: '1ubtom34C0tAxiDULDz4vhUlgoIW7L918',
  ironcastle: '1PEDjsK_oTO9XJ3xJwnC1zlqy3JyEqBio',
  iverson: '11qMze0ps5-TtYOE_yu9o1g4DbUa7-D4A',
  jabari: '1Hq0uZZ2YKgmG-6--OVRqZRmEXSAC0khy',
  kallowsar: '1qSCOHOyhAONdF5sU_4XzsQ3YZRoqjuGA',
  kessemer: '1PnA4ClbTRmZUkH99qZZpjoTNmStV3dKD',
  longbrooke: '1qOZqD3cU_sL-CSWStYN-W84KOwK29p5x',
  longflail: '1fYdEZpKnLjdLe3KiWNO4qQfvWsYepMiI',
  lorelei: '1yhXuroqcl6v0Bkn0Q17IeQA3l-KH1nk6',
  lornsar: '1HB8iu5dl7y7qIqZGZsttO-5YSgcNvIr4',
  loround: '1zbry0Y67qZX_Kwo2igymvqq4laLZgw8x',
  mantlepard: '1aAQgJmLFuX3UCUufB6hh5pFlNZI21loi',
  mareforte: '1NvThbLeGY-0tMce1_6i-u1iDWMQGJ4Tt',
  marliir: '1mnPa0981bLfwpQIuDJ6g3aF8FXFnbhqM',
  melliholli: '1W0ohD-4am_f_WGR-SZQdHeeAsMOvQ7sS',
  misrim: '1ApZPBQ-OWwyz-3n9gXCidiJ6K7uAbzHY',
  mistwind: '1vippOo5MU2zvJDATUEKlt10wP8I1k4y5',
  monthor: '1lxNIk2tp0LC9kKk4cqUTi1mZC6a3g0gK',
  morler: '1x9mWCAG5WiByCRoiXo94L9PVWwTmJBjG',
  mountwyrm: '1ETX0W39JRGwdJYUCvOKgo2yW4QH9V3Y4',
  muscalian: '1kUZFQKfP_wSZ8luJDZi3zmasN00KHTGC',
  naerinth: '1KzrUlWd3TgHbTXl0R3PFPlQxi2AlOJOr',
  obarskyr: '10iHspQpHOzLvzvP-e_fAajZ9HN1MP3IX',
  oldbridle: '1-himAWqClRjh_JnatFcotDb0mBmYJlks',
  orthwood: '1ljTOROvbFEOIo2pUl2UTQmi1BgMZjtig',
  paertrover: '1Lyk__Yu3hlw7VgIyOhIM9OVdk6kQ1z0s',
  phelles: '17MsUS62bPTEPmszBVrBnl_Q1wfan8yRg',
  qazir: '1SnM7gdRFPzDi71ZeDIAjmDbCzn56upv9',
  rallyhorn: '1djPOf8s9DdEtMNtvfhMAp9IKSJWBXUQw',
  ravenhill: '1_2HdDMgG5h2QUf_VwbVCfzCDfx6yJuK6',
  redbow: '1F2415s-pR4k8Rlk7OUD7aHuP_Z4rn1Vd',
  ridinghound: '12DBRPhwqvl2s5HJ3ExoMuEB8Je5xaFLd',
  roaringhorn: '1yLst69KFlsgDeeqyZdqYHFJ0yWZiTv4T',
  rowanmantle: '1oaGpuXK1rBdtKG6xma0wOw2v0N3Iw7t6',
  sauvrurn: '1TqRNs53W8j8NHVV9STVhY-Uw8eCZDsl-',
  scatterstars: '1m8mu6cJ89Uat2JwycieIKQvB0BTz4TC6',
  silverhorn: '1k7GH3BWa0SqZE4kSrjgHhZtAtxti42Ev',
  silversky: '1BoZpq31yr6EY1ZNyOhufH2Oyrn2v33IG',
  silversword: '1Mb4HZOZAqJ-UZy_HCYrmVWSLiiXDUt4X',
  skatterhawk: '1XgGkE7iW30pAXxm19_QaJ6gT3BJZNeNP',
  sorndrake: '10HHvHLjHdQcAx6854tBgM8a0bydy6HEK',
  spurbright: '1awfrZSdZu1GHNd4e0ARuUA9TQDI8B_VL',
  staghunt: '1EjDqCTKb82IFqBX4CJSQn2isBZPlKwIx',
  staglar: '1cGq5A5eBUVa_QejqoSuc86RYbpRHaxTu',
  stonecastle: '1cASW5m7UJMlpEvHB3ymebRS41C4AMAWn',
  stonetower: '1haGMr6vv2imxhwa5GTGzhjpABOphBBrm',
  stormserpent: '1ZDiZyGHdAuGHNLU0Tl6Br4i4osWxvqR9',
  stoutheart: '1BFwZ88iFWKqYBDIIF4ZjM-bREItzKWZI',
  summerstar: '1_O0oo5rCDjp4DqdmoGPA3F0jxecsDn_r',
  summertree: '1ILDIKpBzBJk2NRGDAeBCLxI5W2d74qYc',
  susfridun: '1EG25BvbdTohHiagWrAHN1WNQKxnCcPp8',
  talcontin: '1YDYR7ujS8lSm9ZnJUZsiUHi8kdyhjWBn',
  tammarast: '1rHFl57oq0FMFXUme9dsL-eyiaD6n8vss',
  tantorn: '1G2QqSQO2QBTflMwytKW4K9zAdnOk0STv',
  tathcrown: '1auj3KsZl60j2xEY8ST64M72LuMajNdml',
  thalthallow: '1bfMG9KNbkFD_EcQVonQF_6cWKdaKyTYz',
  thawnfaer: '1xFTOEgkYuX3g_T7DGoUkulKKoo069Jql',
  thistle: '1syVmnBu3sXGRWhG9rdHPevfFPuxTw51Y',
  thorntower: '1exKDvJ6uSwzxcBvbzqgwzV6r98fExJl9',
  thunderfall: '1MA65mHKb18G_zy831XWZPn5ixLYkxlUm',
  thundersword: '131SdsVO5pIWu4k2bx92mgVQxRHG_FXKy',
  tolon: '14eDeqEaI_JhenT3fCF9dIFTc4CaDDmUk',
  torchmore: '1_1ri39UbdamxsnGcYHMYslmJ-2llkdif',
  torchtower: '1YlIGdEppkCmuVl8Jf0Lz9slXyanbgHjX',
  torchwinter: '1xHiCbP8bt6qacoJD5c9C4hCYqL88f0np',
  torith: '1AR1ELF3b0TbFSdIvzEoClaCnhh55Lkym',
  vaeren: '1lhmXxmdVj8uWW1J6BMMIBklTF06kEijZ',
  valwater: '1-J9haWJFtRsDhZuua__hlNIoMsOVBset',
  vaylan: '1jd7RTS-rAWTaTTUoHlMxjidRLANxIjmr',
  vonderharten: '1oxiA1gkDyWCE6F9iqGv3hooOR9LaE1Rq',
  warblade: '1JKx7a22IazqLu2QHBqSbJxPOn6SDI_O5',
  wavegallant: '1ikbf6vi_nPBErabOzDHrwPFm9AHkDygg',
  whitesun: '10Nn2Yq64iFQ28RLVmjdiz0iJJvft7w-I',
  windstag: '1DnVQZKclgQ_BBRMVrGqEloEMWSu78g6P',
  wintercoats: '15dK9Pkq_gz3LIuylT0LYUmFqD8_C_ijv',
  wyrvar: '1HIvsIe8jK4wTvgujzpvENDpAmNfJepZE',
  wyvernspur: '1m67QfEHDncsw4xS9_OiRvcT7uopdp3bI',
  yellander: '1yeKwO_FSRwCO7qM53iDXLdFFByOW4ZTS',
};

/** Correct file-name typos only when they clearly refer to the official House. */
const TOKEN_ALIASES: Readonly<Record<string,string>> = {
  greenhorns: 'greenhorn',
  darendaal: 'darendall',
  braelbane: 'brealbane',
  dauntinghorn: 'dautinghorn',
};

export function diplomaticHouseTokenKey(name:string):string {
  return houseNameKey(name);
}

export function diplomaticHouseTokenId(name:string):string|null {
  const key=diplomaticHouseTokenKey(name);
  return PUBLIC_DRIVE_TOKEN_IDS[TOKEN_ALIASES[key]??key]??null;
}

/** Each map node requests only its thumbnail, not the full 1–2 MB token. */
export function diplomaticHouseTokenUrl(name:string):string|null {
  const id=diplomaticHouseTokenId(name);
  return id?`https://drive.google.com/thumbnail?id=${id}&sz=w320`:null;
}

export const DIPLOMATIC_HOUSE_TOKEN_COUNT=Object.keys(PUBLIC_DRIVE_TOKEN_IDS).length;

/** Round VTT tokens (04_*_Token_Redondo_VTT.png) for the catalogued guilds and the
 * trading company, keyed by their stable entity id in cloud-relations-catalog.mjs.
 * Public "anyone with the link" files from the Narrator's Drive folders:
 * https://drive.google.com/drive/folders/1TCGWW_7inicoHOhd7ClAAP-b3ZEj56ab (guildas)
 * https://drive.google.com/drive/folders/1XSomwVsvlOKkPRfYk3R7BUgdTdeR2HVi (companhia)
 * Visual-only, like the House tokens: never an authorization source.
 */
const PUBLIC_DRIVE_ORGANIZATION_TOKEN_IDS: Readonly<Record<string,string>> = {
  'faction:catalog-faction-harpistas': '1J1fWvNhq-EvofPXWk7VukUigBYOAMcD8',
  'faction:catalog-faction-zhentarim': '1YGWKOcyhZv-h7GEqfgN_UF5EgQmwRVlx',
  'faction:catalog-faction-alianca-lordes': '15Ncj4rTDjTCEqjXNoFP_VDD7UeJshD22',
  'faction:catalog-faction-ordem-manopla': '1G7mf-qN1XVp3Wst1gvrgsOO5-fo_ghHa',
  'faction:catalog-faction-enclave-esmeralda': '1dBUbCiF6jFTF0XlqOhiW4wyURhrY5GWM',
  'merchant:catalog-merchant-companhia-comercio': '1sYZ-6TtNGN-nIDtmjdpCKiWryMVMlT3d',
};

/** Narrator-created entities replace the catalog row (mergeDiplomaticEntities) and get
 * their own Firestore id, so the same guild is also recognised by its normalized name. */
const ORGANIZATION_TOKEN_NAMES: Readonly<Record<string,string>> = {
  harpistas: 'faction:catalog-faction-harpistas',
  'os harpistas': 'faction:catalog-faction-harpistas',
  harpers: 'faction:catalog-faction-harpistas',
  zhentarim: 'faction:catalog-faction-zhentarim',
  zentharin: 'faction:catalog-faction-zhentarim',
  'rede negra': 'faction:catalog-faction-zhentarim',
  'alianca dos lordes': 'faction:catalog-faction-alianca-lordes',
  "lords' alliance": 'faction:catalog-faction-alianca-lordes',
  'ordem da manopla': 'faction:catalog-faction-ordem-manopla',
  'order of the gauntlet': 'faction:catalog-faction-ordem-manopla',
  'enclave esmeralda': 'faction:catalog-faction-enclave-esmeralda',
  'emerald enclave': 'faction:catalog-faction-enclave-esmeralda',
  'companhia de comercio': 'merchant:catalog-merchant-companhia-comercio',
  'companhia de comercio de faerun': 'merchant:catalog-merchant-companhia-comercio',
};
function organizationNameKey(name:string):string {
  return name.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g,' ').replace(/[—–-]+/g,' ').replace(/\s+/g,' ').trim();
}

export function diplomaticOrganizationTokenId(entity:{kind:string;id:string;name?:string}):string|null {
  const byId=PUBLIC_DRIVE_ORGANIZATION_TOKEN_IDS[entity.kind+':'+entity.id];
  if(byId)return byId;
  if(entity.kind!=='faction'&&entity.kind!=='merchant'||!entity.name)return null;
  const ref=ORGANIZATION_TOKEN_NAMES[organizationNameKey(entity.name)];
  return ref?PUBLIC_DRIVE_ORGANIZATION_TOKEN_IDS[ref]??null:null;
}

export function diplomaticOrganizationTokenUrl(entity:{kind:string;id:string;name?:string}):string|null {
  const id=diplomaticOrganizationTokenId(entity);
  return id?`https://drive.google.com/thumbnail?id=${id}&sz=w320`:null;
}

const ALL_PUBLIC_TOKEN_IDS=[
  ...Object.values(PUBLIC_DRIVE_TOKEN_IDS),
  ...Object.values(PUBLIC_DRIVE_ORGANIZATION_TOKEN_IDS),
];

/** Only the public, curated token collection may be fetched by the export endpoint. */
export function isPublicDiplomaticTokenId(id:string):boolean {
 return ALL_PUBLIC_TOKEN_IDS.includes(id);
}

/** Enumerates only the public curated assets for the full-map export smoke. */
export function publicDiplomaticTokenIds():string[]{return [...new Set(ALL_PUBLIC_TOKEN_IDS)];}
