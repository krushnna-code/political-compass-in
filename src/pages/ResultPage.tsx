import { useEffect, useState } from 'react';
import { AXES, ScoringResult } from '../lib/scoring';
import { generateShareCardBlob } from '../lib/shareCard';

interface ResultPageProps {
  result: ScoringResult;
  onRetake: () => void;
  onOpenThinker: (id: string) => void;
  onOpenIdeology: (id: string) => void;
}

export function ResultPage({
  result,
  onRetake,
  onOpenThinker,
  onOpenIdeology,
}: ResultPageProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showCardPreview, setShowCardPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!showCardPreview) return;
    let active = true;
    let objectUrl: string | null = null;

    const siteUrl = window.location.host || 'which-political-figure.vercel.app';
    generateShareCardBlob(result, siteUrl)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setDownloadError('Could not render card preview.');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [showCardPreview, result]);

  const handleDownloadCard = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const siteUrl = window.location.host || 'which-political-figure.vercel.app';
      const blob = await generateShareCardBlob(result, siteUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'which-political-figure.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError('Could not generate the PNG share card in this browser.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section aria-labelledby="result-heading">
      <div className="kicker">Nearest Thinker</div>
      {result.isMixed || !result.nearestThinker ? (
        <>
          <h1 id="result-heading" className="result-thinker">
            Mixed
          </h1>
          <p className="muted">
            Most of your axis scores sit near the centre, so no single thinker
            stands out as a close match.
          </p>
        </>
      ) : (
        <>
          <h1 id="result-heading" className="result-thinker">
            {result.nearestThinker.name}
          </h1>
          <p className="muted">
            Average gap of {result.nearestThinker.avgGap.toFixed(2)} across{' '}
            {result.nearestThinker.comparedAxes} coded axes.{' '}
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: 0, color: 'var(--action)' }}
              onClick={() => onOpenThinker(result.nearestThinker!.id)}
            >
              Read profile →
            </button>
          </p>
        </>
      )}

      <div className="actions-row">
        <button
          type="button"
          className="btn-primary"
          onClick={handleDownloadCard}
          disabled={downloading}
        >
          {downloading ? 'Preparing PNG…' : 'Download share card (1080 × 1350)'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowCardPreview((v) => !v)}
          aria-expanded={showCardPreview}
        >
          {showCardPreview ? 'Hide card preview' : 'Preview card'}
        </button>
        <button type="button" className="btn-secondary" onClick={onRetake}>
          Retake test
        </button>
      </div>

      {downloadError && (
        <p className="small muted" style={{ marginTop: '0.5rem' }}>
          {downloadError}
        </p>
      )}

      {showCardPreview && (
        <div className="share-preview-frame">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Share card preview for X"
              className="share-preview-img"
            />
          ) : (
            <p className="small muted" style={{ padding: '1.25rem', margin: 0 }}>
              Rendering preview…
            </p>
          )}
        </div>
      )}

      <div className="rule-top">
        <h2>Tradition mix</h2>
        <p className="small muted">
          Shows how closely your answers resemble each tradition.
        </p>
        <div className="bar-list">
          {result.ideologyMix.map((item) => (
            <div key={item.id}>
              <div className="bar-row-head">
                <button
                  type="button"
                  className="btn-ghost"
                  style={{
                    padding: 0,
                    color: 'var(--ink)',
                    fontWeight: 500,
                    textDecoration: 'underline',
                    textDecorationColor: 'var(--rule)',
                    textUnderlineOffset: '3px',
                  }}
                  onClick={() => onOpenIdeology(item.id)}
                >
                  {item.name}
                </button>
                <span>{Math.round(item.percentage)}%</span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${Math.max(1, item.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rule-top">
        <h2>Your tension</h2>
        <blockquote className="tension-quote">{result.tension}</blockquote>
      </div>

      <div className="rule-top">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowBreakdown((v) => !v)}
          aria-expanded={showBreakdown}
        >
          {showBreakdown ? 'Hide 9-axis breakdown' : 'Show 9-axis breakdown'}
        </button>

        {showBreakdown && (
          <div style={{ marginTop: '1.5rem' }}>
            {result.thinkerDistances.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h3>Closest thinkers</h3>
                <ul className="runner-up-list">
                  {result.thinkerDistances.slice(0, 4).map((t) => (
                    <li key={t.id} className="runner-up-item">
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: 0, color: 'var(--ink)', fontWeight: 500 }}
                        onClick={() => onOpenThinker(t.id)}
                      >
                        {t.name}
                      </button>
                      <span className="muted small">
                        Avg gap {t.avgGap.toFixed(2)} ({t.comparedAxes} axes)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <h3>Your 9 axes</h3>
            {AXES.map((axis) => {
              const score = result.axisScores[axis.id];
              const pct = score !== null ? ((score + 1) / 2) * 100 : 50;
              const leaning =
                score === null
                  ? 'Skipped'
                  : Math.abs(score) < 0.15
                    ? 'Balanced (0)'
                    : score < 0
                      ? `${axis.left} (${score.toFixed(2)})`
                      : `${axis.right} (+${score.toFixed(2)})`;

              return (
                <div key={axis.id} className="axis-row">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontWeight: 600,
                      gap: '0.75rem',
                    }}
                  >
                    <span>{axis.name}</span>
                    <span className="muted small">{leaning}</span>
                  </div>
                  <div className="axis-poles">
                    <span>{axis.left} (-1)</span>
                    <span>{axis.right} (+1)</span>
                  </div>
                  <div className="axis-scale">
                    <div className="axis-center-tick" />
                    {score !== null && (
                      <div
                        className="axis-marker"
                        style={{ left: `${pct}%` }}
                        title={`${axis.name}: ${score.toFixed(2)}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
