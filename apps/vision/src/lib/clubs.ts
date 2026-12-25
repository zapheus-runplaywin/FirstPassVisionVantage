import { clubs as listed, demoClubFrom, findClub as findIn, withDemoClub, type ClubEntry } from '@firstpass/clubs';

/*
 * Every club has its own FirstPass database (the same one FirstPass HQ uses),
 * picked by its club code. The list is the one in @firstpass/clubs
 * (packages/clubs/clubs.json), which Vantage reads too, so a code means the
 * same database in both apps. To add a club, add it there: nothing in this
 * app names a club.
 *
 * A build given the demo club's two variables lists it as well (code DEMO).
 * Each is read by its full name so Expo can build it in.
 */
export const clubs: readonly ClubEntry[] = withDemoClub(
  listed,
  demoClubFrom({ url: process.env.EXPO_PUBLIC_DEMO_CLUB_URL, anonKey: process.env.EXPO_PUBLIC_DEMO_CLUB_ANON_KEY }),
);

export function findClub(code: string | null | undefined): ClubEntry | null {
  return findIn(code, clubs);
}

export { isDemoClub, type ClubEntry } from '@firstpass/clubs';
