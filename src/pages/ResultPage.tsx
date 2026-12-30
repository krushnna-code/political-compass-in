import { useEffect, useState } from 'react';
import { AXES, FigureMatch, ScoringResult } from '../lib/scoring';
import { generateShareCardBlob } from '../lib/shareCard';

interface ResultPageProps {
  result: ScoringResult;
  onRetake: () => void;
  onOpenThinker: (id: string) => void;
  onOpenIdeology: (id: string) => void;
}

function formatPole(score: number, left: string, right: string): string {
  if (Math.abs(score) < 0.15) return 'Balanced (0)';
  return score < 0
    ? `${left} (${score.toFixed(2)})`
    : `${right} (+${score.toFixed(2)})`;
}

function SingleFigureMatch({
  figure,
  onOpenThinker,
}: {
  figure: FigureMatch;
  onOpenThinker: (id: string) => void;
}) {
  return (
    <div className="match-card">
      <div className="match-hero">
        <div className="match-portrait-wrap">
          <img
            src={figure.portrait}
            alt={figure.name}
            className="match-portrait"
          />
        </div>
        <div className="match-header-copy">
          <div className="kicker">Closest Match &middot; {figure.category}</div>
          <h1 id="result-heading" className="result-thinker">
            {figure.name}
          </h1>
          <p style={{ margin: '0.25rem 0 0.6rem' }}>{figure.summary}</p>
          <p className="small muted" style={{ margin: 0 }}>
            Ideological distance {figure.distance.toFixed(2)} across{' '}
            {figure.comparedAxes} axes in common.{' '}
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: 0, color: 'var(--action)' }}
              onClick={() => onOpenThinker(figure.id)}
            >
              Read sourced profile &rarr;
            </button>
          </p>
        </div>
      </div>

      <div className="why-grid" style={{ marginTop: '1.25rem' }}>
        <div>
          <div className="fact-label">3 Closest Agreements</div>
          <ul className="why-list">
            {figure.agreements.map((c) => (
              <li key={c.axisId}>
                <strong>{c.axisName}</strong>
                <span className="small muted">
                  You: {formatPole(c.userScore, c.left, c.right)} &middot;{' '}
                  {figure.name}: {formatPole(c.figureScore, c.left, c.right)}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="fact-label">2 Sharpest Disagreements</div>
          <ul className="why-list">
            {figure.disagreements.map((c) => (
              <li key={c.axisId}>
                <strong>{c.axisName}</strong>
                <span className="small muted">
                  You: {formatPole(c.userScore, c.left, c.right)} &middot;{' '}
                  {figure.name}: {formatPole(c.figureScore, c.left, c.right)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card-trademark">
        Made by{' '}
        <a
          href="https://x.com/Krushnx"
          target="_blank"
          rel="noopener noreferrer"
        >
          @Krushnx
        </a>{' '}
        on X
      </div>
    </div>
  );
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
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const siteHost = window.location.host || 'polcompassindia.vercel.app';
  const siteUrl = window.location.origin || `https://${siteHost}`;

  useEffect(() => {
    if (!showCardPreview) return;
    let active = true;
    let objectUrl: string | null = null;

    generateShareCardBlob(result, siteHost)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setShareNote('Could not render card preview.');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [showCardPreview, result, siteHost]);

  const buildShareText = () => {
    if (result.isMixed || !result.nearestFigure) {
      return `My political profile came back Mixed across 12 axes. See where you stand:`;
    }
    const topTradition = result.ideologyMix[0];
    const parallel = result.counterpartFigure
      ? ` (closest ${result.counterpartFigure.category} parallel: ${result.counterpartFigure.name})`
      : '';
    return `My closest match is ${result.nearestFigure.name}${parallel} · Top tradition: ${topTradition.name} (${Math.round(topTradition.percentage)}%). Which Indian political figure are you?`;
  };

  const triggerDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'which-political-figure.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadOnly = async () => {
    setSharing(true);
    setShareNote(null);
    try {
      const blob = await generateShareCardBlob(result, siteHost);
      triggerDownload(blob);
    } catch {
      setShareNote('Could not generate the PNG share card in this browser.');
    } finally {
      setSharing(false);
    }
  };

  const handleShareOnX = async () => {
    setSharing(true);
    setShareNote(null);
    try {
      const blob = await generateShareCardBlob(result, siteHost);
      const file = new File([blob], 'which-political-figure.png', {
        type: 'image/png',
      });
      const text = buildShareText();

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'Which Indian Political Figure Are You?',
          text,
          url: siteUrl,
          files: [file],
        });
        setShareNote('Shared via your device share sheet.');
      } else {
        triggerDownload(blob);
        const intentUrl = new URL('https://twitter.com/intent/tweet');
        intentUrl.searchParams.set('text', text);
        intentUrl.searchParams.set('url', siteUrl);
        window.open(intentUrl.toString(), '_blank', 'noopener,noreferrer');
        setShareNote(
          'Your 1080 × 1350 PNG has been downloaded. Please attach the downloaded image to the X post.'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setShareNote('Could not complete sharing. Try downloading the PNG.');
      }
    } finally {
      setSharing(false);
    }
  };

  const handleShareOnWhatsApp = async () => {
    setSharing(true);
    setShareNote(null);
    try {
      const blob = await generateShareCardBlob(result, siteHost);
      triggerDownload(blob);
      const text = `${buildShareText()} ${siteUrl}`;
      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      setShareNote(
        'Opened WhatsApp with your result. Your 1080 × 1350 PNG was also downloaded so you can attach it.'
      );
    } catch {
      setShareNote('Could not prepare WhatsApp share. Try downloading the PNG.');
    } finally {
      setSharing(false);
    }
  };

  const handleShareOnInstagram = async () => {
    setSharing(true);
    setShareNote(null);
    try {
      const blob = await generateShareCardBlob(result, siteHost);
      const file = new File([blob], 'which-political-figure.png', {
        type: 'image/png',
      });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'Which Indian Political Figure Are You?',
          text: buildShareText(),
          files: [file],
        });
        setShareNote('Choose Instagram from your device share sheet.');
      } else {
        triggerDownload(blob);
        window.open(
          'https://www.instagram.com/',
          '_blank',
          'noopener,noreferrer'
        );
        setShareNote(
          'Your 1080 × 1350 PNG (4:5 Instagram format) has been downloaded. Upload it to your Instagram post or Story.'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setShareNote('Could not complete Instagram share. Try downloading the PNG.');
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <section aria-labelledby="result-heading">
      {result.isMixed || !result.nearestFigure ? (
        <>
          <div className="kicker">Position Profile</div>
          <h1 id="result-heading" className="result-thinker">
            Mixed
          </h1>
          <p className="muted">
            Most of your axis scores sit near the centre (or fewer than 8 axes
            were answered), so no single figure stands out as a close match.
          </p>
        </>
      ) : (
        <>
          <SingleFigureMatch
            figure={result.nearestFigure}
            onOpenThinker={onOpenThinker}
          />

          {result.counterpartFigure && (
            <div className="counterpart-card">
              <img
                src={result.counterpartFigure.portrait}
                alt={result.counterpartFigure.name}
                className="counterpart-portrait"
              />
              <div className="counterpart-body">
                <div className="fact-label" style={{ marginBottom: '0.15rem' }}>
                  Closest {result.counterpartFigure.category} parallel
                </div>
                <div className="counterpart-title-row">
                  <strong className="counterpart-name">
                    {result.counterpartFigure.name}
                  </strong>
                  <span className="small muted">
                    Dist {result.counterpartFigure.distance.toFixed(2)}
                  </span>
                </div>
                <p className="small muted" style={{ margin: '0.2rem 0 0' }}>
                  {result.counterpartFigure.summary}{' '}
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: 0, color: 'var(--action)' }}
                    onClick={() => onOpenThinker(result.counterpartFigure!.id)}
                  >
                    Read profile &rarr;
                  </button>
                </p>
              </div>
            </div>
          )}
        </>
      )}

      <div className="actions-row">
        <button
          type="button"
          className="btn-primary"
          onClick={handleShareOnX}
          disabled={sharing}
        >
          {sharing ? 'Preparing…' : 'Share on X'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleShareOnWhatsApp}
          disabled={sharing}
        >
          WhatsApp
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleShareOnInstagram}
          disabled={sharing}
        >
          Instagram
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleDownloadOnly}
          disabled={sharing}
        >
          Download PNG
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowCardPreview((v) => !v)}
          aria-expanded={showCardPreview}
        >
          {showCardPreview ? 'Hide preview' : 'Preview card'}
        </button>
        <button type="button" className="btn-secondary" onClick={onRetake}>
          Retake test
        </button>
      </div>

      {shareNote && (
        <p className="small share-note" role="status">
          {shareNote}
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
                    fontWeight: 600,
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

      <p className="small muted" style={{ marginTop: '1.5rem' }}>
        Made by{' '}
        <a
          href="https://x.com/Krushnx"
          target="_blank"
          rel="noopener noreferrer"
        >
          @Krushnx
        </a>{' '}
        on X &middot; Contact:{' '}
        <a href="mailto:krushna.op@gmail.com">krushna.op@gmail.com</a>
      </p>

      <div className="rule-top">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowBreakdown((v) => !v)}
          aria-expanded={showBreakdown}
        >
          {showBreakdown ? 'Hide 12-axis breakdown' : 'Show 12-axis breakdown'}
        </button>

        {showBreakdown && (
          <div style={{ marginTop: '1.5rem' }}>
            {result.figureDistances.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h3>Closest figures</h3>
                <ul className="runner-up-list">
                  {result.figureDistances.slice(0, 5).map((f) => (
                    <li key={f.id} className="runner-up-item">
                      <div className="runner-up-left">
                        <img
                          src={f.portrait}
                          alt=""
                          className="mini-portrait"
                        />
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{
                            padding: 0,
                            color: 'var(--ink)',
                            fontWeight: 600,
                          }}
                          onClick={() => onOpenThinker(f.id)}
                        >
                          {f.name}
                        </button>
                        <span className="small muted">({f.category})</span>
                      </div>
                      <span className="muted small">
                        Dist {f.distance.toFixed(2)} ({f.comparedAxes} axes)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <h3>Your 12 axes</h3>
            {AXES.map((axis) => {
              const score = result.axisScores[axis.id];
              const pct = score !== null ? ((score + 1) / 2) * 100 : 50;
              const leaning =
                score === null
                  ? 'Skipped'
                  : formatPole(score, axis.left, axis.right);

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
