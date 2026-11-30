/** Pure SVG camera geometry. The narrator map is 900×525 logical units. */
export type DiplomaticViewport={x:number;y:number;width:number;height:number};
export type DiplomaticPoint={x:number;y:number};
export const BASE_DIPLOMATIC_VIEW:Readonly<DiplomaticViewport>=
  Object.freeze({x:0,y:0,width:900,height:525});
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function zoomDiplomaticView(view:DiplomaticViewport,factor:number,
    anchorX=.5,anchorY=.5):DiplomaticViewport{
  if(!Number.isFinite(factor)||factor<=0)return view;
  const current=900/view.width;
  const zoom=clamp(current*factor,.45,2.6);
  const width=900/zoom,height=525/zoom;
  const x=clamp(anchorX,0,1),y=clamp(anchorY,0,1);
  return {x:view.x+(view.width-width)*x,y:view.y+(view.height-height)*y,width,height};
}
export function panDiplomaticView(view:DiplomaticViewport,dx:number,dy:number):DiplomaticViewport{
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return view;
  return {...view,
    x:clamp(view.x+dx,-650,1550-view.width),
    y:clamp(view.y+dy,-500,1025-view.height)};
}
export function fitDiplomaticView(points:DiplomaticPoint[],padding=105):DiplomaticViewport{
  const valid=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
  if(!valid.length)return {...BASE_DIPLOMATIC_VIEW};
  const xs=valid.map(p=>p.x),ys=valid.map(p=>p.y);
  const minX=Math.min(...xs)-padding,maxX=Math.max(...xs)+padding;
  const minY=Math.min(...ys)-padding,maxY=Math.max(...ys)+padding;
  const zoom=clamp(Math.min(900/Math.max(1,maxX-minX),525/Math.max(1,maxY-minY)),.45,2.6);
  const width=900/zoom,height=525/zoom;
  return {x:(minX+maxX-width)/2,y:(minY+maxY-height)/2,width,height};
}
export function viewportScale(view:DiplomaticViewport){return Math.round(900/view.width*100);}
