import type { ActionPayload, GameConfig, GameEvent, Team } from '@firstpass/schema';
import { describe, expect, it } from 'vitest';
import { deriveGame, nextPeriodDefaults } from './game';

/*
 * EVT-14: centre passes alternate between the teams throughout the game, whoever scores. Until
 * 12 December 2026 the engine gave the next one to the team that conceded, which is the Fast5 rule.
 */

const Q = 10 * 60_000;
const config: GameConfig = { us: 'Hawks', them: 'Kestrels', quarterMs: Q, q1AttackEnd: 'right', firstCentrePass: 'us' };

function log() {
  let seq = 0;
  let clock = Q;
  const events: GameEvent[] = [];
  const ev = (type: GameEvent['type'], payload: object): GameEvent => {
    seq++;
    const event = { id: `c${seq}`, gameId: 'g', stream: 'primary', seq, type, payload, recordedAt: '2026-12-12T02:00:00Z' } as GameEvent;
    events.push(event);
    return event;
  };
  const act = (period: number, a: Partial<ActionPayload> & Pick<ActionPayload, 'team' | 'action'>) => {
    clock -= 10_000;
    return ev('action', { period, clockMs: clock, player: null, ...a });
  };
  const game = {
    events,
    start: (period: number, centrePass: Team) => {
      clock = Q;
      return ev('period_start', { period, clockMs: Q, attackEnd: 'right', centrePass, mode: 'core' });
    },
    end: (period: number) => ev('period_end', { period, clockMs: 0 }),
    receive: (team: Team, period = 1) => act(period, { team, action: 'Receive' }),
    goal: (team: Team, period = 1) => act(period, { team, action: 'Goal', player: team === 'us' ? 'GS' : null }),
    act,
    remove: (target: GameEvent) => ev('correction', { target: target.id, op: 'delete' }),
    state: () => deriveGame(config, events),
    /** Who the app says takes the centre pass that is waiting. */
    waiting: () => {
      const s = deriveGame(config, events);
      return s.centrePassPending ? s.nextCentrePass : null;
    },
  };
  return game;
}

describe('centre passes alternate (EVT-14)', () => {
  it('gives the next centre pass to the other team, not to the team that conceded', () => {
    const g = log();
    g.start(1, 'us');
    expect(g.waiting()).toBe('us');
    g.receive('us');
    g.goal('us');
    expect(g.waiting()).toBe('them');
    // They take their centre pass, we win the ball and score again: it is our turn, though they conceded.
    g.receive('them');
    g.act(1, { team: 'us', action: 'Won it', player: 'GD' });
    g.goal('us');
    expect(g.waiting()).toBe('us');
    g.receive('us');
    g.goal('us');
    expect(g.waiting()).toBe('them');
    expect(g.state().score).toEqual({ us: 3, them: 0 });
  });

  it('takes turns through a whole run of goals, so each team has had half of them', () => {
    const g = log();
    g.start(1, 'them');
    const taken: Team[] = [];
    const scorers: Team[] = ['us', 'us', 'us', 'them', 'us', 'them', 'them', 'us'];
    for (const scorer of scorers) {
      const turn = g.waiting()!;
      taken.push(turn);
      g.receive(turn);
      if (turn !== scorer) g.act(1, { team: scorer, action: 'Won it', player: scorer === 'us' ? 'C' : null });
      g.goal(scorer);
    }
    expect(taken).toEqual(['them', 'us', 'them', 'us', 'them', 'us', 'them', 'us']);
    expect(g.state().centrePass).toMatchObject({ us: { received: 4 }, them: { received: 4 } });
  });

  it('says whose turn is next while the ball is in play', () => {
    const g = log();
    g.start(1, 'us');
    g.receive('us');
    expect(g.state()).toMatchObject({ centrePassPending: false, nextCentrePass: 'them' });
    g.act(1, { team: 'us', action: 'Lost it', player: 'WA' });
    expect(g.state()).toMatchObject({ centrePassPending: false, nextCentrePass: 'them' });
  });

  it('still alternates when only the goals are recorded', () => {
    const g = log();
    g.start(1, 'us');
    g.goal('us');
    expect(g.waiting()).toBe('them');
    g.goal('us');
    expect(g.waiting()).toBe('us');
    g.goal('them');
    expect(g.waiting()).toBe('them');
  });

  it('counts a centre pass that was won or lost before anyone received it', () => {
    const g = log();
    g.start(1, 'us');
    // Our centre pass is intercepted and they score: we had our turn, so the next one is theirs.
    g.act(1, { team: 'them', action: 'Won it' });
    expect(g.state()).toMatchObject({ centrePassPending: false, nextCentrePass: 'them' });
    g.goal('them');
    expect(g.waiting()).toBe('them');
    g.act(1, { team: 'them', action: 'Lost it' });
    g.goal('us');
    expect(g.waiting()).toBe('us');
  });

  it('follows the team that really took it when that is not the team expected', () => {
    const g = log();
    g.start(1, 'us');
    // The setup said us, but they took the first centre pass: the order carries on from what happened.
    g.receive('them');
    expect(g.state().nextCentrePass).toBe('us');
    g.goal('them');
    expect(g.waiting()).toBe('us');
  });

  it('carries on across a break: the other team starts the next quarter when play was on', () => {
    const g = log();
    g.start(1, 'us');
    g.receive('us');
    g.goal('us');
    g.receive('them');
    g.end(1);
    expect(nextPeriodDefaults(g.state())).toMatchObject({ period: 2, centrePass: 'us' });
  });

  it('keeps a centre pass that was not taken before the quarter ended for the same team', () => {
    const g = log();
    g.start(1, 'us');
    g.receive('us');
    g.goal('us');
    g.end(1);
    expect(nextPeriodDefaults(g.state())).toMatchObject({ period: 2, centrePass: 'them' });
  });

  it('starts a quarter with the team the statistician confirmed, and alternates from there', () => {
    const g = log();
    g.start(1, 'us');
    g.receive('us');
    g.goal('us');
    g.end(1);
    // The statistician flips the suggestion at the break.
    g.start(2, 'us');
    expect(g.waiting()).toBe('us');
    g.receive('us', 2);
    g.goal('them', 2);
    expect(g.waiting()).toBe('them');
  });

  it('puts the order back when a goal is deleted', () => {
    const g = log();
    g.start(1, 'us');
    g.receive('us');
    const goal = g.goal('us');
    expect(g.waiting()).toBe('them');
    g.remove(goal);
    expect(g.state()).toMatchObject({ centrePassPending: false, nextCentrePass: 'them', score: { us: 0, them: 0 } });
  });

  it('leaves the centre pass figures of a game recorded before the change as they were', () => {
    // A game recorded under the old rule: the statistician tapped the team that took each centre pass.
    const g = log();
    g.start(1, 'us');
    g.receive('us');
    g.goal('us');
    g.receive('them');
    g.act(1, { team: 'us', action: 'Won it', player: 'GK' });
    g.goal('us');
    g.receive('us');
    g.goal('us');
    const s = g.state();
    expect(s.centrePass).toEqual({ us: { received: 2, goals: 2 }, them: { received: 1, goals: 0 } });
    expect(s.quarters[1]).toMatchObject({ us: 3, them: 0, centrePasses: 2, centrePassGoals: 2 });
  });
});
