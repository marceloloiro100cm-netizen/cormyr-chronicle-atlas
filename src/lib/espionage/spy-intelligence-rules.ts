/** Rules shared by the mission form and the future Dossier view.
 * Degrees are derived only from an adjudicated positive margin; the
 * mission engine and its difficulty remain the single source of truth.
 */
export const SPY_INTELLIGENCE_OBJECTIVES=[
 {id:'house_resources',label:'Recursos da Casa',description:'Sete atributos da Casa nobre.'},
 {id:'army',label:'Exército',description:'Unidades militares da Casa investigada.'},
 {id:'possessions',label:'Posses',description:'Construções, terras e propriedades adquiridas.'},
] as const;
export type SpyIntelligenceObjective=typeof SPY_INTELLIGENCE_OBJECTIVES[number]['id'];
export const SPY_INTELLIGENCE_RESOURCE_KEYS=[
 'defense','influence','lands','law','power','population','wealth',
] as const;
