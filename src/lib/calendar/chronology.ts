import {MONTHS,formatDate,parseDate} from './harptos';

/** A rodada não é uma désdia nem uma data de envio; este valor é um registro
 * histórico do período em que o Narrador abriu a rodada.
 */
export function formatRoundHarptosReference(value:string|null|undefined):string {
 if(value===null||value===undefined||value==='')return 'Referência histórica não registrada';
 const intercalary=parseDate(value);
 if(intercalary?.festival)return formatDate(value);
 const match=/^(\d{4})-(\d{2}):désdia-([123])$/.exec(value);
 if(!match)return 'Referência histórica inválida';
 const year=Number(match[1]),month=Number(match[2])-1;
 if(year<1||month<0||month>11)return 'Referência histórica inválida';
 return `${match[3]}ª désdia · ${MONTHS[month]} · ${year} CV`;
}
export function roundPeriodMatchesCurrent(period:string|null|undefined,currentDate:string):boolean {
 if(!period)return false;
 const d=parseDate(currentDate);
 if(!d)return false;
 if(d.festival)return period===currentDate;
 return period===`${String(d.year).padStart(4,'0')}-${String(d.month+1).padStart(2,'0')}:désdia-${Math.floor((d.day-1)/10)+1}`;
}
