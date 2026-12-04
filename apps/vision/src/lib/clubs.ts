/*
 * Every club has its own FirstPass database (the same one FirstPass HQ uses),
 * picked by its club code. The list is the one in @firstpass/clubs
 * (packages/clubs/clubs.json), which Vantage reads too, so a code means the
 * same database in both apps. To add a club, add it there: nothing in this
 * app names a club.
 */
export { clubs, findClub, normaliseClubCode, parseClubs, type ClubEntry } from '@firstpass/clubs';
