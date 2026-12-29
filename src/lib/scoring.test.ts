import { describe, expect, it } from 'vitest';
import {
  AnswerValue,
  AXES,
  computeResults,
  STATEMENTS,
  THINKERS,
} from './scoring';

function makeUniformAnswers(value: AnswerValue): Record<string, AnswerValue> {
  const answers: Record<string, AnswerValue> = {};
  for (const s of STATEMENTS) {
    answers[s.id] = value;
  }
  return answers;
}

describe('Position, Not Person scoring engine', () => {
  it('has 27 statements, 3 per axis, with at least one -1 and one +1 direction per axis', () => {
    expect(STATEMENTS).toHaveLength(27);
    for (const axis of AXES) {
      const forAxis = STATEMENTS.filter((s) => s.axis === axis.id);
      expect(forAxis).toHaveLength(3);
      expect(forAxis.some((s) => s.direction === 1)).toBe(true);
      expect(forAxis.some((s) => s.direction === -1)).toBe(true);
    }
  });

  it('every thinker has at least 6 coded axes', () => {
    for (const thinker of THINKERS) {
      const coded = AXES.filter(
        (a) =>
          thinker.axes[a.id]?.score !== null &&
          thinker.axes[a.id]?.score !== undefined
      );
      expect(coded.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('handles all-agree input deterministically', () => {
    const res = computeResults(makeUniformAnswers('agree'));
    expect(res.isMixed).toBe(false);
    expect(res.nearestThinker).not.toBeNull();
    const totalPct = res.ideologyMix.reduce((s, i) => s + i.percentage, 0);
    expect(totalPct).toBeCloseTo(100, 5);
    expect(res.tension.length).toBeGreaterThan(10);
  });

  it('handles all-disagree input as exact opposite of all-agree on every axis', () => {
    const agreeRes = computeResults(makeUniformAnswers('agree'));
    const disagreeRes = computeResults(makeUniformAnswers('disagree'));

    expect(disagreeRes.isMixed).toBe(false);
    expect(disagreeRes.nearestThinker).not.toBeNull();

    for (const axis of AXES) {
      const a = agreeRes.axisScores[axis.id];
      const d = disagreeRes.axisScores[axis.id];
      expect(a).not.toBeNull();
      expect(d).not.toBeNull();
      expect(a! + d!).toBeCloseTo(0, 6);
    }

    const totalPct = disagreeRes.ideologyMix.reduce(
      (s, i) => s + i.percentage,
      0
    );
    expect(totalPct).toBeCloseTo(100, 5);
  });

  it('handles all-depends input as 0 on all axes and Mixed with no nearest thinker', () => {
    const res = computeResults(makeUniformAnswers('depends'));
    for (const axis of AXES) {
      expect(res.axisScores[axis.id]).toBe(0);
    }
    expect(res.isMixed).toBe(true);
    expect(res.nearestThinker).toBeNull();

    const totalPct = res.ideologyMix.reduce((s, i) => s + i.percentage, 0);
    expect(totalPct).toBeCloseTo(100, 5);
  });
});
