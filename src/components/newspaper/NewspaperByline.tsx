/** A assinatura é opcional: blocos antigos sem autoria mantêm a mesma aparência. */
export function NewspaperByline({block,className='newspaper-byline'}:{
 block:{type:string;byline?:string};className?:string;
}){
 if(!block.byline)return null;
 return <p className={className}>{block.type==='image'?'Desenho por':'Por'} {block.byline}</p>;
}
