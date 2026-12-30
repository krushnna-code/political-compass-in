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
  | 'social_change'
  | 'minority_rights'
  | 'language'
  | 'development';

export type AnswerValue =
  | 'strongly_agree'
  | 'agree'
  | 'depends'
  | 'disagree'
  | 'strongly_disagree'
  | 'skip';

export type TestMode = 'quick' | 'deep';
export type FigureCategory = 'historical' | 'contemporary';

export interface Statement {
  id: string;
  axis: AxisId;
  direction: 1 | -1;
  quick: boolean;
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
  source_url?: string | null;
  justification: string;
  status: 'unverified' | 'verified';
}

export interface ProfileEntry {
  id: string;
  name: string;
  category?: FigureCategory;
  summary: string;
  axes: Record<AxisId, AxisCoding>;
}

export interface AxisComparison {
  axisId: AxisId;
  axisName: string;
  left: string;
  right: string;
  userScore: number;
  figureScore: number;
  gap: number;
}

export interface FigureMatch {
  id: string;
  name: string;
  category: FigureCategory;
  summary: string;
  portrait: string;
  distance: number;
  avgGap: number;
  comparedAxes: number;
  agreements: AxisComparison[];
  disagreements: AxisComparison[];
}

export interface ScoringResult {
  axisScores: Record<AxisId, number | null>;
  answeredCounts: Record<AxisId, number>;
  isMixed: boolean;
  nearestFigure: FigureMatch | null;
  counterpartFigure: FigureMatch | null;
  figureDistances: FigureMatch[];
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
export const QUICK_STATEMENTS = STATEMENTS.filter((s) => s.quick);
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

export function getStatementsForMode(mode: TestMode): Statement[] {
  return mode === 'quick' ? QUICK_STATEMENTS : STATEMENTS;
}

export function shuffleStatements(list: Statement[]): Statement[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Compute user's 12-axis scores, single nearest figure (via RMSE distance),
 * "Why this match" (3 agreements, 2 disagreements), ideology mix, and tension.
 */
export function computeResults(
  answers: Record<string, AnswerValue>,
  mode: TestMode = 'deep'
): ScoringResult {
  const activeStatements = getStatementsForMode(mode);

  const axisTotals = {} as Record<AxisId, { sum: number; count: number }>;
  for (const axis of AXES) {
    axisTotals[axis.id] = { sum: 0, count: 0 };
  }

  for (const stmt of activeStatements) {
    const ans = answers[stmt.id];
    if (!ans || ans === 'skip') continue;

    let raw = 0;
    if (ans === 'strongly_agree') raw = 1;
    else if (ans === 'agree') raw = 0.5;
    else if (ans === 'depends') raw = 0;
    else if (ans === 'disagree') raw = -0.5;
    else if (ans === 'strongly_disagree') raw = -1;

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

  // Determine "Mixed" when most axes are near 0 (or fewer than 8 answered)
  const validScores = AXES.map((a) => axisScores[a.id]).filter(
    (s): s is number => s !== null
  );
  const { maxAbsMean, minNearZeroAxes, nearZeroBand } =
    scoringData.config.mixedThreshold;
  const minCommon = scoringData.config.minThinkerCodedAxes;

  const absMean =
    validScores.length > 0
      ? validScores.reduce((acc, s) => acc + Math.abs(s), 0) / validScores.length
      : 0;
  const nearZeroCount = validScores.filter(
    (s) => Math.abs(s) <= nearZeroBand
  ).length;

  const isMixed =
    validScores.length < minCommon ||
    (absMean <= maxAbsMean && nearZeroCount >= minNearZeroAxes);

  // Build FigureMatch list using RMSE distance so sharp ideological gaps matter more
  const figureDistances: FigureMatch[] = THINKERS.map((thinker) => {
    const comparisons: AxisComparison[] = [];
    for (const axis of AXES) {
      const userScore = axisScores[axis.id];
      const figureScore = thinker.axes[axis.id]?.score;
      if (
        userScore !== null &&
        figureScore !== null &&
        figureScore !== undefined
      ) {
        comparisons.push({
          axisId: axis.id,
          axisName: axis.name,
          left: axis.left,
          right: axis.right,
          userScore,
          figureScore,
          gap: Math.abs(userScore - figureScore),
        });
      }
    }

    const comparedAxes = comparisons.length;
    const avgGap =
      comparedAxes > 0
        ? comparisons.reduce((acc, c) => acc + c.gap, 0) / comparedAxes
        : Infinity;
    const distance =
      comparedAxes > 0
        ? Math.sqrt(
            comparisons.reduce((acc, c) => acc + c.gap * c.gap, 0) /
              comparedAxes
          )
        : Infinity;

    const bySmallestGap = [...comparisons].sort((a, b) => a.gap - b.gap);
    const agreements = bySmallestGap.slice(0, 3);
    const disagreements = [...comparisons]
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 2);

    return {
      id: thinker.id,
      name: thinker.name,
      category: thinker.category ?? 'historical',
      summary: thinker.summary,
      portrait: `/portraits/${thinker.id}.jpg`,
      distance,
      avgGap,
      comparedAxes,
      agreements,
      disagreements,
    };
  })
    .filter((m) => m.comparedAxes >= minCommon)
    .sort((a, b) => a.distance - b.distance);

  const nearestFigure =
    !isMixed && figureDistances.length > 0 ? figureDistances[0] : null;
  const counterpartFigure =
    nearestFigure !== null
      ? (figureDistances.find((f) => f.category !== nearestFigure.category) ??
        null)
      : null;

  // Ideology mix: similarity = (1 - gap / 2)^k, normalised to 100%
  const k = scoringData.config.similarityExponentK;
  const rawIdeologies = IDEOLOGIES.map((ideology) => {
    let simSum = 0;
    let compared = 0;
    for (const axis of AXES) {
      const userScore = axisScores[axis.id];
      const idealScore = ideology.axes[axis.id]?.score;
      if (
        userScore !== null &&
        idealScore !== null &&
        idealScore !== undefined
      ) {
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

  const tension = pickTension(axisScores, isMixed);

  return {
    axisScores,
    answeredCounts,
    isMixed,
    nearestFigure,
    counterpartFigure,
    figureDistances,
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
