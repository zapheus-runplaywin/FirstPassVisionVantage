import { clubs, type ClubEntry } from './index';

/*
 * The demo club, the Perth Pumpkins, as in FirstPass HQ (HQ's SIGN-8): made-up
 * people only, for store reviewers and testers, and the one club that signs in
 * with an email and password. It is not in clubs.json: an app lists it only in
 * a build given its address and public key.
 */

/** What reviewers and testers type as the club code. */
export const DEMO_CLUB_CODE = 'DEMO';

/** The demo club from a build's two variables, or null when either is missing. */
export function demoClubFrom(env: { url?: string; anonKey?: string }): ClubEntry | null {
  if (!env.url || !env.anonKey) return null;
  return { code: DEMO_CLUB_CODE, name: 'Perth Pumpkins', supabaseUrl: env.url, anonKey: env.anonKey, demo: true };
}

const sameProject = (a: string, b: string) => a.trim().replace(/\/+$/, '').toLowerCase() === b.trim().replace(/\/+$/, '').toLowerCase();

/**
 * The real clubs, then the demo club. A demo entry pointing at a real club's
 * project, or a code already taken, is left out, so a mistyped variable can
 * never put a password box in front of a real club.
 */
export function withDemoClub(real: readonly ClubEntry[], demo: ClubEntry | null): readonly ClubEntry[] {
  if (!demo || real.some((c) => c.code === demo.code || sameProject(c.supabaseUrl, demo.supabaseUrl))) return real;
  return [...real, demo];
}

/** Whether a club signs in with an email and password: the demo club only, never a club in clubs.json or its project. */
export function isDemoClub(club: ClubEntry | null | undefined): boolean {
  return (
    club?.demo === true &&
    club.code === DEMO_CLUB_CODE &&
    !clubs.some((c) => c.code === club.code || sameProject(c.supabaseUrl, club.supabaseUrl))
  );
}
