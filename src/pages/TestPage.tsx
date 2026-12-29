import { useEffect } from 'react';
import { AnswerValue, Statement } from '../lib/scoring';

interface TestPageProps {
  statements: Statement[];
  currentIndex: number;
  answers: Record<string, AnswerValue>;
  onAnswer: (statementId: string, value: AnswerValue) => void;
  onBack: () => void;
  onSkip: (statementId: string) => void;
}

const OPTIONS: Array<{ value: AnswerValue; label: string; keyHint: string }> = [
  { value: 'strongly_agree', label: 'Strongly agree', keyHint: '1' },
  { value: 'agree', label: 'Agree', keyHint: '2' },
  { value: 'depends', label: 'It depends', keyHint: '3' },
  { value: 'disagree', label: 'Disagree', keyHint: '4' },
  { value: 'strongly_disagree', label: 'Strongly disagree', keyHint: '5' },
];

export function TestPage({
  statements,
  currentIndex,
  answers,
  onAnswer,
  onBack,
  onSkip,
}: TestPageProps) {
  const statement = statements[currentIndex];
  const total = statements.length;
  const progressPct = total > 0 ? ((currentIndex + 1) / total) * 100 : 0;
  const currentAnswer = statement ? answers[statement.id] : undefined;

  useEffect(() => {
    if (!statement) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === '1') {
        onAnswer(statement.id, 'strongly_agree');
      } else if (e.key === '2') {
        onAnswer(statement.id, 'agree');
      } else if (e.key === '3') {
        onAnswer(statement.id, 'depends');
      } else if (e.key === '4') {
        onAnswer(statement.id, 'disagree');
      } else if (e.key === '5') {
        onAnswer(statement.id, 'strongly_disagree');
      } else if (e.key.toLowerCase() === 's') {
        onSkip(statement.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        if (currentIndex > 0) {
          e.preventDefault();
          onBack();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [statement, currentIndex, onAnswer, onBack, onSkip]);

  if (!statement) return null;

  return (
    <section aria-label="Political statements test">
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={total}
      >
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="test-meta">
        <span>
          Statement {currentIndex + 1} of {total}
        </span>
        <span className="small keyboard-hint-meta">Keys: 1–5, S to skip</span>
      </div>

      <div key={statement.id} className="statement-stage">
        <h1 className="statement-text">{statement.text}</h1>

        <div className="answer-stack" role="group" aria-label="Your response">
          {OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`answer-btn ${currentAnswer === opt.value ? 'selected' : ''}`}
              onClick={() => onAnswer(statement.id, opt.value)}
            >
              <span>{opt.label}</span>
              <span className="answer-key-hint">{opt.keyHint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="test-controls">
        <button
          type="button"
          className="btn-ghost"
          onClick={onBack}
          disabled={currentIndex === 0}
        >
          &larr; Back
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => onSkip(statement.id)}
        >
          Skip &rarr;
        </button>
      </div>
    </section>
  );
}
