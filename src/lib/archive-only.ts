/**
 * Temporary hard stop for the 15/11/2026 Lovable Cloud exit.
 *
 * This is deliberately a code-controlled switch. Do not disable until Firebase
 * Auth, Firestore, Storage permissions and real-role E2E tests pass in production.
 * Archive content in public/cormyr/ remains served as static assets.
 */
export const CORMYR_ARCHIVE_ONLY = true as const;

/**
 * Exact router carve-out for the Firebase-only public login, one-time
 * password-reset form and server-verified pilot page. These routes do not
 * grant authorization and do not open any legacy server functions.
 */
export function isFirebasePilotPage(pathname: string): boolean {
  return pathname === '/firebase-access' ||
    pathname === '/auth' ||pathname === '/reset-password';
}

/** Página pública do jornal (A Folha Sem Selo) para visitantes sem conta.
 * Lê só a API pública /api/public/newspaper, que devolve edições publicadas.
 */
export function isPublicReaderPage(pathname: string): boolean {
  return pathname === '/jornal';
}

/** Página do jogo Guerras Cormyrianas. Ela não autoriza nada: o servidor confere o
 * acesso antes de entregar qualquer arquivo de /jogo ou dado da conta. */
export function isGamePage(pathname: string): boolean {
  return pathname === '/guerras-cormyrianas';
}

/** Legacy player bookmarks route to Firebase; never to the retired backend.
 * /auth is now a real Firebase-only login form and is NOT redirected.
 */
export function shouldRedirectToFirebasePilot(pathname: string): boolean {
  return pathname === '/jogadores';
}

/** Tested boundary for server calls that still target legacy services. */
export function shouldBlockLegacyRequest(pathname: string, handlerType?: string): boolean {
  if (!CORMYR_ARCHIVE_ONLY) return false;
  // This separate Firebase Cloud endpoint enforces Admin Auth, per-house scope
  // and a server-only feature flag. All legacy and emulator APIs remain blocked.
  if ((pathname === '/api/firebase-cloud-read' ||
       // Original council adapter: verifies Firebase ID token and current
       // House/profile scope on every request, including operational writes.
       pathname === '/api/firebase-workspace' ||
       pathname === '/api/firebase-cloud-mail' ||
       // Diplomatic Teia: Narrator-only Firebase Auth/Admin route, no GET,
       // no browser Firestore access and no Supabase fallback.
       pathname === '/api/firebase-cloud-relations' ||
       // Public, allowlisted heraldic token images only; no campaign data.
       pathname === '/api/firebase-relations-token' ||
       // Firebase narrator-only pending week proposal; never a calendar publish.
       pathname === '/api/firebase-narrator-week' ||
       // Activation is its own Firebase-only, narrator-authenticated route.
       // The route is gated in apphosting.yaml and revalidates the original
       // House sheet inside Firestore before each create-only transaction.
       pathname === '/api/firebase-house-activation' ||
       pathname === '/api/firebase-house-create' ||
       pathname === '/api/firebase-regional-mail-sync' ||
       // Migrated endpoints retain their own feature flags, Firebase Auth
       // and transaction-level scope checks. Routing is not write approval.
       pathname === '/api/firebase-accounts' ||
       pathname === '/api/firebase-house-source' ||
       pathname === '/api/firebase-house-operation' ||
       pathname === '/api/firebase-house-rules' ||
       pathname === '/api/firebase-private-media' ||
       pathname === '/api/firebase-cloud-newspaper' ||
       // Staff photo write has its own Firebase-only editor authentication.
       pathname === '/api/firebase-newspaper-staff-photo' ||
       // Editorial media upload/read: same-origin Firebase Auth, per-profile
       // access, validated bytes and private Storage are enforced by its route.
       // This exact carve-out does not permit legacy or nested media APIs.
       pathname === '/api/firebase-newspaper-media' ||
       // These four are READ ONLY, with separate runtime flags, Firebase
       // token validation, strict per-House access and deny-by-default rules.
       pathname === '/api/firebase-cloud-house-quote' ||
       pathname === '/api/firebase-operational-economy' ||
       pathname === '/api/firebase-house-reconciliation-audit' ||
       pathname === '/api/firebase-treasury-audit' ||
       pathname === '/api/public/gm-content' ||
       // Public newspaper: published editions only, own feature flag and
       // anonymous per-device read counter; never drafts, mail or Houses.
       pathname === '/api/public/newspaper' ||
       // Cartas à Redação: GET só cartas aprovadas; POST entra na fila de
       // revisão, com cotas por visitante e por dia; mesma chave e aprovação.
       pathname === '/api/public/newspaper-letters' ||
       // Exact, GET-only Firebase media routes. Their handlers verify a
       // published edition / public staff membership, snapshot and Storage
       // reference server-side; arbitrary object keys remain inaccessible.
       pathname === '/api/public/newspaper-image' ||
       pathname === '/api/public/newspaper-staff-photo' ||
       // 20/11/2026 (pedido do proprietário): rotas Firebase que já têm chave
       // própria, Firebase Auth ou segredo do agendador. Cada uma continua
       // falhando fechada (503) sem a chave, o runtime aprovado ou o bucket.
       pathname === '/api/public/time' ||
       // GET-only public projection, including only separately approved events.
       pathname === '/api/public/calendar-events' ||
       pathname === '/api/public/catalog' ||
       pathname === '/api/public/translations' ||
       // Public House gallery index: Firebase-only, independently approved
       // per-House metadata; legacy request middleware must not intercept.
       pathname === '/api/public/house-gallery' ||
       pathname === '/api/public/gallery-image' ||
       pathname === '/api/public/jobs/drive-sync' ||
       // Guerras Cormyrianas: conta do jogo e entrada (mesma ficha de acesso ativa do
       // Conselho, coleções próprias) e estado público só com ligado ou desligado.
       pathname === '/api/firebase-game' ||
       pathname === '/api/firebase-game-session' ||
       pathname === '/api/public/game-status' ||
       pathname === '/api/firebase-cloud-treasury' ||
       pathname === '/api/firebase-cloud-construction') && handlerType !== 'serverFn') return false;
  return handlerType === 'serverFn' ||
    pathname === '/mcp' ||
    pathname === '/.well-known/oauth-protected-resource' ||
    pathname === '/api' ||
    pathname.startsWith('/api/');
}

export const ARCHIVE_UNAVAILABLE_MESSAGE =
  'Conselho em manutenção. Os dados históricos estão preservados para a migração ao Atlas.' as const;
