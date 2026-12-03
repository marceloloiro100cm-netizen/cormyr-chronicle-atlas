import {CORMYR_REGIONS} from '../../../scripts/firebase/cloud-relations-catalog.mjs';

/**
 * Cartas à Redação de A Folha Sem Selo: regras compartilhadas pelo formulário
 * público (/jornal) e pelo servidor, que revalida tudo.
 *
 * Qualquer visitante pode escrever. Nada aparece no jornal antes de o
 * Editor-Chefe aprovar; cartas recusadas continuam guardadas na Redação.
 * As regiões vêm do catálogo único do acervo (docs/FONTES-UNICAS.md).
 */
export const LETTER_OUTSIDE_REGION='Além das fronteiras';
export const LETTER_REGIONS:readonly string[]=Object.freeze([...CORMYR_REGIONS,LETTER_OUTSIDE_REGION]);
export const LETTER_LIMITS=Object.freeze({nameMin:2,nameMax:80,textMin:40,textMax:2500,noteMax:500});

export type LetterState='pending'|'approved'|'rejected';
export const LETTER_STATES:readonly LetterState[]=Object.freeze(['pending','approved','rejected']);
export type LetterInput={characterName:string;region:string;text:string};
/** O que o visitante vê: só cartas aprovadas, sem dados de quem enviou. */
export type PublicLetter={id:string;characterName:string;region:string;text:string;publishedAt:string};
/** O que o Editor-Chefe vê na Redação. */
export type EditorLetter={id:string;characterName:string;region:string;text:string;state:LetterState;
  createdAt:string;reviewedAt:string|null;reviewNote:string;version:number;senderTag:string};

export type LetterCheck={ok:true;value:LetterInput}|{ok:false;code:string;message:string};

// Controles invisíveis e de direção de texto não fazem parte de uma carta.
// eslint-disable-next-line no-control-regex -- remoção deliberada de controles.
const INVISIBLE=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁠-⁩﻿]/g;
const LINK=/(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|br|xyz|ru|info)\b)/i;

const bad=(code:string,message:string):LetterCheck=>({ok:false,code,message});

/** Limpa e valida uma carta. Devolve a versão normalizada que será guardada. */
export function normalizeLetter(input:unknown):LetterCheck{
  if(!input||typeof input!=='object'||Array.isArray(input))return bad('invalid_letter','Carta inválida.');
  const raw=input as Record<string,unknown>;
  if(typeof raw['characterName']!=='string'||typeof raw['region']!=='string'||typeof raw['text']!=='string')
    return bad('invalid_letter','Preencha nome do personagem, região e texto.');
  const characterName=raw['characterName'].normalize('NFC').replace(INVISIBLE,'').replace(/\s+/g,' ').trim();
  const region=raw['region'].trim();
  const text=raw['text'].normalize('NFC').replace(/\r\n?/g,'\n').replace(INVISIBLE,'')
    .replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  const L=LETTER_LIMITS;
  if(characterName.length<L.nameMin||characterName.length>L.nameMax||!/\p{L}/u.test(characterName))
    return bad('invalid_name',`O nome do personagem precisa ter entre ${L.nameMin} e ${L.nameMax} caracteres.`);
  if(!LETTER_REGIONS.includes(region))return bad('invalid_region','Escolha uma região da lista.');
  if(text.length<L.textMin)return bad('text_too_short',`A carta precisa ter pelo menos ${L.textMin} caracteres.`);
  if(text.length>L.textMax)return bad('text_too_long',`A carta pode ter no máximo ${L.textMax} caracteres.`);
  if(LINK.test(characterName)||LINK.test(text))
    return bad('links_not_allowed','Cartas à Redação não levam endereços de sites.');
  return {ok:true,value:{characterName,region,text}};
}

/** Mensagem para o visitante a partir do código de erro do servidor. */
export function letterErrorMessage(code:string):string{
  return ({
    invalid_name:'O nome do personagem não foi aceito.',
    invalid_region:'Escolha uma região da lista.',
    text_too_short:`A carta precisa ter pelo menos ${LETTER_LIMITS.textMin} caracteres.`,
    text_too_long:`A carta pode ter no máximo ${LETTER_LIMITS.textMax} caracteres.`,
    links_not_allowed:'Cartas à Redação não levam endereços de sites.',
    visitor_daily_limit:'Este aparelho já enviou as cartas permitidas hoje. Tente amanhã.',
    daily_limit:'A Redação recebeu muitas cartas hoje. Tente amanhã.',
    queue_full:'A pilha de cartas da Redação está cheia. Tente mais tarde.',
    letters_unavailable:'O correio da Redação está fechado no momento.',
  } as Record<string,string>)[code]??'Não foi possível enviar a carta agora.';
}
