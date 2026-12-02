// Validadores de formato compartilhados (fonte única). Cada módulo importa daqui
// em vez de redeclarar a mesma expressão.
/** SHA-256 em hexadecimal minúsculo. */
export const HEX64=/^[a-f0-9]{64}$/;
/** UUID canônico (qualquer versão). */
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** ID de documento Firestore: 1–128 caracteres, sem barra nem caracteres de controle. */
export const DOC_ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
