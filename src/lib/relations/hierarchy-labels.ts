import type {HierarchyPoint} from './hierarchy-map';
import type {HierarchyCamera} from './hierarchy-camera';
type Rect={left:number;right:number;top:number;bottom:number};
export type OverviewLabel=Rect&{id:string;x:number;y:number;fontSize:number;width:number};
const overlaps=(a:Rect,b:Rect)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
/** At overview scale, place readable screen-sized labels only where the
 * projected space is free. Prefer the selected House, Crown and regional
 * branches; never paint a label across another medal or another label. */
export function layoutOverviewLabels(points:HierarchyPoint[],camera:HierarchyCamera,scale:number,selected:string){
 if(!Number.isFinite(scale)||scale<=0)return [];
 const unit=1/scale,fontSize=11*unit,margin=3*unit,labels:OverviewLabel[]=[];
 const occupied:Rect[]=points.map(p=>{
  const radius=p.depth===0?43:30,extra=p.children?14:2;
  return {left:p.x-radius-2-margin,right:p.x+radius+extra+margin,
   top:p.y-radius-extra-margin,bottom:p.y+radius+2+margin};
 });
 const priority=(p:HierarchyPoint)=>p.id===selected?0:p.depth===0?1:p.regional&&p.depth===1?2:p.depth===1?3:4;
 const candidates=points.filter(p=>p.depth<=1||p.id===selected||scale>=.4)
  .sort((a,b)=>priority(a)-priority(b)||a.id.localeCompare(b.id));
 for(const p of candidates){
  const radius=p.depth===0?43:30,extra=p.children?14:2;
  const width=Math.max(24,Math.min(140,p.labelWidth*.83))*unit;
  const w=width/2+margin,top=12*unit,bottom=4*unit;
  const below=p.y+radius+2+margin*2+top,above=p.y-radius-extra-margin*2-bottom;
  const left=p.x-radius-2-margin*2-w,right=p.x+radius+extra+margin*2+w;
  for(const [x,y] of [[p.x,below],[p.x,above],[right,p.y+4*unit],[left,p.y+4*unit]] as const){
   const box:OverviewLabel={id:p.id,x,y,fontSize,width,left:x-w,right:x+w,top:y-top,bottom:y+bottom};
   if(box.left<camera.x||box.right>camera.x+camera.width||box.top<camera.y||box.bottom>camera.y+camera.height||
      occupied.some(r=>overlaps(r,box)))continue;
   labels.push(box);occupied.push(box);break;
  }
 }
 return labels;
}
