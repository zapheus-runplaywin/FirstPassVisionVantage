import listed from '../clubs.json';

/*
 * The one list of clubs FirstPass apps can connect to. Every club has its own
 * FirstPass database (its FirstPass HQ Supabase project), picked by its club
 * code. The list is ../clubs.json: to add a club, add it there and nowhere
 * else. Vantage and Vision both read it from here, so the statistician and
 * the coach always reach the same database for a code.
 *
 * Each anon key is the project's public key (Project Settings > API). It is
 * public by design: row-level security decides what it can reach. Never put
 * a service key here; the tests refuse one.
 */

export interface ClubEntry {
  /** What a person types to find the club: capitals and digits. */
  code: string;
  name: string;
  /** https://<project>.supabase.co */
  supabaseUrl: string;
  anonKey: string;
  /** Only the demo club (demo.ts), never a club in clubs.json. */
  demo?: true;
}

/** Club codes ignore case and spaces. */
export function normaliseClubCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase();
}

/** The complete entries of a list, with their codes normalised. Anything missing a field is dropped. */
export function parseClubs(raw: unknown): ClubEntry[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Partial<ClubEntry>[])
    .filter((c): c is ClubEntry => !!(c && c.code && c.name && c.supabaseUrl && c.anonKey))
    .map((c) => ({ code: normaliseClubCode(c.code), name: c.name, supabaseUrl: c.supabaseUrl, anonKey: c.anonKey }));
}

/** Every club an app can connect to. */
export const clubs: readonly ClubEntry[] = parseClubs(listed);

export function findClub(code: string | null | undefined, list: readonly ClubEntry[] = clubs): ClubEntry | null {
  if (!code) return null;
  const wanted = normaliseClubCode(code);
  return list.find((c) => c.code === wanted) ?? null;
}

export { DEMO_CLUB_CODE, demoClubFrom, isDemoClub, withDemoClub } from './demo';
