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
  strong: boolean,
  list = STATEMENTS
): Record<string, AnswerValue> {
  const pos: AnswerValue = strong ? 'strongly_agree' : 'agree';
  const neg: AnswerValue = strong ? 'strongly_disagree' : 'disagree';
  const answers: Record<string, AnswerValue> = {};
  for (const s of list) {
    answers[s.id] = s.direction === targetPole ? pos : neg;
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

  it('uniform answers (strongly_agree, agree, depends, disagree, strongly_disagree) cancel symmetrically to 0 and report Mixed', () => {
    for (const value of [
      'strongly_agree',
      'agree',
      'depends',
      'disagree',
      'strongly_disagree',
    ] as const) {
      const res = computeResults(makeUniformAnswers(value), 'deep');
      for (const axis of AXES) {
        expect(res.axisScores[axis.id]).toBe(0);
      }
      expect(res.isMixed).toBe(true);
      expect(res.nearestHistorical).toBeNull();
      expect(res.nearestContemporary).toBeNull();
    }
  });

  it('scores ±1.0 for strongly_agree/strongly_disagree and ±0.5 for agree/disagree across Quick and Deep', () => {
    for (const mode of ['quick', 'deep'] as const) {
      const list = mode === 'quick' ? QUICK_STATEMENTS : STATEMENTS;
      const strongPos = computeResults(makePoleAlignedAnswers(1, true, list), mode);
      const modPos = computeResults(makePoleAlignedAnswers(1, false, list), mode);
      const strongNeg = computeResults(makePoleAlignedAnswers(-1, true, list), mode);
      const modNeg = computeResults(makePoleAlignedAnswers(-1, false, list), mode);

      for (const axis of AXES) {
        expect(strongPos.axisScores[axis.id]).toBe(1);
        expect(modPos.axisScores[axis.id]).toBe(0.5);
        expect(strongNeg.axisScores[axis.id]).toBe(-1);
        expect(modNeg.axisScores[axis.id]).toBe(-0.5);
      }

      for (const res of [strongPos, modPos, strongNeg, modNeg]) {
        expect(res.isMixed).toBe(false);
        expect(res.nearestHistorical).not.toBeNull();
        expect(res.nearestContemporary).not.toBeNull();
        expect(res.nearestHistorical!.agreements).toHaveLength(3);
        expect(res.nearestHistorical!.disagreements).toHaveLength(2);
        expect(res.nearestContemporary!.agreements).toHaveLength(3);
        expect(res.nearestContemporary!.disagreements).toHaveLength(2);
        const totalPct = res.ideologyMix.reduce((s, i) => s + i.percentage, 0);
        expect(totalPct).toBeCloseTo(100, 5);
      }
    }
  });
});
