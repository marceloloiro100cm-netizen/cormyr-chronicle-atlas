import {DEFAULT_LOCALE, normalizeLocale, type SupportedLocale} from './locale';

/**
 * Reader-facing text for error codes. Servers answer with codes
 * (`{error: 'access_denied'}`); this table is the only place that turns a
 * code into a sentence, in each interface language. Portuguese is the
 * reviewed reference wording; never show raw provider text instead.
 */
const ERROR_MESSAGES = {
  session_expired: {
    pt: 'Sessão expirada.',
    en: 'Your session has expired.',
    es: 'La sesión ha caducado.',
    de: 'Die Sitzung ist abgelaufen.',
  },
  access_denied: {
    pt: 'Acesso não autorizado.',
    en: 'Access not authorized.',
    es: 'Acceso no autorizado.',
    de: 'Zugriff nicht erlaubt.',
  },
  access_denied_house: {
    pt: 'Acesso não autorizado para esta operação. Confira a conta e a permissão da Casa.',
    en: 'Access not authorized for this action. Check the account and the House permission.',
    es: 'Acceso no autorizado para esta operación. Revisa la cuenta y el permiso de la Casa.',
    de: 'Für diese Aktion nicht berechtigt. Prüfe das Konto und die Berechtigung des Hauses.',
  },
  reply_not_authorized: {
    pt: 'Esta resposta não foi autorizada para o destinatário e o fio selecionados. Atualize a caixa e confira a última mensagem recebida.',
    en: 'This reply is not authorized for the selected recipient and thread. Refresh the inbox and check the latest message received.',
    es: 'Esta respuesta no está autorizada para el destinatario y el hilo seleccionados. Actualiza la bandeja y revisa el último mensaje recibido.',
    de: 'Diese Antwort ist für den gewählten Empfänger und Verlauf nicht erlaubt. Aktualisiere den Posteingang und prüfe die zuletzt erhaltene Nachricht.',
  },
  private_media_reference_denied: {
    pt: 'A imagem anexada não pertence à sessão atual ou não foi confirmada no armazenamento privado. Remova e anexe novamente.',
    en: 'The attached image does not belong to this session or was not confirmed in private storage. Remove it and attach it again.',
    es: 'La imagen adjunta no pertenece a esta sesión o no se confirmó en el almacenamiento privado. Quítala y adjúntala de nuevo.',
    de: 'Das angehängte Bild gehört nicht zu dieser Sitzung oder wurde im privaten Speicher nicht bestätigt. Entferne es und hänge es erneut an.',
  },
  recipient_not_allowed: {
    pt: 'Esta conta não pode responder como o destinatário indicado pela conversa.',
    en: 'This account cannot reply as the recipient named in the conversation.',
    es: 'Esta cuenta no puede responder como el destinatario indicado en la conversación.',
    de: 'Dieses Konto kann nicht als der im Verlauf genannte Empfänger antworten.',
  },
  stale_record: {
    pt: 'A data ou o registro mudou. Atualize a página e confira a semana do HUB antes de repetir.',
    en: 'The date or the record has changed. Refresh the page and check the HUB week before trying again.',
    es: 'La fecha o el registro cambió. Actualiza la página y revisa la semana del HUB antes de repetir.',
    de: 'Datum oder Eintrag hat sich geändert. Lade die Seite neu und prüfe die HUB-Woche, bevor du es erneut versuchst.',
  },
  mail_priority_limit: {
    pt: 'Você já usou todas as prioridades desta semana. É possível negligenciar missivas recebidas; novas ações ao Narrador só na próxima semana.',
    en: 'You have used all of your priorities this week. New actions to the Narrator must wait until next week.',
    es: 'Ya usaste todas tus prioridades de esta semana. Las nuevas acciones al Narrador deben esperar a la próxima semana.',
    de: 'Du hast alle Prioritäten dieser Woche verbraucht. Neue Aktionen an den Erzähler sind erst nächste Woche möglich.',
  },
  action_priority_required: {
    pt: 'Escolha Prioridade ou Negligenciado antes de enviar ao Narrador.',
    en: 'Choose Priority or Neglected before sending to the Narrator.',
    es: 'Elige Prioridad o Desatendido antes de enviar al Narrador.',
    de: 'Wähle Priorität oder Vernachlässigt, bevor du an den Erzähler sendest.',
  },
  mail_priority_group_unassigned: {
    pt: 'Esta Casa ainda não tem grupo de narração definido. Consulte o Narrador.',
    en: 'This House has no narration group yet. Contact the Narrator.',
    es: 'Esta Casa aún no tiene grupo de narración. Consulta al Narrador.',
    de: 'Dieses Haus hat noch keine Erzählergruppe. Wende dich an den Erzähler.',
  },
  weekly_mail_limit: {
    pt: 'Limite de missivas desta semana atingido.',
    en: 'This week’s letter limit has been reached.',
    es: 'Se alcanzó el límite de misivas de esta semana.',
    de: 'Das Briefkontingent dieser Woche ist erreicht.',
  },
  ledger_export_too_large: {
    pt: 'O histórico ultrapassa 1.000 lançamentos. A exportação integral exige paginação homologada; nenhum arquivo parcial foi gerado.',
    en: 'The history has more than 1,000 entries. A full export needs approved paging; no partial file was created.',
    es: 'El historial supera los 1.000 asientos. La exportación completa requiere paginación aprobada; no se generó ningún archivo parcial.',
    de: 'Der Verlauf hat mehr als 1.000 Einträge. Ein vollständiger Export braucht freigegebene Seitenaufteilung; es wurde keine Teildatei erzeugt.',
  },
  mail_mode_unavailable: {
    pt: 'Esta modalidade de missiva ainda não está disponível no Atlas (por exemplo, múltiplos destinatários, rascunho, agendamento ou vínculos). Nada foi enviado.',
    en: 'This kind of letter is not available in the Atlas yet (for example several recipients, drafts, scheduling or links). Nothing was sent.',
    es: 'Este tipo de misiva aún no está disponible en el Atlas (por ejemplo, varios destinatarios, borrador, programación o vínculos). No se envió nada.',
    de: 'Diese Briefart ist im Atlas noch nicht verfügbar (zum Beispiel mehrere Empfänger, Entwurf, Planung oder Verknüpfungen). Es wurde nichts gesendet.',
  },
  feature_unavailable: {
    pt: 'Esta função ainda não está disponível no Atlas. Nada foi alterado.',
    en: 'This feature is not available in the Atlas yet. Nothing was changed.',
    es: 'Esta función aún no está disponible en el Atlas. No se cambió nada.',
    de: 'Diese Funktion ist im Atlas noch nicht verfügbar. Es wurde nichts geändert.',
  },
  invalid_request: {
    pt: 'Dados da operação inválidos. Confira os campos da missiva.',
    en: 'The request data is invalid. Check the letter’s fields.',
    es: 'Los datos de la operación no son válidos. Revisa los campos de la misiva.',
    de: 'Die Angaben sind ungültig. Prüfe die Felder des Briefes.',
  },
  workspace_unavailable: {
    pt: 'Não foi possível acessar os dados operacionais do Atlas. Tente novamente após a homologação.',
    en: 'The Atlas data could not be reached. Try again after the approval step.',
    es: 'No se pudo acceder a los datos operativos del Atlas. Inténtalo de nuevo tras la homologación.',
    de: 'Die Atlas-Daten waren nicht erreichbar. Versuche es nach der Freigabe erneut.',
  },
  request_timeout: {
    pt: 'A consulta ao Atlas demorou além do limite. Tente novamente.',
    en: 'The Atlas request took too long. Try again.',
    es: 'La consulta al Atlas tardó demasiado. Inténtalo de nuevo.',
    de: 'Die Atlas-Anfrage hat zu lange gedauert. Versuche es erneut.',
  },
} as const satisfies Record<string, Record<SupportedLocale, string>>;

export type ErrorMessageKey = keyof typeof ERROR_MESSAGES;

export function errorMessage(key: ErrorMessageKey, locale: SupportedLocale = activeLocale()): string {
  return ERROR_MESSAGES[key][locale];
}

/** The interface language currently shown (browser only; Portuguese on the server). */
export function activeLocale(): SupportedLocale {
  if (typeof document === 'undefined') return DEFAULT_LOCALE;
  return normalizeLocale(document.documentElement.dataset['uiLocale']) ?? DEFAULT_LOCALE;
}

export const ERROR_MESSAGE_KEYS = Object.keys(ERROR_MESSAGES) as ErrorMessageKey[];
