import { describe, expect, it } from 'vitest';
import {
  AnswerValue,
  AXES,
  computeResults,
  QUICK_STATEMENTS,
  STATEMENTS,
  THINKERS,
} from './scoring';

function makeUniformAnswers(
  value: AnswerValue,
  list = STATEMENTS
): Record<string, AnswerValue> {
  const answers: Record<string, AnswerValue> = {};
  for (const s of list) {
    answers[s.id] = value;
  }
  return answers;
}

function makePoleAlignedAnswers(
  targetPole: 1 | -1,
  list = STATEMENTS
): Record<string, AnswerValue> {
  const answers: Record<string, AnswerValue> = {};
  for (const s of list) {
    answers[s.id] = s.direction === targetPole ? 'agree' : 'disagree';
  }
  return answers;
}

describe('12-axis scoring engine', () => {
  it('has 48 Deep statements (4 per axis) and 24 Quick statements (2 per axis), balanced on both poles', () => {
    expect(AXES).toHaveLength(12);
    expect(STATEMENTS).toHaveLength(48);
    expect(QUICK_STATEMENTS).toHaveLength(24);

    for (const axis of AXES) {
      const deepAxis = STATEMENTS.filter((s) => s.axis === axis.id);
      const quickAxis = QUICK_STATEMENTS.filter((s) => s.axis === axis.id);
      expect(deepAxis).toHaveLength(4);
      expect(quickAxis).toHaveLength(2);
      expect(deepAxis.filter((s) => s.direction === 1)).toHaveLength(2);
      expect(deepAxis.filter((s) => s.direction === -1)).toHaveLength(2);
      expect(quickAxis.filter((s) => s.direction === 1)).toHaveLength(1);
      expect(quickAxis.filter((s) => s.direction === -1)).toHaveLength(1);
    }
  });

  it('includes 30 figures (no Umar Khalid), each with at least 8 coded axes', () => {
    expect(THINKERS).toHaveLength(30);
    expect(
      THINKERS.some((t) => t.name.toLowerCase().includes('umar khalid'))
    ).toBe(false);

    for (const thinker of THINKERS) {
      const coded = AXES.filter(
        (a) =>
          thinker.axes[a.id]?.score !== null &&
          thinker.axes[a.id]?.score !== undefined
      );
      expect(coded.length).toBeGreaterThanOrEqual(8);
    }
  });

  it('keeps Patel social_change as null and Bhagat Singh method off Philosophy of the Bomb', () => {
    const patel = THINKERS.find((t) => t.id === 'patel')!;
    expect(patel.axes.social_change.score).toBeNull();

    const bhagat = THINKERS.find((t) => t.id === 'bhagat_singh')!;
    expect(bhagat.axes.method.source_text).not.toContain('Philosophy of the Bomb');
  });

  it('all-agree, all-disagree, and all-depends cancel symmetrically to 0 and report Mixed', () => {
    for (const value of ['agree', 'disagree', 'depends'] as const) {
      const res = computeResults(makeUniformAnswers(value), 'deep');
      for (const axis of AXES) {
        expect(res.axisScores[axis.id]).toBe(0);
      }
      expect(res.isMixed).toBe(true);
      expect(res.nearestHistorical).toBeNull();
      expect(res.nearestContemporary).toBeNull();
    }
  });

  it('returns nearest historical and contemporary figures with 3 agreements and 2 disagreements for pole-aligned inputs (Quick & Deep)', () => {
    for (const mode of ['quick', 'deep'] as const) {
      const list = mode === 'quick' ? QUICK_STATEMENTS : STATEMENTS;
      const posRes = computeResults(makePoleAlignedAnswers(1, list), mode);
      const negRes = computeResults(makePoleAlignedAnswers(-1, list), mode);

      for (const res of [posRes, negRes]) {
        expect(res.isMixed).toBe(false);
        expect(res.nearestHistorical).not.toBeNull();
        expect(res.nearestContemporary).not.toBeNull();
        expect(res.nearestHistorical!.comparedAxes).toBeGreaterThanOrEqual(8);
        expect(res.nearestContemporary!.comparedAxes).toBeGreaterThanOrEqual(8);
        expect(res.nearestHistorical!.agreements).toHaveLength(3);
        expect(res.nearestHistorical!.disagreements).toHaveLength(2);
        expect(res.nearestContemporary!.agreements).toHaveLength(3);
        expect(res.nearestContemporary!.disagreements).toHaveLength(2);

        const totalPct = res.ideologyMix.reduce((s, i) => s + i.percentage, 0);
        expect(totalPct).toBeCloseTo(100, 5);
      }

      for (const axis of AXES) {
        expect(posRes.axisScores[axis.id]).toBe(1);
        expect(negRes.axisScores[axis.id]).toBe(-1);
      }
    }
  });
});
