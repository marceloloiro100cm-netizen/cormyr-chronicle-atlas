import {afterEach,it,expect} from 'vitest';
import {cleanup,render,screen,fireEvent} from '@testing-library/react';
import {useState} from 'react';
import {DiplomaticNavigation} from './DiplomaticNavigation';
afterEach(cleanup);
it('mantém histórico e divulgação acessíveis em quatro áreas',()=>{
 function Harness(){const [tab,setTab]=useState('mapa');return <DiplomaticNavigation tab={tab} onChange={setTab}
 tabs={['mapa','relacoes','vassalagens','pactos','prazos','entidades','consequencias','sinais','historico','divulgacoes'].map(key=>({key,label:key}))}/>;}
 render(<Harness/>);
 expect(screen.getByRole('navigation',{name:'Áreas da Teia de Relações'}).querySelectorAll('button')).toHaveLength(4);
 fireEvent.click(screen.getByRole('button',{name:'Chancelaria'}));
 fireEvent.click(screen.getByRole('button',{name:'historico'}));
 expect(screen.getByRole('button',{name:'historico'})).toHaveAttribute('aria-current','page');
 expect(screen.getByRole('button',{name:'divulgacoes'})).toBeInTheDocument();
});
