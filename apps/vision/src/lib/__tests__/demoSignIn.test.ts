import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clubs as shared, demoClubFrom } from '@firstpass/clubs';

/* The demo club's email and password sign-in: for the demo club only, never a real club. */

const signInWithPassword = vi.hoisted(() => vi.fn());
const clientFor = vi.hoisted(() => vi.fn());
vi.mock('../supabase', () => ({ clientFor }));

const { signInToDemoClub } = await import('../demoSignIn');
const demo = demoClubFrom({ url: 'https://demo.supabase.co', anonKey: 'k' })!;

beforeEach(() => {
  signInWithPassword.mockReset().mockResolvedValue({ error: null });
  clientFor.mockReset().mockReturnValue({ auth: { signInWithPassword } });
});

describe('signInToDemoClub', () => {
  it('signs in to the demo club with the email trimmed and in lower case, and the password as typed', async () => {
    await signInToDemoClub(demo, ' HeadCoach@Demo.FirstPass.example ', 'pass word ');
    expect(clientFor).toHaveBeenCalledWith(demo);
    expect(signInWithPassword).toHaveBeenCalledWith({ email: 'headcoach@demo.firstpass.example', password: 'pass word ' });
  });

  it.each([
    ['a real club', shared[0]!],
    ['a real club given the demo flag', { ...shared[0]!, demo: true as const }],
    ['no club', null],
  ])('never sends a password to %s', async (_label, club) => {
    await expect(signInToDemoClub(club, 'headcoach@demo.firstpass.example', 'secret')).rejects.toThrow('Only the demo club');
    expect(clientFor).not.toHaveBeenCalled();
  });

  it.each([
    ['', 'secret'],
    ['  ', 'secret'],
    ['headcoach@demo.firstpass.example', ''],
  ])('asks for both the email and the password (%j, %j)', async (email, password) => {
    await expect(signInToDemoClub(demo, email, password)).rejects.toThrow('Enter the demo account');
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it('says a wrong password plainly, and to try again for anything else', async () => {
    signInWithPassword.mockResolvedValue({ error: { status: 400 } });
    await expect(signInToDemoClub(demo, 'a@b.example', 'x')).rejects.toThrow("don't match a demo account");
    signInWithPassword.mockResolvedValue({ error: { status: 0 } });
    await expect(signInToDemoClub(demo, 'a@b.example', 'x')).rejects.toThrow('Please try again');
  });
});
