import scoringData from '../data/scoring.json';

export function MethodPage() {
  const { similarityExponentK, minThinkerCodedAxes } = scoringData.config;

  return (
    <section aria-labelledby="method-title">
      <h1 id="method-title">Method</h1>
      <p className="lead">
        How Which Political Figure Are You? scores your answers, compares them against
        historical thinkers and traditions, and handles uncertainty.
      </p>

      <div className="rule-top">
        <h2>1. Statements and Axes</h2>
        <p>
          The questionnaire contains 27 plain-English statements across 9
          political axes, with 3 statements per axis. Each axis runs from{' '}
          <code>-1</code> (first pole) to <code>+1</code> (second pole), and
          every axis includes statements worded toward both poles.
        </p>
        <p>
          <strong>Agree</strong> and <strong>Disagree</strong> score{' '}
          <code>+1</code> or <code>-1</code> depending on statement direction.{' '}
          <strong>It depends</strong> scores <code>0</code>.{' '}
          <strong>Skip</strong> is excluded from the axis average. Each axis
          score is the arithmetic mean of the statements you answered on that
          axis.
        </p>
      </div>

      <div className="rule-top">
        <h2>2. Nearest Thinker</h2>
        <p>
          Each thinker is coded only on axes where their writings express a
          clear position; axes without a clear position are left as{' '}
          <code>null</code>. A thinker must have at least{' '}
          {minThinkerCodedAxes} coded axes to be eligible. Your nearest thinker is
          the one with the smallest average absolute gap across the axes where
          both you and the thinker have scores.
        </p>
        <p>
          If most of your axis scores sit close to <code>0</code> (or fewer than{' '}
          {minThinkerCodedAxes} axes are answered), the result reports{' '}
          <strong>Mixed</strong> and no nearest thinker.
        </p>
      </div>

      <div className="rule-top">
        <h2>3. Tradition Mix</h2>
        <p>
          To show a blend across five traditions (Liberal, Socialist,
          Conservative, Cultural nationalist, and Gandhian), similarity on each
          axis is computed as <code>(1 - gap / 2)^k</code> with{' '}
          <code>k = {similarityExponentK}</code>, averaged across compared axes,
          and normalised to 100%. This measures how closely your answers
          resemble each tradition&mdash;it is not a party label or endorsement.
        </p>
      </div>

      <div className="rule-top">
        <h2>4. Sources, Privacy, and Limitations</h2>
        <p>
          Thinker and ideology codings are stored in an editable JSON file with
          source text titles, years, and short justifications. Entries marked{' '}
          <code>unverified</code> are awaiting final editorial verification.
          Summarising complex thinkers onto 9 numerical axes inevitably
          simplifies historical context and evolution over time.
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
