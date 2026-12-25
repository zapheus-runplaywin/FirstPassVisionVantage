import { describe, expect, it } from 'vitest';
import { clubs, demoClubFrom, findClub, isDemoClub, parseClubs, withDemoClub } from './index';

const demo = demoClubFrom({ url: 'https://demo.supabase.co', anonKey: 'k' })!;
const real = clubs[0]!;

describe('the demo club', () => {
  it('needs both its address and its key', () => {
    expect(demo).toMatchObject({ code: 'DEMO', name: 'Perth Pumpkins', demo: true });
    expect(demoClubFrom({})).toBeNull();
    expect(demoClubFrom({ url: 'https://demo.supabase.co' })).toBeNull();
    expect(demoClubFrom({ url: '', anonKey: 'k' })).toBeNull();
    expect(demoClubFrom({ url: 'https://demo.supabase.co', anonKey: '' })).toBeNull();
  });

  it('is added after the real clubs and found by its code', () => {
    const list = withDemoClub(clubs, demo);
    expect(list).toEqual([...clubs, demo]);
    expect(findClub(' demo ', list)).toBe(demo);
    expect(withDemoClub(clubs, null)).toBe(clubs);
  });

  it('is left out when its address is a real club’s, however it is written', () => {
    for (const supabaseUrl of [real.supabaseUrl, `${real.supabaseUrl}/`, real.supabaseUrl.toUpperCase()]) {
      expect(withDemoClub(clubs, { ...demo, supabaseUrl })).toBe(clubs);
      expect(isDemoClub({ ...demo, supabaseUrl })).toBe(false);
    }
  });

  it('is never a listed club: clubs.json holds no DEMO code and cannot set the flag', () => {
    expect(findClub('DEMO')).toBeNull();
    expect(parseClubs([{ ...real, demo: true }])[0]).not.toHaveProperty('demo');
  });

  it('is the only club that signs in with a password', () => {
    expect(isDemoClub(demo)).toBe(true);
    for (const c of clubs) {
      expect(isDemoClub(c)).toBe(false);
      expect(isDemoClub({ ...c, demo: true })).toBe(false);
      expect(isDemoClub({ ...c, code: 'DEMO', demo: true })).toBe(false);
    }
    const { demo: _flag, ...unflagged } = demo;
    expect(isDemoClub(unflagged)).toBe(false);
    expect(isDemoClub(null)).toBe(false);
  });
});
