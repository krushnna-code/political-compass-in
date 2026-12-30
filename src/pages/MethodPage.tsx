import scoringData from '../data/scoring.json';

export function MethodPage() {
  const { similarityExponentK, minThinkerCodedAxes } = scoringData.config;

  return (
    <section aria-labelledby="method-title">
      <h1 id="method-title">Method</h1>
      <p className="lead">
        How Which Political Figure Are You? scores your answers across 12
        axes, matches historical and contemporary figures, and protects your
        privacy.
      </p>

      <div className="rule-top">
        <h2>1. Quick &amp; Deep Modes (12 Axes)</h2>
        <p>
          You can choose <strong>Quick</strong> (24 statements, 2 per axis) or{' '}
          <strong>Deep</strong> (48 statements, 4 per axis). Every axis runs
          from <code>-1</code> to <code>+1</code> and includes an equal number
          of statements worded toward each pole, presented in shuffled order.
        </p>
        <p>
          <strong>Strongly agree</strong> and <strong>Strongly disagree</strong>{' '}
          score <code>+1</code> or <code>-1</code>, while <strong>Agree</strong>{' '}
          and <strong>Disagree</strong> score <code>+0.5</code> or{' '}
          <code>-0.5</code> depending on statement direction.{' '}
          <strong>It depends</strong> scores <code>0</code>.{' '}
          <strong>Skip</strong> is excluded from the axis average.
        </p>
      </div>

      <div className="rule-top">
        <h2>2. Nearest Figure (RMSE Distance)</h2>
        <p>
          Each figure is coded only where a real primary source exists;
          uncertain axes are left as <code>null</code>. A figure must share at
          least <strong>{minThinkerCodedAxes} of 12 axes</strong> with your
          answered axes to qualify. Your single closest match is chosen by
          root-mean-square ideological distance{' '}
          <code>sqrt(mean((you - figure)^2))</code>, so sharp disagreements on
          defining axes separate figures accurately rather than averaging out.
          Your result also shows <strong>Why this match</strong> (your 3 closest
          agreements and 2 sharpest disagreements).
        </p>
        <p>
          If most of your axis scores sit near <code>0</code> (or fewer than{' '}
          {minThinkerCodedAxes} axes are answered), the result reports{' '}
          <strong>Mixed</strong>.
        </p>
      </div>

      <div className="rule-top">
        <h2>3. Tradition Mix</h2>
        <p>
          Similarity across the five traditions (Liberal, Socialist,
          Conservative, Cultural nationalist, and Gandhian) is computed on each
          axis as <code>(1 - gap / 2)^k</code> with{' '}
          <code>k = {similarityExponentK}</code>, averaged across compared axes,
          and normalised to 100%.
        </p>
      </div>

      <div className="rule-top">
        <h2>4. Sources, Privacy, and Limitations</h2>
        <p>
          Historical figures are coded from primary books, speeches, and
          debates; living figures are coded from their own speeches, writings,
          interviews, or official actions. Entries marked{' '}
          <code>unverified</code> are provisional until their direct links and
          dates are reviewed.
        </p>
        <p>
          <strong>Privacy:</strong> There are no accounts, analytics, or
          server-side storage. Your progress is saved only in your browser&apos;s{' '}
          <code>localStorage</code> and never leaves your device.
        </p>
      </div>
    </section>
  );
}
