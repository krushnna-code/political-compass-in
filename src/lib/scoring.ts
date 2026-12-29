import scoringData from '../data/scoring.json';
import statementsData from '../data/statements.json';
import tensionsData from '../data/tensions.json';

export type AxisId =
  | 'nationhood'
  | 'loyalty'
  | 'state'
  | 'economy'
  | 'caste'
  | 'public_life'
  | 'method'
  | 'liberty'
  | 'social_change';

export type AnswerValue = 'agree' | 'disagree' | 'depends' | 'skip';

export interface Statement {
  id: string;
  axis: AxisId;
  direction: 1 | -1;
  text: string;
}

export interface AxisMeta {
  id: AxisId;
  name: string;
  left: string;
  right: string;
}

export interface AxisCoding {
  score: number | null;
  source_text: string | null;
  year: number | null;
  justification: string;
  status: 'unverified' | 'verified';
}

export interface ProfileEntry {
  id: string;
  name: string;
  summary: string;
  axes: Record<AxisId, AxisCoding>;
}

export interface ScoringResult {
  axisScores: Record<AxisId, number | null>;
  answeredCounts: Record<AxisId, number>;
  isMixed: boolean;
  nearestThinker: {
    id: string;
    name: string;
    avgGap: number;
    comparedAxes: number;
  } | null;
  thinkerDistances: Array<{
    id: string;
    name: string;
    avgGap: number;
    comparedAxes: number;
  }>;
  ideologyMix: Array<{
    id: string;
    name: string;
    percentage: number;
    rawSimilarity: number;
  }>;
  tension: string;
}

export const AXES = scoringData.axes as AxisMeta[];
export const STATEMENTS = statementsData as Statement[];
export const THINKERS = scoringData.thinkers as ProfileEntry[];
export const IDEOLOGIES = scoringData.ideologies as ProfileEntry[];

interface TensionRule {
  id: string;
  a: { axis: AxisId; side: 'left' | 'right'; minMag: number };
  b: { axis: AxisId; side: 'left' | 'right'; minMag: number };
  text: string;
}

const TENSIONS = tensionsData as TensionRule[];

const FALLBACK_TENSION =
  'Your positions balance competing traditions without committing fully to any single orthodoxy.';

/**
 * Compute user's 9-axis scores, nearest thinker, ideology mix, and tension.
 */
