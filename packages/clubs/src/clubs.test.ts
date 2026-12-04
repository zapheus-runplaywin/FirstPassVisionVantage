import { describe, expect, it } from 'vitest';
import listed from '../clubs.json';
import { clubs, findClub, normaliseClubCode, parseClubs } from './index';

/** The payload of a Supabase key, to check which role it signs in as and for which project. */
function keyPayload(key: string): { role?: unknown; ref?: unknown } {
  const { atob } = globalThis as unknown as { atob: (s: string) => string };
  return JSON.parse(atob(key.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')));
}

describe('club lookup', () => {
  const list = parseClubs([{ code: 'wct 1', name: 'West Coast Thunder', supabaseUrl: 'https://x.supabase.co', anonKey: 'k' }]);

  it('normalises the codes in a list', () => {
    expect(list).toEqual([{ code: 'WCT1', name: 'West Coast Thunder', supabaseUrl: 'https://x.supabase.co', anonKey: 'k' }]);
  });

  it('finds a club whatever the case and spacing typed', () => {
    expect(findClub(' w c t 1 ', list)?.name).toBe('West Coast Thunder');
    expect(findClub('nope', list)).toBeNull();
    expect(findClub(null, list)).toBeNull();
    expect(findClub('', list)).toBeNull();
  });

  it('skips entries missing anything an app needs', () => {
    expect(parseClubs([{ code: 'A', name: 'A', supabaseUrl: 'u' }, null, { code: 'b', name: 'B', supabaseUrl: 'u', anonKey: 'k' }])).toEqual([
      { code: 'B', name: 'B', supabaseUrl: 'u', anonKey: 'k' },
    ]);
    expect(parseClubs(undefined)).toEqual([]);
    expect(parseClubs({})).toEqual([]);
  });

  it('normalises codes', () => {
    expect(normaliseClubCode(' ab c\t1 ')).toBe('ABC1');
  });
});

describe('the clubs in clubs.json', () => {
  const raw = listed as unknown[];

  // Without a list the club code box never shows, so a build cannot sign in.
  it('list at least one club, all complete, including West Coast Thunder', () => {
    expect(clubs.length).toBeGreaterThan(0);
    expect(clubs).toHaveLength(raw.length);
    expect(findClub('thunder')?.name).toBe('West Coast Thunder');
  });

  it('have codes of capitals and digits only, each used once', () => {
    for (const c of raw as { code: string }[]) expect(c.code).toMatch(/^[A-Z0-9]+$/);
    expect(new Set(clubs.map((c) => c.code)).size).toBe(clubs.length);
  });

  it('each have their own database: a Supabase address used by no other club', () => {
    for (const c of clubs) expect(c.supabaseUrl).toMatch(/^https:\/\/[a-z0-9]+\.supabase\.co$/);
    expect(new Set(clubs.map((c) => c.supabaseUrl)).size).toBe(clubs.length);
  });

  it('hold only public anon keys, never a service key', () => {
    for (const c of clubs) expect(keyPayload(c.anonKey).role).toBe('anon');
  });

  it('hold the key of the club’s own project, not another club’s', () => {
    for (const c of clubs) expect(`https://${String(keyPayload(c.anonKey).ref)}.supabase.co`).toBe(c.supabaseUrl);
  });
});
