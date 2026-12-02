
export const SPY_AGENT_UPGRADES={
 forged_documents:{name:'Documentos falsificados',cost:1,description:'Diminui em um grau a gravidade da falha descoberta, aumentando a possibilidade de fuga.'},
 ace_in_the_hole:{name:'Uma carta na manga',cost:1,description:'O agente não pode morrer por descoberta; qualquer resultado de morte se converte em prisão.'},
} as const;
export type SpyAgentUpgrade=keyof typeof SPY_AGENT_UPGRADES;
