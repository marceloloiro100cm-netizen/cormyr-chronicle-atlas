

export function spyLawDifficulty(law:number):number{
 if(!Number.isSafeInteger(law)||law<0||law>100000)
  throw new Error('Lei da Casa inválida para dificuldade de espionagem.');
 return 6+3*Math.floor(Math.max(0,law-30)/5);
}
