import type {HierarchyPoint} from './hierarchy-map';
export type HierarchyCamera={x:number;y:number;width:number;height:number};
export const BASE_HIERARCHY_RATIO=900/525;
export function fitHierarchyCamera(points:HierarchyPoint[],ratio=BASE_HIERARCHY_RATIO):HierarchyCamera{
 const aspect=Number.isFinite(ratio)&&ratio>0?ratio:BASE_HIERARCHY_RATIO;
 if(!points.length)return {x:-450,y:-450/aspect,width:900,height:900/aspect};
 const pad=28;
 const loX=Math.min(...points.map(p=>p.x-p.halfWidth))-pad,hiX=Math.max(...points.map(p=>p.x+p.halfWidth))+pad;
 const loY=Math.min(...points.map(p=>p.y-p.top))-pad,hiY=Math.max(...points.map(p=>p.y+p.bottom))+pad;
 const width=Math.max(260,hiX-loX,(hiY-loY)*aspect),height=width/aspect;
 return {x:(loX+hiX-width)/2,y:(loY+hiY-height)/2,width,height};
}
export function resizeHierarchyCamera(v:HierarchyCamera,ratio:number):HierarchyCamera{
 if(!Number.isFinite(ratio)||ratio<=0)return v;
 const width=Math.max(v.width,v.height*ratio),height=width/ratio;
 return {x:v.x+(v.width-width)/2,y:v.y+(v.height-height)/2,width,height};
}
export function zoomHierarchyCamera(v:HierarchyCamera,factor:number,x=.5,y=.5,maxWidth=30000):HierarchyCamera{
 if(!Number.isFinite(factor)||factor<=0)return v;
 const width=Math.max(180,Math.min(Math.max(maxWidth,v.width),v.width/factor)),height=width*v.height/v.width;
 const ax=Math.max(0,Math.min(1,x)),ay=Math.max(0,Math.min(1,y));
 return {x:v.x+(v.width-width)*ax,y:v.y+(v.height-height)*ay,width,height};
}
