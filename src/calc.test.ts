import { describe, expect, test } from 'vitest';

import { EMPTY_PROJECTS, HandInput, scoreHand } from './calc';

const hand = (o: Partial<HandInput>): HandInput => ({
  mode: 'hokm',
  buyer: 'us',
  rawUs: 100,
  kaboot: null,
  projects: { us: { ...EMPTY_PROJECTS }, them: { ...EMPTY_PROJECTS } },
  mult: 1,
  ...o,
});

describe('scoreHand', () => {
  test('hokm made: 100 of 162 → 10 / 6', () => {
    expect(scoreHand(hand({}))).toMatchObject({ ok: true, us: 10, them: 6, outcome: 'made' });
  });
  test('hokm 5 rounds down, 6 rounds up', () => {
    // 85 → 8 abnat, a tie with the opponents' 8, so the buyer fails
    expect(scoreHand(hand({ rawUs: 85 }))).toMatchObject({ us: 0, them: 16, outcome: 'failed' });
    expect(scoreHand(hand({ rawUs: 86 }))).toMatchObject({ us: 9, them: 7, outcome: 'made' });
  });
  test('hokm failed: buyer team gets nothing, opponents get 16', () => {
    expect(scoreHand(hand({ rawUs: 60 }))).toMatchObject({ us: 0, them: 16, outcome: 'failed', winner: 'them' });
  });
  test('sun made: 80 of 130 → 16 / 10', () => {
    expect(scoreHand(hand({ mode: 'sun', rawUs: 80 }))).toMatchObject({ us: 16, them: 10, outcome: 'made' });
  });
  test('sun buyer is them, our 80 means they fail', () => {
    expect(scoreHand(hand({ mode: 'sun', buyer: 'them', rawUs: 80 }))).toMatchObject({
      us: 26,
      them: 0,
      outcome: 'failed',
    });
  });
  test('projects save the buyer and count for their team', () => {
    const projects = { us: { ...EMPTY_PROJECTS, sira: 1 }, them: { ...EMPTY_PROJECTS } };
    // 76 → 8 abnat vs 8; sira +2 makes 10 vs 8
    expect(scoreHand(hand({ rawUs: 76, projects }))).toMatchObject({ us: 10, them: 8, outcome: 'made' });
  });
  test('failed hand gives opponents base plus all projects', () => {
    const projects = { us: { ...EMPTY_PROJECTS, fifty: 1 }, them: { ...EMPTY_PROJECTS } };
    expect(scoreHand(hand({ mode: 'sun', rawUs: 30, projects }))).toMatchObject({ us: 0, them: 36 });
  });
  test('baloot always stays with its team and is not doubled', () => {
    const projects = { us: { ...EMPTY_PROJECTS }, them: { ...EMPTY_PROJECTS, baloot: 1 } };
    expect(scoreHand(hand({ rawUs: 120, projects, mult: 2 }))).toMatchObject({ us: 32, them: 2 });
  });
  test('double: winner takes base × 2', () => {
    expect(scoreHand(hand({ rawUs: 60, mult: 2 }))).toMatchObject({ us: 0, them: 32, outcome: 'failed' });
  });
  test('kaboot in sun and hokm', () => {
    expect(scoreHand(hand({ mode: 'sun', kaboot: 'us', rawUs: null }))).toMatchObject({
      us: 44,
      them: 0,
      outcome: 'kaboot',
    });
    expect(scoreHand(hand({ kaboot: 'them', rawUs: null }))).toMatchObject({ us: 0, them: 25 });
  });
  test('gahwa flags the winner', () => {
    expect(scoreHand(hand({ rawUs: 120, mult: 'gahwa' }))).toMatchObject({ winner: 'us', gahwa: true });
  });
  test('rejects missing or out-of-range points', () => {
    expect(scoreHand(hand({ rawUs: null }))).toMatchObject({ ok: false });
    expect(scoreHand(hand({ rawUs: 200 }))).toMatchObject({ ok: false });
  });
});