export function computeResults(answers: Record<string, AnswerValue>): ScoringResult {
  const axisTotals: Record<AxisId, { sum: number; count: number }> = {
    nationhood: { sum: 0, count: 0 },
    loyalty: { sum: 0, count: 0 },
    state: { sum: 0, count: 0 },
    economy: { sum: 0, count: 0 },
    caste: { sum: 0, count: 0 },
    public_life: { sum: 0, count: 0 },
    method: { sum: 0, count: 0 },
    liberty: { sum: 0, count: 0 },
    social_change: { sum: 0, count: 0 },
  };

  for (const stmt of STATEMENTS) {
    const ans = answers[stmt.id];
    if (!ans || ans === 'skip') continue;

    let raw = 0;
    if (ans === 'agree') raw = 1;
    else if (ans === 'disagree') raw = -1;
    else if (ans === 'depends') raw = 0;

    axisTotals[stmt.axis].sum += raw * stmt.direction;
    axisTotals[stmt.axis].count += 1;
  }

  const axisScores = {} as Record<AxisId, number | null>;
  const answeredCounts = {} as Record<AxisId, number>;

  for (const axis of AXES) {
    const { sum, count } = axisTotals[axis.id];
    answeredCounts[axis.id] = count;
    axisScores[axis.id] = count > 0 ? sum / count : null;
  }

  // Determine "Mixed" when most axes are near 0 (or too few answered)
  const validScores = AXES.map((a) => axisScores[a.id]).filter(
    (s): s is number => s !== null
  );
  const { maxAbsMean, minNearZeroAxes, nearZeroBand } =
    scoringData.config.mixedThreshold;

  const absMean =
    validScores.length > 0
      ? validScores.reduce((acc, s) => acc + Math.abs(s), 0) / validScores.length
      : 0;
  const nearZeroCount = validScores.filter(
    (s) => Math.abs(s) <= nearZeroBand
  ).length;

  const isMixed =
    validScores.length < scoringData.config.minThinkerCodedAxes ||
    (absMean <= maxAbsMean && nearZeroCount >= minNearZeroAxes);

  // Nearest thinker: smallest average absolute gap on axes where thinker is coded (>= 6)
  const thinkerDistances = THINKERS.map((thinker) => {
    let gapSum = 0;
    let compared = 0;
    for (const axis of AXES) {
      const userScore = axisScores[axis.id];
      const thinkerScore = thinker.axes[axis.id]?.score;
      if (userScore !== null && thinkerScore !== null && thinkerScore !== undefined) {
        gapSum += Math.abs(userScore - thinkerScore);
        compared += 1;
      }
    }
    return {
      id: thinker.id,
      name: thinker.name,
      avgGap: compared > 0 ? gapSum / compared : Infinity,
      comparedAxes: compared,
    };
  })
    .filter((t) => t.comparedAxes >= scoringData.config.minThinkerCodedAxes)
    .sort((a, b) => a.avgGap - b.avgGap);

  const nearestThinker =
    !isMixed && thinkerDistances.length > 0 ? thinkerDistances[0] : null;

  // Ideology mix: similarity = (1 - gap / 2) ^ k, normalised to 100%
  const k = scoringData.config.similarityExponentK;
  const rawIdeologies = IDEOLOGIES.map((ideology) => {
    let simSum = 0;
    let compared = 0;
    for (const axis of AXES) {
      const userScore = axisScores[axis.id];
      const idealScore = ideology.axes[axis.id]?.score;
      if (userScore !== null && idealScore !== null && idealScore !== undefined) {
        const gap = Math.abs(userScore - idealScore);
        simSum += Math.pow(1 - gap / 2, k);
        compared += 1;
      }
    }
    const rawSimilarity = compared > 0 ? simSum / compared : 0;
    return {
      id: ideology.id,
      name: ideology.name,
      rawSimilarity,
    };
  });

  const totalSim = rawIdeologies.reduce((acc, i) => acc + i.rawSimilarity, 0);
  const ideologyMix = rawIdeologies
    .map((i) => ({
      ...i,
      percentage: totalSim > 0 ? (i.rawSimilarity / totalSim) * 100 : 20,
    }))
    .sort((a, b) => b.percentage - a.percentage);

  // Pick strongest matching hand-written tension pair
  const tension = pickTension(axisScores, isMixed);

  return {
    axisScores,
    answeredCounts,
    isMixed,
    nearestThinker,
    thinkerDistances,
    ideologyMix,
    tension,
  };
}

function matchesSide(
  score: number | null,
  side: 'left' | 'right',
  minMag: number
): number {
  if (score === null) return 0;
  if (side === 'left' && score <= -minMag) return Math.abs(score);
  if (side === 'right' && score >= minMag) return Math.abs(score);
  return 0;
}

function pickTension(
  axisScores: Record<AxisId, number | null>,
  isMixed: boolean
): string {
  if (isMixed) {
    return FALLBACK_TENSION;
  }

  let bestText = FALLBACK_TENSION;
  let bestStrength = 0;

  for (const rule of TENSIONS) {
    const magA = matchesSide(axisScores[rule.a.axis], rule.a.side, rule.a.minMag);
    const magB = matchesSide(axisScores[rule.b.axis], rule.b.side, rule.b.minMag);
    if (magA > 0 && magB > 0) {
      const strength = magA + magB;
      if (strength > bestStrength) {
        bestStrength = strength;
        bestText = rule.text;
      }
    }
  }

  return bestText;
}
