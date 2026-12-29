interface HomePageProps {
  hasSavedProgress: boolean;
  answeredCount: number;
  totalCount: number;
  onStart: () => void;
  onResume: () => void;
  onViewResult: () => void;
}

export function HomePage({
  hasSavedProgress,
  answeredCount,
  totalCount,
  onStart,
  onResume,
  onViewResult,
}: HomePageProps) {
  const isComplete = answeredCount >= totalCount;

  return (
    <section aria-labelledby="home-title">
      <div className="kicker">Political Thought &amp; Traditions</div>
      <h1 id="home-title">Which Political Figure Are You?</h1>
      <p className="lead">
        Answer twenty-seven political statements to see how closely your
        positions resemble major Indian thinkers and traditions.
      </p>

      <div className="actions-row">
        {isComplete ? (
          <>
            <button type="button" className="btn-primary" onClick={onViewResult}>
              View your result
            </button>
            <button type="button" className="btn-secondary" onClick={onStart}>
              Start over
            </button>
          </>
        ) : hasSavedProgress && answeredCount > 0 ? (
          <>
            <button type="button" className="btn-primary" onClick={onResume}>
              Resume ({answeredCount}/{totalCount})
            </button>
            <button type="button" className="btn-secondary" onClick={onStart}>
              Start over
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={onStart}>
            Start
          </button>
        )}
      </div>

      <p className="muted small" style={{ marginTop: '1rem' }}>
        27 statements, a few minutes. Your answers never leave this device.
      </p>

      <div className="editorial-facts" aria-label="Overview">
        <div>
          <div className="fact-label">Axes</div>
          <div className="fact-value">9 dimensions</div>
          <div className="small muted">
            From nationhood and caste to liberty, state power, and method.
          </div>
        </div>
        <div>
          <div className="fact-label">Thinkers</div>
          <div className="fact-value">8 figures</div>
          <div className="small muted">
            Ambedkar, Gandhi, Tagore, Bhagat Singh, Patel, Savarkar, Lohia, Periyar.
          </div>
        </div>
        <div>
          <div className="fact-label">Traditions</div>
          <div className="fact-value">5 blends</div>
          <div className="small muted">
            Liberal, Socialist, Conservative, Cultural nationalist, Gandhian.
          </div>
        </div>
      </div>
    </section>
  );
}
