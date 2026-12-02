/** Label-aware grid on each side avoids the crowded poles of a small circle. */
export function politicalLayout(keys:string[], scores:ReadonlyMap<string,number>, polar:boolean){
  const positive=keys.filter(k=>(scores.get(k)??0)>=0);
  const negative=keys.filter(k=>(scores.get(k)??0)<0);
  const columns=polar?[negative,positive]:[keys.filter((_,i)=>i%2===0),keys.filter((_,i)=>i%2===1)];
  return columns.flatMap((group,side)=>group.map((key,i)=>({key,
    x:side===0?165-240*Math.floor(i/6):735+240*Math.floor(i/6),
    y:264+(i%6-(Math.min(6,group.length-Math.floor(i/6)*6)-1)/2)*110,
  })));
}
