/** Provider-neutral seam for the bearer token the app sends to server functions.
 * Default stays Supabase; nothing here is wired into src/start.ts yet. */
export interface AuthTokenProvider {
  getToken(): Promise<string | null>;
}
