import { TestMode } from '../lib/scoring';

interface HomePageProps {
  mode: TestMode;
  onChangeMode: (mode: TestMode) => void;
  hasSavedProgress: boolean;
  answeredCount: number;
  totalCount: number;
  onStart: (mode: TestMode) => void;
  onResume: () => void;
  onViewResult: () => void;
}

export function HomePage({
  mode,
  onChangeMode,
  hasSavedProgress,
  answeredCount,
  totalCount,
  onStart,
  onResume,
  onViewResult,
}: HomePageProps) {
  const isComplete = answeredCount >= totalCount && totalCount > 0;

  return (
    <section aria-labelledby="home-title">
      <div className="hero-grid">
        <div>
          <div className="kicker">12 Axes &bull; 44 Figures</div>
          <h1 id="home-title" className="hero-title">
            Which Indian Political Figure Are You?
          </h1>
          <p className="lead">
            Answer plain-English statements to find the Indian political figure
            and tradition closest to your positions across all four quadrants.
          </p>

          <div className="mode-selector" role="group" aria-label="Test length">
            <button
              type="button"
              className={`mode-btn ${mode === 'quick' ? 'active' : ''}`}
              onClick={() => onChangeMode('quick')}
            >
              <strong>Quick &middot; 24</strong>
              <span className="small">2 per axis (~3 min)</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'deep' ? 'active' : ''}`}
              onClick={() => onChangeMode('deep')}
            >
              <strong>Deep &middot; 48</strong>
              <span className="small">4 per axis (~6 min)</span>
            </button>
          </div>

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
                  onClick={() => onStart(mode)}
                >
                  Start {mode} test over
                </button>
              </>
            ) : hasSavedProgress && answeredCount > 0 ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={onResume}
                >
                  Resume ({answeredCount}/{totalCount}) &rarr;
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onStart(mode)}
                >
                  Start {mode} test
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onStart(mode)}
              >
                Take the {mode} test ({mode === 'quick' ? '24' : '48'}) &rarr;
              </button>
            )}
          </div>

          <p className="muted small" style={{ marginTop: '1.125rem' }}>
            No login or tracking &mdash; answers stay on your device.
          </p>
          <div className="byline-strip">
            <span>
              Made by{' '}
              <a
                href="https://x.com/Krushnx"
                target="_blank"
                rel="noopener noreferrer"
              >
                @Krushnx
              </a>{' '}
              on X
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>
              Contact:{' '}
              <a href="mailto:krushna.op@gmail.com">krushna.op@gmail.com</a>
            </span>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <svg
            className="hero-svg"
            viewBox="0 0 280 280"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="28" y="28" width="228" height="228" fill="var(--ink)" />
            <rect
              x="18"
              y="18"
              width="228"
              height="228"
              fill="var(--surface-subtle)"
              stroke="var(--ink)"
              strokeWidth="4"
            />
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
          <div className="fact-value">12 dimensions</div>
          <div className="small muted">
            Includes minority rights, language policy, and ecological limits.
          </div>
        </div>
        <div>
          <div className="fact-label">Figures</div>
          <div className="fact-value">44 profiles</div>
          <div className="small muted">
            Spanning classical liberals, socialists, conservatives, cultural
            nationalists, and Gandhians.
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
