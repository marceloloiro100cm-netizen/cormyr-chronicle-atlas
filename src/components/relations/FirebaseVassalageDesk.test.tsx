import {describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,within} from '@testing-library/react';
import {FirebaseVassalageDesk} from './FirebaseVassalageDesk';
import {FirebaseHouseVassalagePublic} from './FirebaseHouseVassalagePublic';

const houses=[
  {id:'phelles',name:'Phelles',parentHouseId:null,hierarchyKind:'crown'},
  {id:'vaylan',name:'Vaylan',parentHouseId:'phelles',hierarchyKind:'regional'},
  {id:'arcantlet',name:'Arcantlet',parentHouseId:'vaylan',hierarchyKind:'documented'},
  {id:'tathcrown',name:'Tathcrown',parentHouseId:'vaylan',hierarchyKind:'documented'},
];
const base={houses,ties:[],sheetBusy:false,sheetError:'',suzerains:null,suzerainBusy:false,
  suzerainError:'',onReadSuzerains:()=>{},onFocus:()=>{},onOpenPacts:()=>{},onOpenMap:()=>{}};

describe('Vassalagem unificada do Narrador',()=>{
  it('mostra o acervo como fonte única e a divergência da ficha',()=>{
    render(<FirebaseVassalageDesk {...base} focusId="vaylan" sheetCoverage="operational"
      sheetVassals={[{id:'v1',name:'Arcantlet',status:'approved',loyalty:'loyal',linkedHouseId:'arcantlet'}]}/>);
    expect(screen.getByText(/Fonte única:/)).toBeInTheDocument();
    expect(screen.getByText('1 divergência(s)')).toBeInTheDocument();
    expect(screen.getByText('Ficha confere')).toBeInTheDocument();
    expect(screen.getByText('Falta na ficha')).toBeInTheDocument();
    expect(screen.getByText('Lealdade na ficha: leal')).toBeInTheDocument();
  });
  it('pacto antigo que contradiz o acervo pede decisão e leva a Pactos',()=>{
    const onOpenPacts=vi.fn();
    render(<FirebaseVassalageDesk {...base} focusId="arcantlet" sheetCoverage={null} sheetVassals={null}
      onOpenPacts={onOpenPacts} ties={[{id:'t1',source:{kind:'house',id:'phelles'},
        target:{kind:'house',id:'arcantlet'},tieType:'vassalage',status:'active',title:'Juramento antigo'}]}/>);
    const box=screen.getByRole('heading',{name:'Fora do acervo — precisa de decisão'}).parentElement!;
    expect(within(box).getByText('Arcantlet → Phelles')).toBeInTheDocument();
    fireEvent.click(within(box).getByRole('button',{name:'Pactos e favores'}));
    expect(onOpenPacts).toHaveBeenCalled();
    expect(screen.getByText(/Pactos antigos de vassalagem que contradizem o acervo \(1\)/)).toBeInTheDocument();
  });
});

describe('Vassalagem pública da Casa',()=>{
  it('lista suserano e vassalos do acervo e prepara contestação',()=>{
    const onContest=vi.fn();
    render(<FirebaseHouseVassalagePublic houseId="vaylan" onContest={onContest}/>);
    expect(screen.getByRole('button',{name:'Phelles'})).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Arcantlet'})).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button',{name:'Contestar'})[0]!);
    expect(onContest).toHaveBeenCalledWith(expect.objectContaining({targetHouseId:'phelles'}));
  });
});
