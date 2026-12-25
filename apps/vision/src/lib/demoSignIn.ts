import { isDemoClub, type ClubEntry } from './clubs';
import { clientFor } from './supabase';

/**
 * Store reviewers and testers sign in to the demo club with a demo account's
 * email and password. Refused for every other club before anything is sent.
 */
export async function signInToDemoClub(club: ClubEntry | null | undefined, email: string, password: string): Promise<void> {
  if (!club || !isDemoClub(club)) throw new Error('Only the demo club signs in with a password.');
  const address = email.trim().toLowerCase();
  if (!address || !password) throw new Error("Enter the demo account's email and password.");
  const { error } = await clientFor(club).auth.signInWithPassword({ email: address, password });
  if (!error) return;
  if (error.status === 400) throw new Error("That email and password don't match a demo account.");
  throw new Error("Couldn't sign in to the demo club. Please try again.");
}
