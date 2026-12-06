import {StaffPhoto} from './NewspaperStaff';
import {orderStaff,type NewspaperStaffMember} from '@/lib/newspaper/model';
import {useTranslation} from '@/lib/i18n/context';

/** Visão do jogador: a equipe da Redação cadastrada pelo Editor-Chefe, somente leitura. */
export function NewspaperTeam({staff,loading=false}:{staff:(NewspaperStaffMember&{photo_url?:string|null})[];loading?:boolean}){
 const {t}=useTranslation();
 if(!loading&&staff.length===0)return null;
 return <section className="folha-team" aria-label={t('publicSite.team.title')}>
  <header>
   <p className="newspaper-kicker">{t('publicSite.team.kicker')}</p>
   <h3>{t('publicSite.team.title')}</h3>
  </header>
  {loading?<p role="status">{t('publicSite.team.loading')}</p>:
   <ul className="folha-team-list">{orderStaff(staff).map(m=><li key={m.id} className="folha-team-card">
    <StaffPhoto id={m.id} path={m.photo_path} name={m.name} {...(m.photo_url?{src:m.photo_url}:{})}/>
    <div>
     <strong>{m.name}</strong>
     {m.specialty.trim()&&<span className="folha-team-role">{m.specialty}</span>}
     {m.bio.trim()&&<p>{m.bio}</p>}
    </div>
   </li>)}</ul>}
 </section>;
}
