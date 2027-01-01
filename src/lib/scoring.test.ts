import { describe, expect, it } from 'vitest';
import {
  AnswerValue,
  AXES,
  AxisId,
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

function makeTargetAxisAnswers(
  targetAxes: Partial<Record<AxisId, 1 | -1>>,
  list = STATEMENTS
): Record<string, AnswerValue> {
  const answers: Record<string, AnswerValue> = {};
  for (const s of list) {
    const pole = targetAxes[s.axis];
    if (!pole) {
      answers[s.id] = 'depends';
    } else {
      answers[s.id] =
        s.direction === pole ? 'strongly_agree' : 'strongly_disagree';
    }
  }
  return answers;
}

describe('12-axis RMSE scoring engine', () => {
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

  it('includes 48 figures across all quadrants (no Umar Khalid), each with at least 8 coded axes', () => {
    expect(THINKERS).toHaveLength(48);
    expect(
      THINKERS.some((t) => t.name.toLowerCase().includes('umar khalid'))
    ).toBe(false);

    for (const id of [
      'b_r_shenoy',
      'minoo_masani',
      'ng_ranga',
      'arun_shourie',
      'subhas_chandra_bose',
      'jyotirao_phule',
      'charu_majumdar',
      'mn_roy',
      'bt_ranadive',
      'ak_gopalan',
    ]) {
      expect(THINKERS.some((t) => t.id === id)).toBe(true);
    }

    for (const thinker of THINKERS) {
      const coded = AXES.filter(
        (a) =>
          thinker.axes[a.id]?.score !== null &&
          thinker.axes[a.id]?.score !== undefined
      );
      expect(coded.length).toBeGreaterThanOrEqual(8);
    }
  });

  it('maps a classical liberal profile to Shenoy or Masani rather than Manmohan Singh', () => {
    const res = computeResults(
      makeTargetAxisAnswers({
        nationhood: -1,
        loyalty: 1,
        state: 1,
        economy: -1,
        public_life: 1,
        method: -1,
        liberty: -1,
        development: -1,
      }),
      'deep'
    );
    expect(res.isMixed).toBe(false);
    expect(res.nearestFigure).not.toBeNull();
    expect(['b_r_shenoy', 'minoo_masani', 'rajagopalachari']).toContain(
      res.nearestFigure!.id
    );
  });

  it('maps a militant revolutionary socialist profile to Charu Majumdar, Bhagat Singh, or B. T. Ranadive', () => {
    const res = computeResults(
      makeTargetAxisAnswers({
        nationhood: -1,
        loyalty: 1,
        state: -1,
        economy: 1,
        caste: 1,
        public_life: 1,
        method: 1,
        liberty: 1,
        social_change: 1,
      }),
      'deep'
    );
    expect(res.isMixed).toBe(false);
    expect(res.nearestFigure).not.toBeNull();
    expect(['charu_majumdar', 'bhagat_singh', 'bt_ranadive']).toContain(
      res.nearestFigure!.id
    );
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
      expect(res.nearestFigure).toBeNull();
    }
  });

  it('returns a single nearestFigure with 3 agreements and 2 disagreements for pole-aligned inputs (Quick & Deep)', () => {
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
        expect(res.nearestFigure).not.toBeNull();
        expect(res.counterpartFigure).not.toBeNull();
        expect(res.counterpartFigure!.category).not.toBe(
          res.nearestFigure!.category
        );
        expect(res.nearestFigure!.comparedAxes).toBeGreaterThanOrEqual(8);
        expect(res.nearestFigure!.agreements).toHaveLength(3);
        expect(res.nearestFigure!.disagreements).toHaveLength(2);
        const totalPct = res.ideologyMix.reduce((s, i) => s + i.percentage, 0);
        expect(totalPct).toBeCloseTo(100, 5);
      }
    }
  });
});
