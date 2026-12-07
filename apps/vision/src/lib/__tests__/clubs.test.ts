import { describe, expect, it } from 'vitest';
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
