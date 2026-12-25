import { afterEach, describe, expect, it, vi } from 'vitest';
import { clubs as shared } from '@firstpass/clubs';
import app from '../../../app.json';
import { clubs, findClub } from '../clubs';

// The list and its checks are in packages/clubs. Here: this app uses that
// list and keeps none of its own, so Vantage and Vision can't disagree about
// which database a club code means.
describe('clubs', () => {
  it('are the one shared list', () => {
    expect(clubs).toBe(shared);
    expect(findClub(' thunder ')?.name).toBe('West Coast Thunder');
  });

  it('are not listed in app.json any more', () => {
    expect((app.expo as { extra?: { clubs?: unknown } }).extra?.clubs).toBeUndefined();
  });
});

describe('the demo club', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  const build = async (url: string, key: string) => {
    vi.stubEnv('EXPO_PUBLIC_DEMO_CLUB_URL', url);
    vi.stubEnv('EXPO_PUBLIC_DEMO_CLUB_ANON_KEY', key);
    vi.resetModules();
    return import('../clubs');
  };

  it('is listed in a build given its two variables, beside the real clubs', async () => {
    const built = await build('https://demo.supabase.co', 'k');
    expect(built.clubs).toHaveLength(shared.length + 1);
    expect(built.findClub('demo')).toMatchObject({ name: 'Perth Pumpkins', supabaseUrl: 'https://demo.supabase.co' });
    expect(built.isDemoClub(built.findClub('demo'))).toBe(true);
    expect(built.isDemoClub(built.findClub('thunder'))).toBe(false);
  });

  it('is not in a build without them, such as Vision on the web, or with one pointing at a real club', async () => {
    expect((await build('', '')).findClub('DEMO')).toBeNull();
    expect((await build(shared[0]!.supabaseUrl, 'k')).findClub('DEMO')).toBeNull();
  });
});
