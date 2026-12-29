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
      <div className="hero-grid">
        <div>
          <div className="kicker">27 Statements &bull; 9 Axes</div>
          <h1 id="home-title" className="hero-title">
            Which Political Figure Are You?
          </h1>
          <p className="lead">
            Answer twenty-seven plain-English statements to see how closely your
            positions resemble major Indian thinkers and political traditions.
          </p>

          <div className="actions-row">
            {isComplete ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={onViewResult}
                >
                  View your result &rarr;
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onStart}
                >
                  Start over
                </button>
              </>
            ) : hasSavedProgress && answeredCount > 0 ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={onResume}
                >
                  Resume test ({answeredCount}/{totalCount}) &rarr;
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onStart}
                >
                  Start over
                </button>
              </>
            ) : (
              <button type="button" className="btn-primary" onClick={onStart}>
                Take the test &rarr;
              </button>
            )}
          </div>

          <p className="muted small" style={{ marginTop: '1.125rem' }}>
            Takes a few minutes. No login or tracking &mdash; answers stay on
            your device.
          </p>
        </div>

        <div className="hero-art" aria-hidden="true">
          <svg
            className="hero-svg"
            viewBox="0 0 280 280"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Hard offset shadow */}
            <rect
              x="28"
              y="28"
              width="228"
              height="228"
              fill="var(--ink)"
            />
            {/* Main card */}
            <rect
              x="18"
              y="18"
              width="228"
              height="228"
              fill="var(--surface-subtle)"
              stroke="var(--ink)"
              strokeWidth="4"
            />
            {/* Top header bar */}
            <rect
              x="18"
              y="18"
              width="228"
              height="38"
              fill="var(--accent-highlight)"
              stroke="var(--ink)"
              strokeWidth="4"
            />
            <line
              x1="34"
              y1="37"
              x2="112"
              y2="37"
              stroke="#141518"
              strokeWidth="4"
            />
            {/* Compass / 9-axis emblem */}
            <circle
              cx="132"
              cy="148"
              r="62"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="4"
            />
            <line
              x1="132"
              y1="74"
              x2="132"
              y2="222"
              stroke="var(--ink)"
              strokeWidth="3"
            />
            <line
              x1="58"
              y1="148"
              x2="206"
              y2="148"
              stroke="var(--ink)"
              strokeWidth="3"
            />
            {/* Compass needle */}
            <polygon
              points="132,96 150,148 132,138 114,148"
              fill="var(--action)"
              stroke="var(--ink)"
              strokeWidth="3"
              strokeLinejoin="miter"
            />
            <polygon
              points="132,200 150,148 132,158 114,148"
              fill="var(--accent-highlight)"
              stroke="var(--ink)"
              strokeWidth="3"
              strokeLinejoin="miter"
            />
            <circle
              cx="132"
              cy="148"
              r="8"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="3"
            />
          </svg>
        </div>
      </div>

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
            Ambedkar, Gandhi, Tagore, Bhagat Singh, Patel, Savarkar, Lohia,
            Periyar.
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
