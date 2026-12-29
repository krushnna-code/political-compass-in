import { AXES, ProfileEntry } from '../lib/scoring';

interface ProfileIndexPageProps {
  title: string;
  intro: string;
  entries: ProfileEntry[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function ProfileIndexPage({
  title,
  intro,
  entries,
  selectedId,
  onSelect,
}: ProfileIndexPageProps) {
  const selected = entries.find((e) => e.id === selectedId) ?? null;

  if (selected) {
    const codedCount = AXES.filter(
      (a) =>
        selected.axes[a.id]?.score !== null &&
        selected.axes[a.id]?.score !== undefined
    ).length;

    return (
      <section aria-labelledby="profile-title">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => onSelect(null)}
          style={{ marginBottom: '1rem' }}
        >
          ← All {title.toLowerCase()}
        </button>

        <h1 id="profile-title">{selected.name}</h1>
        <p className="lead">{selected.summary}</p>
        <p className="small muted">
          Coded on {codedCount} of {AXES.length} axes. Entries marked{' '}
          <code>unverified</code> are provisional editorial codings awaiting
          primary-source verification.
        </p>

        <div className="rule-top">
          {AXES.map((axis) => {
            const coding = selected.axes[axis.id];
            const score = coding.score;
            const pct = score !== null ? ((score + 1) / 2) * 100 : 50;

            return (
              <div key={axis.id} className="profile-axis-item">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '0.75rem',
                  }}
                >
                  <strong>
                    {axis.name}:{' '}
                    {score !== null ? (
                      <span>
                        {score > 0 ? `+${score}` : score} (
                        {score < 0
                          ? axis.left
                          : score > 0
                            ? axis.right
                            : 'Neutral'}
                        )
                      </span>
                    ) : (
                      <span className="muted">Not coded (null)</span>
                    )}
                  </strong>
                  <span className="status-tag">{coding.status}</span>
                </div>

                {score !== null && (
                  <div className="axis-scale" style={{ margin: '0.6rem 0' }}>
                    <div className="axis-center-tick" />
                    <div className="axis-marker" style={{ left: `${pct}%` }} />
                  </div>
                )}

                <p style={{ margin: '0.375rem 0 0.25rem' }}>
                  {coding.justification}
                </p>
                {(coding.source_text || coding.year) && (
                  <p className="small muted" style={{ margin: 0 }}>
                    Source: {coding.source_text ?? 'General corpus'}
                    {coding.year ? ` (${coding.year})` : ''}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="index-title">
      <h1 id="index-title">{title}</h1>
      <p className="lead">{intro}</p>

      <ul className="index-list">
        {entries.map((entry) => {
          const codedCount = AXES.filter(
            (a) =>
              entry.axes[a.id]?.score !== null &&
              entry.axes[a.id]?.score !== undefined
          ).length;

          return (
            <li key={entry.id} className="index-item">
              <button
                type="button"
                className="index-btn"
                onClick={() => onSelect(entry.id)}
              >
                <div>
                  <div className="index-title">{entry.name}</div>
                  <div className="small muted" style={{ marginTop: '0.25rem' }}>
                    {entry.summary}
                  </div>
                  <div className="small muted" style={{ marginTop: '0.35rem' }}>
                    {codedCount}/9 axes coded
                  </div>
                </div>
                <span
                  className="small"
                  style={{ color: 'var(--action)', whiteSpace: 'nowrap' }}
                >
                  Read →
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
